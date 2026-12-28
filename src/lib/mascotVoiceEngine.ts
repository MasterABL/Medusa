'use client';

/**
 * Motor global de voz dos Mascotes Vivos 3.0
 * - Pré-carregamento silencioso (preload): clique em Ouvir toca instantaneamente, zero "Preparando voz..."
 * - Reprodução confiável via HTMLAudioElement (volume 1.0 real no primeiro clique, sem travar em AudioContext suspenso)
 *   + AnalyserNode opcional paralelo para boca sincronizada com a faixa vocal (300–3400 Hz)
 * - Rastreamento por `sourceInstanceId`: só o mascote clicado expande e fala (nunca acende duas corujas ao mesmo tempo)
 * - Cancelamento instantâneo ao digitar, focar campos, apertar Esc ou trocar de guia.
 */

import { useEffect, useState } from 'react';
import type { CouncilAgentId } from '@/components/conselho/MascotesIA';
import { claimMedusaVoiceChannel } from '@/lib/voice/globalAudioCoordinator';

export type MascotViseme = 'rest' | 'mm' | 'aa' | 'ee' | 'oo';

export interface MascotSpeechSnapshot {
  speakingAgentId: CouncilAgentId | null;
  isPlaying: boolean;
  sourceInstanceId: string | null;
  activeText: string;
  mouthOpenness: number; // 0..1
  viseme: MascotViseme;
  muted: boolean;
  isDialogueActive: boolean;
  dialogueStep: number;
  dialogueTotal: number;
}

export interface SpeechQueueItem {
  agentId: CouncilAgentId;
  text: string;
  phraseKey?: string;
  sourceInstanceId?: string;
}

const MUTE_STORAGE_KEY = 'medusa_mascots_muted_v1';

class MascotVoiceEngine {
  private listeners = new Set<() => void>();
  private waveformListeners = new Set<(samples: Uint8Array<ArrayBuffer>) => void>();
  private state: MascotSpeechSnapshot = {
    speakingAgentId: null,
    isPlaying: false,
    sourceInstanceId: null,
    activeText: '',
    mouthOpenness: 0,
    viseme: 'rest',
    muted: false,
    isDialogueActive: false,
    dialogueStep: 0,
    dialogueTotal: 0,
  };

