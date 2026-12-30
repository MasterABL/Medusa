'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';
import { speakLocalFirst } from '@/lib/voice/localTtsEngine';
import {
  claimMedusaVoiceChannel,
  isMedusaVoiceChannelActive,
  releaseMedusaVoiceChannel,
} from '@/lib/voice/globalAudioCoordinator';

interface EnglishLookupResult {
  word: string;
  phonetic: string | null;
  wordAudioUrl?: string | null;
  definitions: Array<{ partOfSpeech: string; definition: string; example?: string }>;
  tatoebaSentences: Array<{
    id: number;
    english: string;
    portuguese: string | null;
    audioUrl: string | null;
  }>;
}

export function EnglishShadowingStudio() {
  const [query, setQuery] = useState('actually');
  const [loading, setLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [result, setResult] = useState<EnglishLookupResult | null>(null);
  const [activeSentence, setActiveSentence] = useState<string | null>(null);
  const [speed, setSpeed] = useState<0.75 | 1>(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loadingAudioKey, setLoadingAudioKey] = useState<string | null>(null);
  const [savedWord, setSavedWord] = useState(false);

  // Gravação da própria voz + avaliação real de pronúncia (sem nota inventada)
  const [recording, setRecording] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [pronunciationCheck, setPronunciationCheck] = useState<{
    transcript: string;
    matched: string[];
    missed: string[];
    accuracyPct: number;
  } | null>(null);
  const [myRecordingUrl, setMyRecordingUrl] = useState<string | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Player único de áudio neural (sem CORS quebrado e sem sobreposição)
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());

  const stopPlayback = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.onended = null;
      audioElRef.current.onerror = null;
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
      audioElRef.current = null;
    }
    setIsPlaying(false);
    setLoadingAudioKey(null);
  }, []);

  useEffect(() => {
    const cache = audioCacheRef.current;
    return () => {
      stopPlayback();
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, [stopPlayback]);

  /**
   * Reproduz pronúncia natural em inglês:
   * 1) Se houver MP3 nativo do dicionário (para a palavra isolada), tenta primeiro;
   * 2) Caso contrário (ou para frases completas), usa nossa rota neural EN-US (/api/educacao/english?speak=...);
   * 3) Último fallback: Web Speech local EN-US.
   */
  const playEnglishAudio = useCallback(
    async (text: string, key: string, directMp3Url?: string | null) => {
      const clean = text.trim();
      if (!clean) return;

      stopPlayback();
      const channelToken = claimMedusaVoiceChannel(stopPlayback);
      setLoadingAudioKey(key);
      playFeedback('press');

      const tryPlayUrl = (url: string, rate: number): Promise<boolean> =>
        new Promise((resolve) => {
          const audio = new Audio(url);
          audio.playbackRate = rate;
          audioElRef.current = audio;
          audio.onended = () => {
            if (audioElRef.current === audio) audioElRef.current = null;
            releaseMedusaVoiceChannel(channelToken);
            setIsPlaying(false);
            resolve(true);
          };
          audio.onerror = () => {
            if (audioElRef.current === audio) audioElRef.current = null;
            resolve(false);
          };
          audio
            .play()
            .then(() => {
              if (!isMedusaVoiceChannelActive(channelToken)) {
                audio.pause();
                resolve(true);
                return;
              }
              setLoadingAudioKey(null);
              setIsPlaying(true);
            })
            .catch(() => resolve(false));
        });

      // 1) Voz neural EN-US via backend (retorna blob: 100% compatível com CSP 'self' blob: e sem CORS)
      const cacheKey = `${clean.toLowerCase()}|${speed}`;
      try {
        let blobUrl = audioCacheRef.current.get(cacheKey);
        if (!blobUrl) {
          const slowParam = speed < 1 ? '&slow=1' : '';
          const res = await fetch(
            `/api/educacao/english?speak=${encodeURIComponent(clean)}${slowParam}`,
            { cache: 'force-cache' },
          );
          if (!isMedusaVoiceChannelActive(channelToken)) return;
          if (res.ok && (res.headers.get('content-type') || '').includes('audio')) {
            const blob = await res.blob();
            if (blob.size > 200) {
              blobUrl = URL.createObjectURL(blob);
              audioCacheRef.current.set(cacheKey, blobUrl);
            }
          }
        }
        if (blobUrl && isMedusaVoiceChannelActive(channelToken)) {
          const okNeural = await tryPlayUrl(blobUrl, 1);
          if (okNeural || !isMedusaVoiceChannelActive(channelToken)) return;
        }
      } catch {
        // segue para fallback local
      }

      // 2) Fallback MP3 direto caso CSP permita
      if (directMp3Url) {
        const okDirect = await tryPlayUrl(directMp3Url, speed);
        if (okDirect || !isMedusaVoiceChannelActive(channelToken)) return;
      }

      // 3) Fallback local EN-US
      setLoadingAudioKey(null);
      if (isMedusaVoiceChannelActive(channelToken)) {
        speakLocalFirst(clean, {
          lang: 'en-US',
          rate: speed,
          onStart: () => setIsPlaying(true),
          onEnd: () => {
            releaseMedusaVoiceChannel(channelToken);
            setIsPlaying(false);
          },
        });
      }
    },
    [speed, stopPlayback],
  );

  const searchWord = useCallback(async (w: string) => {
    const clean = w.trim();
    if (!clean) return;
    setLoading(true);
    setLookupError(null);
    setSavedWord(false);
    try {
      const res = await fetch(`/api/educacao/english?word=${encodeURIComponent(clean)}`, { cache: 'no-store' });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        result?: EnglishLookupResult;
      };
      if (!res.ok || !data.ok || !data.result) {
        setLookupError(data.error || 'Não foi possível consultar o dicionário agora. Tente novamente.');
        return;
      }
      setResult(data.result);
      setActiveSentence(data.result.tatoebaSentences[0]?.english || data.result.word);
      if (data.result.definitions.length === 0 && data.result.tatoebaSentences.length === 0) {
        setLookupError(`Não encontramos definições para "${clean}". Você ainda pode ouvir a pronúncia acima.`);
      }
    } catch {
      setLookupError('Sem conexão com o dicionário agora. Tente novamente em instantes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void searchWord('actually');
  }, [searchWord]);

  const toggleRecording = async () => {
    if (recording) {
      mediaRecRef.current?.stop();
      recognitionRef.current?.stop();
      setRecording(false);
      return;
    }
    setMicError(null);
    setPronunciationCheck(null);
    stopPlayback();

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicError('Este navegador não liberou acesso ao microfone neste endereço.');
      playFeedback('error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        if (myRecordingUrl) URL.revokeObjectURL(myRecordingUrl);
        setMyRecordingUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      rec.start();
      mediaRecRef.current = rec;
      setRecording(true);
      playFeedback('voice');

      // Reconhecimento de voz real EN-US quando disponível no navegador (evidência palavra por palavra)
      const SpeechRecCtor =
        (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
          .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
      const targetText = (activeSentence || result?.word || '').trim();
      if (SpeechRecCtor && targetText) {
        const recognition = new SpeechRecCtor() as {
          lang: string;
          interimResults: boolean;
          maxAlternatives: number;
          onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
          onerror: (() => void) | null;
          start: () => void;
          stop: () => void;
        };
        recognition.lang = 'en-US';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        recognition.onresult = (ev) => {
          const transcript = String(ev.results?.[0]?.[0]?.transcript || '').trim();
          if (!transcript) return;
          const norm = (s: string) =>
            s
              .toLowerCase()
              .replace(/[^a-z0-9'\s]/g, ' ')
              .split(/\s+/)
              .filter(Boolean);
          const targetWords = norm(targetText);
          const spokenSet = new Set(norm(transcript));
          const matched = targetWords.filter((w) => spokenSet.has(w));
          const missed = targetWords.filter((w) => !spokenSet.has(w));
          const accuracyPct = targetWords.length > 0 ? Math.round((matched.length / targetWords.length) * 100) : 0;
          setPronunciationCheck({ transcript, matched, missed, accuracyPct });
        };
        recognition.onerror = () => {};
        recognitionRef.current = recognition;
        try {
          recognition.start();
        } catch {
          // gravação continua funcionando mesmo sem SpeechRecognition
        }
      }
    } catch (err) {
      const msg =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Permissão de microfone bloqueada. Libere o microfone no cadeado da barra do navegador.'
          : err instanceof DOMException && err.name === 'NotFoundError'
            ? 'Nenhum microfone detectado neste dispositivo.'
            : 'Não foi possível ativar o microfone agora.';
      setMicError(msg);
      playFeedback('error');
    }
  };

  const handleSaveToFsrs = async () => {
    if (!result || !result.word) return;
    const def = result.definitions[0]?.definition || result.tatoebaSentences[0]?.portuguese || '';
    const ex = result.tatoebaSentences[0]?.english || result.definitions[0]?.example || '';
    const res = await fetch('/api/educacao/fsrs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create',
        domain: 'ingles',
        subject: 'Inglês · Vocabulário & Shadowing',
        front: `${result.word}${result.phonetic ? ` (${result.phonetic})` : ''}`,
        back: `${def}${ex ? ` · Ex.: "${ex}"` : ''}`,
      }),
    });
    if (res.ok) {
      setSavedWord(true);
      playFeedback('finance_confirm');
    }
  };

  return (
    <section
      aria-label="Estúdio de Inglês Shadowing"
      className="rounded-2xl bg-surface dark:bg-[#101419] border border-border/75 dark:border-white/[0.08] p-4 sm:p-5 shadow-calm space-y-4"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-xl bg-[#9ACBF5]/15 border border-[#9ACBF5]/30 flex items-center justify-center">
            <span className="material-symbols-outlined text-[18px] text-[#3B74A6] dark:text-[#9ACBF5]">graphic_eq</span>
          </span>
          <h3 className="text-[14.5px] font-semibold text-text-primary">Dicionário &amp; Shadowing (Áudio Nativo)</h3>
        </div>
        {result?.word && (
          <button
            type="button"
            onClick={() => void handleSaveToFsrs()}
            className="px-3 py-1 rounded-xl bg-surface-secondary border border-border/70 text-[11.5px] font-medium text-text-primary hover:border-[#94DFC8]"
          >
            {savedWord ? 'Salva na Revisão inteligente ' : '+ Revisão inteligente'}
          </button>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void searchWord(query);
        }}
        className="flex items-center gap-2"
      >
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Digite uma palavra ou expressão em inglês (ex.: hello, schedule, actually)..."
          className="flex-1 px-3.5 py-2 rounded-xl bg-surface-secondary/55 dark:bg-[#141A21] border border-border/70 text-[13px] text-text-primary"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 rounded-xl bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold shrink-0 disabled:opacity-60"
        >
          {loading ? 'Buscando...' : 'Buscar'}
        </button>
      </form>

      {lookupError && (
        <div className="px-3.5 py-2.5 rounded-xl bg-[#F0A8B0]/15 border border-[#F0A8B0]/40 text-[12px] text-[#8E2B37] dark:text-[#F0A8B0]">
          {lookupError}
        </div>
      )}

      {micError && (
        <div className="px-3.5 py-2.5 rounded-xl bg-[#F0A8B0]/15 border border-[#F0A8B0]/40 text-[12px] text-[#8E2B37] dark:text-[#F0A8B0]">
          {micError}
        </div>
      )}

      {pronunciationCheck && (
        <div className="px-3.5 py-3 rounded-xl bg-[#94DFC8]/15 border border-[#94DFC8]/40 text-[12px] space-y-1">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-semibold text-text-primary">
              Transcrição do navegador: &ldquo;{pronunciationCheck.transcript}&rdquo;
            </span>
            <span className="font-mono font-bold text-[#1B502C] dark:text-[#94DFC8]">
              {pronunciationCheck.matched.length}/{pronunciationCheck.matched.length + pronunciationCheck.missed.length} palavras reconhecidas
            </span>
          </div>
          <p className="text-[11px] text-text-muted">
            Conferência baseada apenas no reconhecimento de voz do navegador (não substitui avaliação fonética humana).
          </p>
          {pronunciationCheck.missed.length > 0 && (
            <p className="text-[11.5px] text-text-secondary">
              Vale repetir mais devagar: <strong>{pronunciationCheck.missed.join(', ')}</strong>
            </p>
          )}
        </div>
      )}

      {result && (
        <div className="space-y-3.5">
          {/* Definição + Fonética + Pronúncia Natural */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-lg font-bold text-text-primary">{result.word}</span>
            {result.phonetic && (
              <span className="text-[12.5px] font-mono text-[#3B74A6] dark:text-[#9ACBF5]">{result.phonetic}</span>
            )}
            <button
              type="button"
              onClick={() => void playEnglishAudio(result.word, 'word', result.wordAudioUrl)}
              disabled={loadingAudioKey === 'word'}
              className="px-3 py-1 rounded-lg bg-[#94DFC8]/20 border border-[#94DFC8]/45 text-[11.5px] font-medium text-[#2E7D6A] dark:text-[#94DFC8] flex items-center gap-1 hover:bg-[#94DFC8]/30 disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[15px]">
                {loadingAudioKey === 'word' ? 'progress_activity' : 'volume_up'}
              </span>
              {loadingAudioKey === 'word' ? 'Carregando...' : 'Ouvir pronúncia'}
            </button>
          </div>

          {result.definitions.length > 0 && (
            <div className="space-y-1.5">
              {result.definitions.slice(0, 3).map((d, i) => (
                <div key={i} className="text-[12.5px] text-text-secondary">
                  <span className="font-mono text-[10.5px] uppercase text-text-muted mr-1.5">{d.partOfSpeech}</span>
                  <span className="text-text-primary">{d.definition}</span>
                </div>
              ))}
            </div>
          )}

          {/* Controles de Shadowing + Gravação da própria voz */}
          <div className="rounded-xl bg-surface-secondary/45 dark:bg-[#141A21] border border-border/60 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-mono uppercase text-text-muted">Treino de pronúncia · Shadowing</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setSpeed((s) => (s === 1 ? 0.75 : 1))}
                  className="px-2.5 py-1 rounded-lg bg-surface border border-border/70 font-mono text-[11px] text-text-primary"
                >
                  {speed}x
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isPlaying) {
                      stopPlayback();
                    } else {
                      const target = activeSentence || result.word;
                      void playEnglishAudio(
                        target,
                        'shadowing',
                        target === result.word ? result.wordAudioUrl : null,
                      );
                    }
                  }}
                  className="px-3 py-1 rounded-lg bg-[#94DFC8] text-[#14221E] text-[11.5px] font-semibold flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[15px]">
                    {loadingAudioKey === 'shadowing'
                      ? 'progress_activity'
                      : isPlaying
                        ? 'stop'
                        : 'play_arrow'}
                  </span>
                  {loadingAudioKey === 'shadowing'
                    ? 'Preparando...'
                    : isPlaying
                      ? 'Parar'
                      : 'Ouvir nativo'}
                </button>
                <button
                  type="button"
                  onClick={() => void toggleRecording()}
                  className={`px-3 py-1 rounded-lg text-[11.5px] font-semibold flex items-center gap-1 border ${
                    recording
                      ? 'bg-[#F0A8B0]/20 border-[#F0A8B0]/50 text-[#B95C68] dark:text-[#F0A8B0]'
                      : 'bg-surface border-border/70 text-text-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]">{recording ? 'stop' : 'mic'}</span>
                  {recording ? 'Parar' : 'Gravar minha voz'}
                </button>
              </div>
            </div>

            {activeSentence && (
              <p className="text-[12px] text-text-secondary">
                Frase selecionada: <strong className="text-text-primary">&ldquo;{activeSentence}&rdquo;</strong>
              </p>
            )}

            {myRecordingUrl && (
              <div className="pt-2 border-t border-border/50 flex items-center gap-2.5">
                <span className="text-[11px] font-mono text-text-muted shrink-0">Sua gravação:</span>
                <audio controls src={myRecordingUrl} className="h-8 flex-1" />
              </div>
            )}
          </div>

          {/* Frases reais do Tatoeba com tradução PT-BR */}
          {result.tatoebaSentences.length > 0 && (
            <div className="space-y-2">
              {result.tatoebaSentences.map((s) => {
                const key = `sent-${s.id}`;
                return (
                  <div
                    key={s.id}
                    className="p-3 rounded-xl bg-surface-secondary/35 border border-border/50 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-[13px] font-medium text-text-primary">{s.english}</div>
                      {s.portuguese && <div className="text-[11.5px] text-text-secondary">{s.portuguese}</div>}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSentence(s.english);
                        void playEnglishAudio(s.english, key);
                      }}
                      disabled={loadingAudioKey === key}
                      className="px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[11px] text-text-primary shrink-0 flex items-center gap-1 hover:border-[#94DFC8] disabled:opacity-60"
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        {loadingAudioKey === key ? 'progress_activity' : 'play_arrow'}
                      </span>
                      Ouvir
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
