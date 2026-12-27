'use client';

import React, { useEffect, useRef, useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';
import { speakLocalFirst } from '@/lib/voice/localTtsEngine';

interface EnglishLookupResult {
  word: string;
  phonetic: string | null;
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
  const [result, setResult] = useState<EnglishLookupResult | null>(null);
  const [activeAudioUrl, setActiveAudioUrl] = useState<string | null>(null);
  const [speed, setSpeed] = useState<0.75 | 1>(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [savedWord, setSavedWord] = useState(false);

  // Gravação da própria voz para Shadowing
  const [recording, setRecording] = useState(false);
  const [myRecordingUrl, setMyRecordingUrl] = useState<string | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // WaveSurfer.js container
  const waveContainerRef = useRef<HTMLDivElement | null>(null);
  const waveRef = useRef<{
    load: (url: string) => void;
    playPause: () => void;
    setPlaybackRate: (rate: number) => void;
    destroy: () => void;
  } | null>(null);

  const searchWord = async (w: string) => {
    const clean = w.trim();
    if (!clean) return;
    setLoading(true);
    setSavedWord(false);
    try {
      const res = await fetch(`/api/educacao/english?word=${encodeURIComponent(clean)}`, { cache: 'no-store' });
      const data = (await res.json()) as { ok?: boolean; result?: EnglishLookupResult };
      if (data.ok && data.result) {
        setResult(data.result);
        const firstAudio = data.result.tatoebaSentences.find((s) => s.audioUrl)?.audioUrl || null;
        setActiveAudioUrl(firstAudio);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void searchWord('actually');
  }, []);

  // Initialize WaveSurfer.js when an audio URL is selected
  useEffect(() => {
    let cancelled = false;
    if (!activeAudioUrl || !waveContainerRef.current) return;

    (async () => {
      const WaveSurfer = (await import('wavesurfer.js')).default;
      if (cancelled || !waveContainerRef.current) return;
      waveRef.current?.destroy();
      const ws = WaveSurfer.create({
        container: waveContainerRef.current,
        waveColor: '#94DFC8',
        progressColor: '#9ACBF5',
        cursorColor: '#F2CFA0',
        height: 44,
        barWidth: 2,
        barGap: 2,
        barRadius: 2,
      });
      ws.on('play', () => setIsPlaying(true));
      ws.on('pause', () => setIsPlaying(false));
      ws.on('finish', () => setIsPlaying(false));
      ws.load(activeAudioUrl);
      ws.setPlaybackRate(speed);
      waveRef.current = ws;
    })();

    return () => {
      cancelled = true;
      waveRef.current?.destroy();
      waveRef.current = null;
    };
  }, [activeAudioUrl, speed]);

  const toggleRecording = async () => {
    if (recording) {
      mediaRecRef.current?.stop();
      setRecording(false);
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
    } catch {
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
            {savedWord ? 'Salva na Revisão inteligente ✓' : '+ Revisão inteligente'}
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
          placeholder="Digite uma palavra ou expressão em inglês (ex.: schedule, actually, though)..."
          className="flex-1 px-3.5 py-2 rounded-xl bg-surface-secondary/55 dark:bg-[#141A21] border border-border/70 text-[13px] text-text-primary"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 rounded-xl bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold shrink-0"
        >
          {loading ? 'Buscando...' : 'Buscar'}
        </button>
      </form>

      {result && (
        <div className="space-y-3.5">
          {/* Definição + Fonética */}
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <span className="text-lg font-bold text-text-primary">{result.word}</span>
            {result.phonetic && (
              <span className="text-[12.5px] font-mono text-[#3B74A6] dark:text-[#9ACBF5]">{result.phonetic}</span>
            )}
            <button
              type="button"
              onClick={() => speakLocalFirst(result.word, { lang: 'en-US', rate: speed })}
              className="px-2.5 py-0.5 rounded-lg bg-surface-secondary border border-border/60 text-[11px] text-text-primary flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">volume_up</span>
              Ouvir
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

          {/* Player WaveSurfer.js + Gravação da sua voz */}
          <div className="rounded-xl bg-surface-secondary/45 dark:bg-[#141A21] border border-border/60 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-mono uppercase text-text-muted">Onda sonora · Shadowing</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSpeed((s) => (s === 1 ? 0.75 : 1))}
                  className="px-2.5 py-1 rounded-lg bg-surface border border-border/70 font-mono text-[11px] text-text-primary"
                >
                  {speed}x
                </button>
                {activeAudioUrl && (
                  <button
                    type="button"
                    onClick={() => waveRef.current?.playPause()}
                    className="px-3 py-1 rounded-lg bg-[#94DFC8] text-[#14221E] text-[11.5px] font-semibold flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[15px]">{isPlaying ? 'pause' : 'play_arrow'}</span>
                    {isPlaying ? 'Pausar' : 'Ouvir nativo'}
                  </button>
                )}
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

            {activeAudioUrl ? (
              <div ref={waveContainerRef} className="w-full min-h-[44px]" />
            ) : (
              <p className="text-[11.5px] text-text-muted">
                Use o botão <strong>Ouvir</strong> nas frases abaixo para praticar pronúncia.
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
              {result.tatoebaSentences.map((s) => (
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
                      if (s.audioUrl) setActiveAudioUrl(s.audioUrl);
                      speakLocalFirst(s.english, { lang: 'en-US', rate: speed });
                    }}
                    className="px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[11px] text-text-primary shrink-0 flex items-center gap-1 hover:border-[#94DFC8]"
                  >
                    <span className="material-symbols-outlined text-[14px]">play_arrow</span>
                    Ouvir
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