  private currentAudio: HTMLAudioElement | null = null;
  private finishCurrentAudio: ((ok: boolean) => void) | null = null;
  private audioCtx: AudioContext | null = null;
  private abortController: AbortController | null = null;
  private rafId: number | null = null;
  private runToken = 0;
  private globalCancelAttached = false;
  private blobUrlCache = new Map<string, string>();
  private inflightPreloads = new Set<string>();

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.state.muted = window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
      } catch {}
    }
  }

  public getSnapshot(): MascotSpeechSnapshot {
    return this.state;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    this.ensureGlobalCancelListeners();
    return () => {
      this.listeners.delete(listener);
    };
  }

  public subscribeWaveform(listener: (samples: Uint8Array<ArrayBuffer>) => void) {
    this.waveformListeners.add(listener);
    return () => { this.waveformListeners.delete(listener); };
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  private update(patch: Partial<MascotSpeechSnapshot>) {
    this.state = { ...this.state, ...patch };
    this.emit();
  }

  public setMuted(muted: boolean) {
    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
    } catch {}
    if (muted) this.stop();
    this.update({ muted });
  }

  public toggleMuted(): boolean {
    const next = !this.state.muted;
    this.setMuted(next);
    return next;
  }

  private ensureGlobalCancelListeners() {
    if (typeof window === 'undefined' || this.globalCancelAttached) return;
    this.globalCancelAttached = true;

    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    window.addEventListener(
      'keydown',
      (e) => {
        if (!this.state.speakingAgentId) return;
        if (e.key === 'Escape' || isEditableTarget(e.target)) {
          this.stop();
        }
      },
      { passive: true }
    );

    // Clique fora do mascote cancela a fala (controles do próprio mascote são preservados)
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (!this.state.speakingAgentId) return;
        const t = e.target;
        if (
          t instanceof Element &&
          t.closest('.motion-island, [aria-label^="Assistente "], [aria-label^="Abrir "], [aria-label^="Ouvir "]')
        )
          return;
        this.stop();
      },
      { passive: true }
    );

    window.addEventListener(
      'focusin',
      (e) => {
        if (!this.state.speakingAgentId) return;
        if (isEditableTarget(e.target)) {
          this.stop();
        }
      },
      { passive: true }
    );
  }

  /**
   * Pré-carrega em silêncio o MP3 neural no cache do navegador para resposta instantânea ao clicar.
   */
  public preload(item: { agentId: CouncilAgentId; text: string; phraseKey?: string }) {
    if (typeof window === 'undefined') return;
    const cleanText = item.text.trim().slice(0, 600);
    const cacheKey = `${item.agentId}:${item.phraseKey || cleanText}`;
    if (this.blobUrlCache.has(cacheKey) || this.inflightPreloads.has(cacheKey)) return;
    this.inflightPreloads.add(cacheKey);

    fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mascotId: item.agentId,
        text: cleanText,
        phraseKey: item.phraseKey,
      }),
    })
      .then(async (resp) => {
        if (!resp.ok) return;
        const ct = resp.headers.get('content-type') || '';
        if (!ct.includes('audio')) return;
        const blob = await resp.blob();
        if (blob.size < 200) return;
        if (this.blobUrlCache.size > 40) {
          const firstKey = this.blobUrlCache.keys().next().value;
          if (firstKey) {
            const oldUrl = this.blobUrlCache.get(firstKey);
            if (oldUrl) URL.revokeObjectURL(oldUrl);
            this.blobUrlCache.delete(firstKey);
          }
        }
        this.blobUrlCache.set(cacheKey, URL.createObjectURL(blob));
      })
      .catch(() => {})
      .finally(() => {
        this.inflightPreloads.delete(cacheKey);
      });
  }

  public stop() {
    this.runToken += 1;
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    if (this.rafId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.currentAudio) {
      try {
        this.currentAudio.onended = null;
        this.currentAudio.onerror = null;
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch {}
      this.finishCurrentAudio?.(false);
      this.currentAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    this.update({
      speakingAgentId: null,
      isPlaying: false,
      sourceInstanceId: null,
      activeText: '',
      mouthOpenness: 0,
      viseme: 'rest',
      isDialogueActive: false,
      dialogueStep: 0,
      dialogueTotal: 0,
    });
  }

  public async speakSingle(item: SpeechQueueItem): Promise<void> {
    return this.speakSequence([item]);
  }

  public async speakSequence(items: SpeechQueueItem[]): Promise<void> {
    if (typeof window === 'undefined' || items.length === 0) return;
    if (this.state.muted) return;

    this.stop();
    claimMedusaVoiceChannel(() => this.stop());
    const token = ++this.runToken;
    const isDialogue = items.length > 1;

    // Se houver diálogo de 2 falas, já pré-carrega a segunda fala enquanto a primeira toca!
    if (items.length > 1) {
      for (let k = 1; k < items.length; k++) {
        this.preload(items[k]);
      }
    }

    for (let i = 0; i < items.length; i++) {
      if (token !== this.runToken || this.state.muted) return;
      const item = items[i];
      this.update({
        speakingAgentId: item.agentId,
        sourceInstanceId: item.sourceInstanceId || null,
        activeText: item.text,
        mouthOpenness: 0.25,
        isDialogueActive: isDialogue,
        dialogueStep: i + 1,
        dialogueTotal: items.length,
      });

      const playedNeural = await this.playNeuralAudio(item, token);
      if (token !== this.runToken) return;

      if (!playedNeural) {
        await this.playFallbackSpeech(item, token);
      }

      if (isDialogue && i < items.length - 1 && token === this.runToken) {
        this.update({ mouthOpenness: 0 });
        await new Promise((r) => setTimeout(r, 220));
      }
    }

    if (token === this.runToken) {
      this.update({
        speakingAgentId: null,
        sourceInstanceId: null,
        activeText: '',
        mouthOpenness: 0,
        isDialogueActive: false,
        dialogueStep: 0,
        dialogueTotal: 0,
      });
    }
  }

  private async getOrFetchBlobUrl(item: SpeechQueueItem): Promise<string | null> {
    const cleanText = item.text.trim().slice(0, 600);
    const cacheKey = `${item.agentId}:${item.phraseKey || cleanText}`;
    const existing = this.blobUrlCache.get(cacheKey);
    if (existing) return existing;

    const controller = new AbortController();
    this.abortController = controller;
    try {
      const resp = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mascotId: item.agentId,
          text: cleanText,
          phraseKey: item.phraseKey,
        }),
        signal: controller.signal,
      });
      if (!resp.ok) return null;
      const ct = resp.headers.get('content-type') || '';
      if (!ct.includes('audio')) return null;
      const blob = await resp.blob();
      if (blob.size < 200) return null;
      const url = URL.createObjectURL(blob);
      this.blobUrlCache.set(cacheKey, url);
      return url;
    } catch {
      return null;
    } finally {
      if (this.abortController === controller) this.abortController = null;
    }
  }

  private async playNeuralAudio(item: SpeechQueueItem, token: number): Promise<boolean> {
    const blobUrl = await this.getOrFetchBlobUrl(item);
    if (!blobUrl || token !== this.runToken) return Boolean(blobUrl);

    return await new Promise<boolean>((resolve) => {
      try {
        const audio = new Audio(blobUrl);
        audio.volume = 1.0;
        audio.preload = 'auto';
        this.currentAudio = audio;

        const reducedMotion =
          typeof window !== 'undefined' &&
          window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

        // Tenta ligar Web Audio AnalyserNode para boca reativa real; se o navegador bloquear AudioContext,
        // o HTMLAudioElement continua tocando normalmente com envelope orgânico de boca!
        let analyser: AnalyserNode | null = null;
        let dataArray: Uint8Array<ArrayBuffer> | null = null;
        let waveform: Uint8Array<ArrayBuffer> | null = null;
        let startBin = 1;
        let endBin = 32;

        if (!reducedMotion) {
          try {
            const Ctor =
              window.AudioContext ||
              (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
            if (Ctor) {
              if (!this.audioCtx) this.audioCtx = new Ctor();
              if (this.audioCtx.state === 'suspended') {
                void this.audioCtx.resume().catch(() => {});
              }
              const src = this.audioCtx.createMediaElementSource(audio);
              analyser = this.audioCtx.createAnalyser();
              analyser.fftSize = 512;
              analyser.smoothingTimeConstant = 0.4;
              src.connect(analyser);
              analyser.connect(this.audioCtx.destination);
              dataArray = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
              waveform = new Uint8Array(new ArrayBuffer(analyser.fftSize));
              const binHz = this.audioCtx.sampleRate / analyser.fftSize;
              startBin = Math.max(1, Math.floor(300 / binHz));
              endBin = Math.min(dataArray.length - 1, Math.ceil(3400 / binHz));
            }
          } catch {
            analyser = null;
          }
        }

        const startTime = performance.now();
        const pumpMouth = () => {
          if (token !== this.runToken || this.currentAudio !== audio || audio.paused) return;
          if (!reducedMotion) {
            let level = 0;
            let nextViseme: MascotViseme = 'rest';

            if (analyser && dataArray && this.audioCtx?.state === 'running') {
              analyser.getByteFrequencyData(dataArray);
              if (waveform && this.waveformListeners.size > 0 && !document.hidden) {
                analyser.getByteTimeDomainData(waveform);
                const samples = waveform;
                this.waveformListeners.forEach((listener) => listener(samples));
              }
              const binHz = this.audioCtx.sampleRate / analyser.fftSize;
              const lowEnd = Math.min(dataArray.length - 1, Math.ceil(700 / binHz));
              const midEnd = Math.min(dataArray.length - 1, Math.ceil(1900 / binHz));

              let lowSum = 0;
              let midSum = 0;
              let highSum = 0;
              let lowN = 0;
              let midN = 0;
              let highN = 0;

              for (let b = startBin; b <= endBin; b++) {
                const v = dataArray[b];
                if (b <= lowEnd) {
                  lowSum += v;
                  lowN += 1;
                } else if (b <= midEnd) {
                  midSum += v;
                  midN += 1;
                } else {
                  highSum += v;
                  highN += 1;
                }
              }

              const lowAvg = lowSum / Math.max(1, lowN);
              const midAvg = midSum / Math.max(1, midN);
              const highAvg = highSum / Math.max(1, highN);
              const totalAvg = (lowAvg + midAvg + highAvg) / 3;
              level = totalAvg / 155;

              if (level < 0.11) {
                level = 0;
                nextViseme = 'rest';
              } else if (level < 0.22) {
                nextViseme = 'mm';
              } else if (lowAvg > midAvg * 1.18 && lowAvg > highAvg * 1.3) {
                nextViseme = 'oo';
              } else if (highAvg > midAvg * 0.85 || midAvg > lowAvg * 1.15) {
                nextViseme = level > 0.45 ? 'aa' : 'ee';
              } else {
                nextViseme = level > 0.36 ? 'aa' : 'ee';
              }
            } else {
              // Envelope fonético orgânico quando AudioContext ainda está aquecendo
              const t = (performance.now() - startTime) / 1000;
              const wave = Math.sin(t * 11.5) * Math.cos(t * 4.7);
              level = Math.max(0, 0.38 + 0.36 * wave);
              const slot = Math.floor(t * 7) % 5;
              nextViseme =
                level < 0.14
                  ? 'mm'
                  : (['aa', 'ee', 'oo', 'ee', 'mm'][slot] as MascotViseme);
            }

            level = Math.min(1, level);
            if (
              Math.abs(level - this.state.mouthOpenness) > 0.03 ||
              nextViseme !== this.state.viseme
            ) {
              this.update({ mouthOpenness: level, viseme: nextViseme });
            }
          }
          this.rafId = window.requestAnimationFrame(pumpMouth);
        };

        let finished = false;
        const cleanup = (ok: boolean) => {
          if (finished) return;
          finished = true;
          if (this.currentAudio === audio) {
            if (this.rafId !== null) window.cancelAnimationFrame(this.rafId);
            this.rafId = null;
            this.currentAudio = null;
            this.finishCurrentAudio = null;
          }
          analyser?.disconnect();
          if (token === this.runToken) this.update({ mouthOpenness: 0, viseme: 'rest', isPlaying: false });
          resolve(ok);
        };

        this.finishCurrentAudio = cleanup;
        audio.onended = () => cleanup(true);
        audio.onerror = () => cleanup(false);

        const playPromise = audio.play();
        if (playPromise) {
          playPromise
            .then(() => {
              if (token === this.runToken) {
                this.update({ isPlaying: true });
                this.rafId = window.requestAnimationFrame(pumpMouth);
              }
            })
            .catch(() => cleanup(false));
        } else {
          this.update({ isPlaying: true });
          this.rafId = window.requestAnimationFrame(pumpMouth);
        }
      } catch {
        resolve(false);
      }
    });
  }

  private playFallbackSpeech(item: SpeechQueueItem, token: number): Promise<void> {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(item.text.slice(0, 300));
        utter.lang = 'pt-BR';
        utter.volume = 1.0;
        const voices = window.speechSynthesis.getVoices();
        const ptVoice = voices.find((v) => v.lang.toLowerCase().startsWith('pt-br'));
        if (ptVoice) utter.voice = ptVoice;

        const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        let pulseTimer: ReturnType<typeof setInterval> | null = null;
        if (!reducedMotion) {
          pulseTimer = setInterval(() => {
            if (token !== this.runToken) return;
            this.update({ mouthOpenness: Math.random() > 0.35 ? 0.65 : 0.18 });
          }, 135);
        }

        const finish = () => {
          if (pulseTimer) clearInterval(pulseTimer);
          if (token === this.runToken) this.update({ mouthOpenness: 0, isPlaying: false });
          resolve();
        };
        utter.onstart = () => { if (token === this.runToken) this.update({ isPlaying: true }); };
        utter.onend = finish;
        utter.onerror = finish;
        window.speechSynthesis.speak(utter);
      } catch {
        resolve();
      }
    });
  }
}

export const mascotVoiceEngine = new MascotVoiceEngine();

export function useMascotSpeechState(): MascotSpeechSnapshot {
  const [snap, setSnap] = useState<MascotSpeechSnapshot>(() => mascotVoiceEngine.getSnapshot());
  useEffect(() => {
    setSnap(mascotVoiceEngine.getSnapshot());
    return mascotVoiceEngine.subscribe(() => {
      setSnap(mascotVoiceEngine.getSnapshot());
    });
  }, []);
  return snap;
}
