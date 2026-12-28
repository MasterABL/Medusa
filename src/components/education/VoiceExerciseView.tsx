'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { TrackDefinition } from './types';

interface VoiceExerciseViewProps {
  trackDef: TrackDefinition;
  onFinish: () => void;
}

type VoicePhase = 'idle' | 'requesting' | 'listening' | 'response';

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
  onaudiostart: (() => void) | null;
  onaudioend: (() => void) | null;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((ev: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

const VOICE_TYPE_LABEL: Record<string, string> = {
  repeticao: 'Repetição',
  resposta_curta: 'Resposta Curta',
  pergunta_resposta: 'Pergunta & Resposta',
  role_play: 'Role-Play',
  pronuncia: 'Pronúncia',
  resposta_contextual: 'Resposta Contextual',
};

function tokenizeEnglish(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0);
}

function evaluateMatchFeedback(spoken: string, target: string, fallbackNote: string): {
  isStrong: boolean;
  message: string;
} {
  const targetWords = tokenizeEnglish(target);
  const spokenSet = new Set(tokenizeEnglish(spoken));
  if (targetWords.length === 0 || spokenSet.size === 0) {
    return { isStrong: false, message: 'Tente falar ou digitar a frase completa para comparar com o modelo.' };
  }
  const matched = targetWords.filter((w) => spokenSet.has(w)).length;
  const ratio = matched / targetWords.length;
  if (ratio >= 0.75) {
    return {
      isStrong: true,
      message: `Ótima resposta! Você acertou a estrutura principal. ${fallbackNote}`,
    };
  }
  if (ratio >= 0.4) {
    return {
      isStrong: false,
      message: 'Bom começo! Compare sua frase com o modelo acima e tente repetir com calma se quiser ajustar algumas palavras.',
    };
  }
  return {
    isStrong: false,
    message: 'Ficou diferente do modelo esperado — ouça a referência acima e tente novamente no seu ritmo.',
  };
}

/**
 * Exercício de Voz honesto:
 * Usa reconhecimento real do microfone via Web Speech API do navegador (en-US) quando disponível,
 * e sempre oferece resposta escrita / autoavaliação real quando o navegador não suporta ou o usuário
 * está sem microfone — zero simulação falsa com setTimeout.
 */
export function VoiceExerciseView({ trackDef, onFinish }: VoiceExerciseViewProps) {
  const { setIslandActivity, triggerIslandNotification } = useShell();
  const prompts = trackDef.voicePrompts || [];
  const [promptIndex, setPromptIndex] = useState(0);
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [transcript, setTranscript] = useState('');
  const [writtenAnswer, setWrittenAnswer] = useState('');
  const [speechSupported, setSpeechSupported] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [feedbackInfo, setFeedbackInfo] = useState<{ isStrong: boolean; message: string } | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const currentPrompt = prompts[promptIndex];
  const isLastPrompt = promptIndex === prompts.length - 1;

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
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      try {
        recognition?.abort();
      } catch {}
      setIslandActivity(null, 'microphone');
      setIslandActivity(null, 'pronunciation');
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [setIslandActivity]);

  const handlePlayModelVoice = useCallback(() => {
    if (!currentPrompt || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    playFeedback('press');
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(currentPrompt.targetPhrase);
    utter.lang = 'en-US';
    utter.rate = 0.92;
    const clear = () => setIslandActivity(null, 'pronunciation');
    utter.onstart = () => setIslandActivity({
      title: 'Modelo de pronúncia',
      kind: 'playback',
      actionLabel: 'Parar reprodução',
      onAction: () => { window.speechSynthesis.cancel(); clear(); },
    }, 'pronunciation');
    utter.onend = clear;
    utter.onerror = clear;
    window.speechSynthesis.speak(utter);
  }, [currentPrompt, setIslandActivity]);

  const finishWithInput = useCallback(
    (finalText: string) => {
      if (!currentPrompt) return;
      const cleaned = finalText.trim();
      setTranscript(cleaned);
      const evaluation = evaluateMatchFeedback(cleaned, currentPrompt.targetPhrase, currentPrompt.feedback);
      setFeedbackInfo(evaluation);
      setPhase('response');
      setIslandActivity(null, 'microphone');
      if (evaluation.isStrong) {
        triggerIslandNotification({ title: 'Boa resposta', state: 'success' });
      } else {
        playFeedback('action');
      }
    },
    [currentPrompt, setIslandActivity, triggerIslandNotification],
  );

  const handleToggleSpeak = useCallback(() => {
    if (!currentPrompt || typeof window === 'undefined') return;

    if (phase === 'listening' || phase === 'requesting') {
      const recognition = recognitionRef.current;
      if (!recognition) return;
      try {
        recognition.stop();
      } catch {
        recognitionRef.current = null;
        setIslandActivity(null, 'microphone');
        setPhase('idle');
      }
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: BrowserSpeechRecognitionConstructor;
      webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicError('Seu navegador não oferece reconhecimento de voz integrado. Use o campo de resposta escrita abaixo.');
      return;
    }

    setMicError(null);
    setFeedbackInfo(null);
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
      const ownsCapture = () => recognitionRef.current === recognition;
      const clearMic = () => setIslandActivity(null, 'microphone');

      recognition.onaudiostart = () => {
        if (!ownsCapture()) return;
        setPhase('listening');
        setIslandActivity({
          title: 'Microfone em uso',
          desc: 'Prática de pronúncia',
          kind: 'microphone',
          actionLabel: 'Parar escuta',
          onAction: () => {
            if (!ownsCapture()) return;
            try { recognition.stop(); } catch { clearMic(); }
          },
        }, 'microphone');
        playFeedback('mic');
      };
      recognition.onaudioend = () => {
        if (ownsCapture()) clearMic();
      };
      recognition.onresult = (event) => {
        if (!ownsCapture()) return;
        let combined = '';
        for (let i = 0; i < event.results.length; i++) {
          const item = event.results[i];
          if (item && item[0]) combined += `${item[0].transcript} `;
        }
        latestCaptured = combined.trim();
        setTranscript(latestCaptured);
      };

      recognition.onerror = (ev) => {
        if (!ownsCapture()) return;
        recognitionRef.current = null;
        clearMic();
        setPhase('idle');
        if (ev?.error === 'not-allowed' || ev?.error === 'service-not-allowed') {
          setMicError('Permita o uso do microfone no navegador ou digite sua resposta abaixo.');
        } else if (ev?.error === 'no-speech') {
          setMicError('Não captei nenhuma fala. Toque no microfone novamente ou digite abaixo.');
        } else {
          setMicError('Não foi possível usar o microfone agora. Você pode praticar digitando abaixo.');
        }
      };

      recognition.onend = () => {
        if (!ownsCapture()) return;
        recognitionRef.current = null;
        clearMic();
        if (latestCaptured.trim()) finishWithInput(latestCaptured);
        else setPhase('idle');
      };

      setPhase('requesting');
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setIslandActivity(null, 'microphone');
      setPhase('idle');
      setMicError('Não foi possível iniciar o microfone agora. Digite sua resposta abaixo.');
    }
  }, [currentPrompt, finishWithInput, phase, setIslandActivity]);

  const handleSubmitWritten = (e: React.FormEvent) => {
    e.preventDefault();
    if (!writtenAnswer.trim()) return;
    finishWithInput(writtenAnswer);
  };

  const handleSelfConfirm = () => {
    if (!currentPrompt) return;
    setTranscript('Praticado em voz alta (autoavaliação)');
    setFeedbackInfo({ isStrong: true, message: `Boa prática! ${currentPrompt.feedback}` });
    setPhase('response');
    triggerIslandNotification({ title: 'Prática concluída', state: 'success' });
  };

  const handleTryAgain = useCallback(() => {
    setPhase('idle');
    setTranscript('');
    setWrittenAnswer('');
    setFeedbackInfo(null);
    setMicError(null);
    setIslandActivity(null, 'microphone');
  }, [setIslandActivity]);

  const handleContinue = useCallback(() => {
    if (isLastPrompt) {
      setIslandActivity(null, 'microphone');
      onFinish();
      return;
    }
    setPromptIndex((prev) => prev + 1);
    setPhase('idle');
    setTranscript('');
    setWrittenAnswer('');
    setFeedbackInfo(null);
    setMicError(null);
    setIslandActivity(null, 'microphone');
  }, [isLastPrompt, onFinish, setIslandActivity]);

  if (!currentPrompt) return null;

  return (
    <div
      id="voice-exercise-container"
      className="study-stage-enter w-full flex flex-col gap-4 max-w-3xl mx-auto pb-14"
    >
      <div className="flex flex-col gap-1 border-b border-border/70 pb-4">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#2E7D6A] dark:text-[#94DFC8] bg-[#94DFC8]/18 px-2.5 py-0.5 rounded-full border border-[#94DFC8]/35 w-fit">
            Exercício de Voz · {promptIndex + 1} de {prompts.length}
          </span>
          <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted bg-surface-secondary px-2.5 py-0.5 rounded-full border border-border/60 w-fit">
            {VOICE_TYPE_LABEL[currentPrompt.type] ?? currentPrompt.type}
          </span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
          Prática de Pronúncia
        </h1>
        <div className="flex items-center gap-1.5 pt-1" aria-hidden="true">
          {prompts.map((p, i) => (
            <span
              key={p.id}
              className={`h-1.5 rounded-full transition-all ${
                i === promptIndex ? 'w-6 bg-[#94DFC8]' : i < promptIndex ? 'w-1.5 bg-[#2E7D6A] dark:bg-[#94DFC8]/70' : 'w-1.5 bg-border'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="bg-surface rounded-2xl p-6 sm:p-8 border border-border/70 shadow-calm flex flex-col items-center text-center gap-5">
        <p className="text-[13px] text-text-secondary max-w-md">{currentPrompt.instruction}</p>

        <div className="w-full max-w-lg p-4 rounded-xl bg-surface-secondary/70 border border-border/60 space-y-2.5">
          <p className="text-[16px] font-medium text-text-primary leading-relaxed">
            &ldquo;{currentPrompt.targetPhrase}&rdquo;
          </p>
          <button
            type="button"
            onClick={handlePlayModelVoice}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface border border-border/70 hover:border-[#9ACBF5] text-[11.5px] font-medium text-text-secondary hover:text-text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[15px] text-[#3B74A6] dark:text-[#9ACBF5]">volume_up</span>
            <span>Ouvir referência em inglês</span>
          </button>
        </div>

        {/* Microfone real via Web Speech API quando disponível */}
        {speechSupported && (
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              id="btn-voice-exercise-speak"
              onClick={handleToggleSpeak}
              aria-label={(phase === 'listening' || phase === 'requesting') ? 'Parar escuta' : 'Falar no microfone'}
              className={`btn-interactive w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-all focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none ${
                phase === 'listening'
                  ? 'bg-[#F0A8B0] text-[#1C1416] island-voice-active'
                  : 'bg-[#94DFC8] hover:bg-[#A6E6D2] text-[#14221E]'
              }`}
            >
              <span className="material-symbols-outlined text-[30px]">
                {(phase === 'listening' || phase === 'requesting') ? 'stop' : 'mic'}
              </span>
            </button>
            <span className="text-[11px] font-mono text-text-muted uppercase tracking-wider">
              {phase === 'listening' ? 'Microfone em uso. Toque para encerrar.' : phase === 'requesting' ? 'Aguardando o microfone' : 'Toque para falar em inglês'}
            </span>
          </div>
        )}

        {micError && (
          <p className="text-[12px] text-[#9E6F32] dark:text-[#F2CFA0] max-w-md">{micError}</p>
        )}

        {/* Alternativa honesta: digitar resposta ou marcar prática em voz alta */}
        {phase !== 'response' && (
          <div className="w-full max-w-lg space-y-2.5 pt-1">
            <form onSubmit={handleSubmitWritten} className="flex items-center gap-2">
              <input
                type="text"
                value={writtenAnswer}
                onChange={(e) => setWrittenAnswer(e.target.value)}
                placeholder={
                  speechSupported
                    ? 'Ou digite a frase em inglês aqui...'
                    : 'Digite a frase em inglês para verificar...'
                }
                className="flex-1 min-w-0 px-3.5 py-2 rounded-xl bg-surface-secondary border border-border/70 text-[13px] text-text-primary outline-none focus:border-[#94DFC8]"
              />
              <button
                type="submit"
                disabled={!writtenAnswer.trim()}
                className="px-3.5 py-2 rounded-xl bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold disabled:opacity-45 shrink-0"
              >
                Conferir
              </button>
            </form>

            <button
              type="button"
              onClick={handleSelfConfirm}
              className="text-[11.5px] text-text-muted hover:text-text-primary underline underline-offset-2"
            >
              Já pratiquei em voz alta — avançar
            </button>
          </div>
        )}

        {transcript && (
          <div
            id="voice-exercise-transcript"
            className="w-full max-w-lg p-3 rounded-xl bg-surface-secondary/50 border border-border/50 text-[13px] text-text-primary"
          >
            <span className="text-[10px] font-mono uppercase text-text-muted block mb-0.5">Sua resposta</span>
            <span className="italic">&ldquo;{transcript}&rdquo;</span>
          </div>
        )}

        {phase === 'response' && feedbackInfo && (
          <div
            id="voice-exercise-feedback"
            className={`w-full max-w-lg p-4 rounded-xl border text-[13px] text-text-primary font-medium flex items-center gap-2 justify-center ${
              feedbackInfo.isStrong
                ? 'bg-[#94DFC8]/16 border-[#94DFC8]/45'
                : 'bg-[#F2CFA0]/18 border-[#F2CFA0]/45'
            }`}
          >
            <span className="material-symbols-outlined text-[18px] text-[#2E7D6A] dark:text-[#94DFC8] shrink-0">
              {feedbackInfo.isStrong ? 'check_circle' : 'info'}
            </span>
            <span>{feedbackInfo.message}</span>
          </div>
        )}

        {phase === 'response' && (
          <div className="flex items-center gap-3 flex-wrap justify-center">
            <button
              type="button"
              id="btn-voice-exercise-retry"
              onClick={handleTryAgain}
              className="btn-interactive bg-surface hover:bg-surface-secondary border border-border/70 text-text-secondary hover:text-text-primary px-4 py-2 rounded-full text-[12px] font-medium transition-all focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
            >
              Tentar novamente
            </button>
            <button
              type="button"
              id="btn-voice-exercise-continue"
              onClick={handleContinue}
              className="btn-interactive bg-[#94DFC8] hover:opacity-95 text-[#14221E] px-5 py-2 rounded-full text-[12px] font-semibold transition-all shadow-subtle flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
            >
              <span>{isLastPrompt ? 'Continuar para Live Immersion' : 'Próxima frase'}</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
