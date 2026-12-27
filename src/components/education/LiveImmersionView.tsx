'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { TrackDefinition } from './types';

interface LiveImmersionViewProps {
  trackDef: TrackDefinition;
  onFinish: () => void;
}

type TurnPhase = 'idle' | 'listening' | 'response';

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface BrowserSpeechRecognitionErrorEvent {
  error?: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((ev: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

/**
 * Live Immersion — prática guiada de conversação em inglês.
 * Usa reconhecimento real do microfone via Web Speech API (en-US) quando suportado pelo navegador
 * e sempre oferece resposta escrita ou autoavaliação honesta (zero simulação falsa com setTimeout).
 */
export function LiveImmersionView({ trackDef, onFinish }: LiveImmersionViewProps) {
  const { setVoiceActive, setIslandState } = useShell();
  const scenario = trackDef.immersionScenario;
  const [turnIndex, setTurnIndex] = useState(0);
  const [phase, setPhase] = useState<TurnPhase>('idle');
  const [transcript, setTranscript] = useState('');
  const [writtenReply, setWrittenReply] = useState('');
  const [speechSupported, setSpeechSupported] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const turn = scenario?.turns[turnIndex];
  const isLastTurn = scenario ? turnIndex === scenario.turns.length - 1 : true;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const win = window as unknown as {
      SpeechRecognition?: BrowserSpeechRecognitionConstructor;
      webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
    };
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
  }, []);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {}
      setVoiceActive(false);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [setVoiceActive]);

  const handlePlaySpeakerLine = useCallback(() => {
    if (!turn || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    playFeedback('press');
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(turn.speakerLine);
    utter.lang = 'en-US';
    utter.rate = 0.94;
    window.speechSynthesis.speak(utter);
  }, [turn]);

  const completeTurn = useCallback(
    (userReply: string) => {
      setTranscript(userReply.trim());
      setPhase('response');
      setVoiceActive(false);
      setIslandState('success');
      playFeedback('success');
    },
    [setIslandState, setVoiceActive],
  );

  const handleToggleRespond = useCallback(() => {
    if (!turn || typeof window === 'undefined') return;

    if (phase === 'listening') {
      try {
        recognitionRef.current?.stop();
      } catch {}
      setVoiceActive(false);
      setPhase(transcript.trim() ? 'response' : 'idle');
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: BrowserSpeechRecognitionConstructor;
      webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicError('Seu navegador não possui captura de voz integrada. Responda por texto abaixo.');
      return;
    }

    setMicError(null);
    setTranscript('');
    playFeedback('action');

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'en-US';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;

      let latestCaptured = '';

      recognition.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i++) {
          const item = event.results[i];
          if (item && item[0]) combined += `${item[0].transcript} `;
        }
        latestCaptured = combined.trim();
        setTranscript(latestCaptured);
      };

      recognition.onerror = (ev) => {
        setVoiceActive(false);
        setPhase('idle');
        setIslandState('idle');
        if (ev?.error === 'not-allowed' || ev?.error === 'service-not-allowed') {
          setMicError('Permita o acesso ao microfone no navegador ou responda escrevendo abaixo.');
        } else if (ev?.error === 'no-speech') {
          setMicError('Nenhuma fala detectada. Tente novamente ou digite sua resposta abaixo.');
        } else {
          setMicError('Microfone indisponível no momento. Você pode responder digitando abaixo.');
        }
      };

      recognition.onend = () => {
        setVoiceActive(false);
        if (latestCaptured.trim()) {
          completeTurn(latestCaptured);
        } else {
          setPhase('idle');
          setIslandState('idle');
        }
      };

      setPhase('listening');
      setVoiceActive(true);
      setIslandState('active');
      recognition.start();
    } catch {
      setVoiceActive(false);
      setPhase('idle');
      setMicError('Não foi possível abrir o microfone. Digite sua resposta abaixo.');
    }
  }, [completeTurn, phase, setIslandState, setVoiceActive, transcript, turn]);

  const handleSubmitWritten = (e: React.FormEvent) => {
    e.preventDefault();
    if (!writtenReply.trim()) return;
    completeTurn(writtenReply);
  };

  const handleContinue = useCallback(() => {
    if (isLastTurn) {
      setIslandState('idle');
      onFinish();
      return;
    }
    setTurnIndex((prev) => prev + 1);
    setPhase('idle');
    setTranscript('');
    setWrittenReply('');
    setMicError(null);
    setIslandState('idle');
  }, [isLastTurn, onFinish, setIslandState]);

  if (!scenario || !turn) return null;

  return (
    <div
      id="live-immersion-container"
      className="study-stage-enter w-full flex flex-col gap-4 max-w-3xl mx-auto pb-14"
    >
      <div className="flex flex-col gap-1 border-b border-border/70 pb-4">
        <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#2E7D6A] dark:text-[#94DFC8] bg-[#94DFC8]/18 px-2.5 py-0.5 rounded-full border border-[#94DFC8]/35 w-fit">
          Live Immersion · Etapa {turnIndex + 1} de {scenario.turns.length}
        </span>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
          {scenario.title}
        </h1>
        <p className="text-[12px] text-text-secondary">{scenario.setting}</p>
      </div>

      <div className="bg-surface rounded-2xl p-6 sm:p-8 border border-border/70 shadow-calm flex flex-col gap-5">
        {/* Fala do interlocutor do cenário */}
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-surface-secondary border border-border/60 flex items-center justify-center flex-shrink-0">
            <span className="material-symbols-outlined text-[16px] text-text-secondary">forum</span>
          </div>
          <div className="space-y-2 max-w-md">
            <div className="p-3.5 rounded-2xl rounded-tl-none bg-surface-secondary/70 border border-border/60 text-[14px] text-text-primary">
              {turn.speakerLine}
            </div>
            <button
              type="button"
              onClick={handlePlaySpeakerLine}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#3B74A6] dark:text-[#9ACBF5] hover:underline"
            >
              <span className="material-symbols-outlined text-[14px]">volume_up</span>
              <span>Ouvir fala</span>
            </button>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#94DFC8]/12 border border-[#94DFC8]/30 text-[12px] text-text-secondary ml-11">
          <span className="font-semibold text-text-primary">Sua vez: </span>
          {turn.userPromptHint}
        </div>

        <div className="flex flex-col items-center gap-4 pt-2">
          {speechSupported && phase !== 'response' && (
            <>
              <button
                type="button"
                id="btn-immersion-speak"
                onClick={handleToggleRespond}
                aria-label={phase === 'listening' ? 'Parar escuta' : 'Responder no microfone'}
                className={`btn-interactive w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none ${
                  phase === 'listening'
                    ? 'bg-[#F0A8B0] text-[#1C1416] island-voice-active'
                    : 'bg-[#94DFC8] hover:bg-[#A6E6D2] text-[#14221E]'
                }`}
              >
                <span className="material-symbols-outlined text-[26px]">
                  {phase === 'listening' ? 'stop' : 'mic'}
                </span>
              </button>

              <span className="text-[11px] font-mono text-text-muted uppercase tracking-wider">
                {phase === 'listening' ? 'Ouvindo seu microfone... toque para encerrar' : 'Toque para responder em inglês'}
              </span>
            </>
          )}

          {micError && (
            <p className="text-[12px] text-[#9E6F32] dark:text-[#F2CFA0] text-center max-w-md">{micError}</p>
          )}

          {phase !== 'response' && (
            <div className="w-full max-w-lg space-y-2">
              <form onSubmit={handleSubmitWritten} className="flex items-center gap-2">
                <input
                  type="text"
                  value={writtenReply}
                  onChange={(e) => setWrittenReply(e.target.value)}
                  placeholder="Escreva sua resposta em inglês..."
                  className="flex-1 min-w-0 px-3.5 py-2 rounded-xl bg-surface-secondary border border-border/70 text-[13px] text-text-primary outline-none focus:border-[#94DFC8]"
                />
                <button
                  type="submit"
                  disabled={!writtenReply.trim()}
                  className="px-3.5 py-2 rounded-xl bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold disabled:opacity-45 shrink-0"
                >
                  Enviar
                </button>
              </form>
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => completeTurn('Respondido em voz alta (autoavaliação)')}
                  className="text-[11.5px] text-text-muted hover:text-text-primary underline underline-offset-2"
                >
                  Já respondi em voz alta — ver exemplo modelo
                </button>
              </div>
            </div>
          )}

          {transcript && (
            <div
              id="immersion-transcript"
              className="w-full max-w-lg p-3 rounded-xl bg-surface-secondary/50 border border-border/50 text-[13px] text-text-primary text-center"
            >
              <span className="text-[10px] font-mono uppercase text-text-muted block mb-0.5">Sua resposta</span>
              <span className="italic">&ldquo;{transcript}&rdquo;</span>
            </div>
          )}

          {phase === 'response' && (
            <>
              <div
                id="immersion-feedback"
                className="w-full max-w-lg p-4 rounded-xl bg-[#94DFC8]/16 border border-[#94DFC8]/40 text-[12.5px] text-text-primary space-y-1.5 text-left"
              >
                <div className="flex items-center gap-1.5 font-semibold text-[#2E7D6A] dark:text-[#94DFC8]">
                  <span className="material-symbols-outlined text-[17px]">check_circle</span>
                  <span>Exemplo natural para comparar</span>
                </div>
                <p className="italic text-text-primary">&ldquo;{turn.simulatedTranscript}&rdquo;</p>
                <p className="text-text-secondary text-[12px]">{turn.feedback}</p>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setPhase('idle');
                    setTranscript('');
                    setWrittenReply('');
                    setIslandState('idle');
                  }}
                  className="btn-interactive bg-surface hover:bg-surface-secondary border border-border/70 text-text-secondary hover:text-text-primary px-4 py-2 rounded-full text-[12px] font-medium"
                >
                  Tentar novamente
                </button>
                <button
                  type="button"
                  id="btn-immersion-continue"
                  onClick={handleContinue}
                  className="btn-interactive bg-[#94DFC8] hover:opacity-95 text-[#14221E] px-5 py-2 rounded-full text-[12px] font-semibold transition-all shadow-subtle flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
                >
                  <span>{isLastTurn ? 'Continuar para Exercícios' : 'Próxima fala'}</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
