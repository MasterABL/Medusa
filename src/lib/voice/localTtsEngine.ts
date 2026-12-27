/**
 * Motor de Voz Local / Browser-First (Frente 7 — Mascotes & Voz):
 * Prioriza síntese nativa local no navegador (Web Speech PT-BR / EN-US — zero custo de API)
 * com suporte a ajuste de ritmo (para Shadowing em Inglês) e fallback para /api/tts (Edge TTS).
 */

import { claimMedusaVoiceChannel } from '@/lib/voice/globalAudioCoordinator';

export interface SpeakLocalOptions {
  lang?: 'pt-BR' | 'en-US';
  rate?: number;
  pitch?: number;
  onStart?: () => void;
  onEnd?: () => void;
}

export function isLocalSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopLocalSpeech(): void {
  if (isLocalSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakLocalFirst(text: string, opts: SpeakLocalOptions = {}): boolean {
  const clean = String(text || '').trim();
  if (!clean || !isLocalSpeechSupported()) return false;

  const lang = opts.lang || 'pt-BR';
  claimMedusaVoiceChannel(() => stopLocalSpeech());
  window.speechSynthesis.cancel();

  const utter = new SpeechSynthesisUtterance(clean);
  utter.lang = lang;
  utter.rate = opts.rate ?? 1.0;
  utter.pitch = opts.pitch ?? 1.0;

  const voices = window.speechSynthesis.getVoices();
  const preferred =
    voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase() && /natural|neural|google|microsoft/i.test(v.name)) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
  if (preferred) utter.voice = preferred;

  if (opts.onStart) utter.onstart = opts.onStart;
  if (opts.onEnd) utter.onend = opts.onEnd;

  window.speechSynthesis.speak(utter);
  return true;
}
