'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';
import { speakLocalFirst } from '@/lib/voice/localTtsEngine';
import {
  claimMedusaVoiceChannel,
  isMedusaVoiceChannelActive,
  releaseMedusaVoiceChannel,
} from '@/lib/voice/globalAudioCoordinator';

interface SentenceStep {
  role: string;
  chunk: string;
  ptHint: string;
  cumulative: string;
}

interface ConversationalScenario {
  id: string;
  title: string;
  context: string;
  steps: SentenceStep[];
  fullTranslation: string;
}

const CONVERSATIONAL_SCENARIOS: ConversationalScenario[] = [
  {
    id: 'work-status',
    title: 'Reunião de trabalho',
    context: 'Explicar que você já terminou e conferiu um relatório',
    steps: [
      { role: '1. Sujeito + Auxiliar', chunk: "I've already", ptHint: 'Eu já...', cumulative: "I've already" },
      { role: '2. Ação principal', chunk: 'checked the report', ptHint: 'conferi o relatório', cumulative: "I've already checked the report" },
      { role: '3. Detalhe natural', chunk: 'and sent it to the team.', ptHint: 'e enviei para a equipe.', cumulative: "I've already checked the report and sent it to the team." },
    ],
    fullTranslation: 'Eu já conferi o relatório e enviei para a equipe.',
  },
  {
    id: 'daily-polite',
    title: 'Conversa do dia a dia',
    context: 'Pedir para alguém falar um pouco mais devagar com naturalidade',
    steps: [
      { role: '1. Abertura educada', chunk: 'Could you', ptHint: 'Você poderia...', cumulative: 'Could you' },
      { role: '2. Pedido direto', chunk: 'say that again', ptHint: 'dizer isso de novo', cumulative: 'Could you say that again' },
      { role: '3. Fechamento leve', chunk: 'a little more slowly?', ptHint: 'um pouco mais devagar?', cumulative: 'Could you say that again a little more slowly?' },
    ],
    fullTranslation: 'Você poderia dizer isso de novo um pouco mais devagar?',
  },
  {
    id: 'stress-meaning',
    title: 'Entonação muda o sentido',
    context: 'Perceber como a ênfase na palavra altera a intenção da frase',
    steps: [
      { role: '1. Negação', chunk: "I didn't say", ptHint: 'Eu não disse...', cumulative: "I didn't say" },
      { role: '2. Pessoa', chunk: 'you took', ptHint: 'que você pegou', cumulative: "I didn't say you took" },
      { role: '3. Objeto', chunk: 'the keys.', ptHint: 'as chaves.', cumulative: "I didn't say you took the keys." },
    ],
    fullTranslation: 'Eu não disse que você pegou as chaves.',
  },
];

export function InteractiveEnglishBlock() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [slowMode, setSlowMode] = useState(false);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cacheRef = useRef<Map<string, string>>(new Map());

  const scenario = CONVERSATIONAL_SCENARIOS[scenarioIdx] || CONVERSATIONAL_SCENARIOS[0];
  const activeStep = scenario.steps[activeStepIdx] || scenario.steps[0];

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingKey(null);
  }, []);

  useEffect(() => {
    const cache = cacheRef.current;
    return () => {
      stopAudio();
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, [stopAudio]);

  const speakNaturalEnglish = useCallback(
    async (text: string, key: string) => {
      const clean = text.trim();
      if (!clean) return;
      stopAudio();
      const token = claimMedusaVoiceChannel(stopAudio);
      setPlayingKey(key);
      playFeedback('press');

      const cacheKey = `${clean.toLowerCase()}|${slowMode ? 'slow' : 'norm'}`;
      try {
        let blobUrl = cacheRef.current.get(cacheKey);
        if (!blobUrl) {
          const res = await fetch(
            `/api/educacao/english?speak=${encodeURIComponent(clean)}${slowMode ? '&slow=1' : ''}`,
            { cache: 'force-cache' },
          );
          if (!isMedusaVoiceChannelActive(token)) return;
          if (res.ok && (res.headers.get('content-type') || '').includes('audio')) {
            const blob = await res.blob();
            if (blob.size > 150) {
              blobUrl = URL.createObjectURL(blob);
              cacheRef.current.set(cacheKey, blobUrl);
            }
          }
        }
        if (blobUrl && isMedusaVoiceChannelActive(token)) {
          const audio = new Audio(blobUrl);
          audioRef.current = audio;
          audio.onended = () => {
            if (audioRef.current === audio) audioRef.current = null;
            releaseMedusaVoiceChannel(token);
            setPlayingKey(null);
          };
          audio.onerror = () => {
            if (audioRef.current === audio) audioRef.current = null;
            releaseMedusaVoiceChannel(token);
            setPlayingKey(null);
          };
          await audio.play();
          return;
        }
      } catch {
        // fallback local EN-US
      }

      if (isMedusaVoiceChannelActive(token)) {
        speakLocalFirst(clean, {
          lang: 'en-US',
          rate: slowMode ? 0.78 : 0.98,
          onEnd: () => {
            releaseMedusaVoiceChannel(token);
            setPlayingKey(null);
          },
        });
      }
    },
    [slowMode, stopAudio],
  );

  return (
    <div className="w-full rounded-2xl bg-[#101820] border border-[#9ACBF5]/30 p-5 sm:p-6 shadow-calm flex flex-col gap-5 text-white relative overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-[#9ACBF5]/20 border border-[#9ACBF5]/40 text-[#9ACBF5] flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px]">record_voice_over</span>
          </span>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#9ACBF5] block font-semibold">
              Construção Conversacional · Ouça cada etapa
            </span>
            <h3 className="text-[15.5px] font-bold text-white">{scenario.title}</h3>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setSlowMode((v) => !v)}
            className={`px-3 py-1 rounded-full text-[11px] font-mono border transition-colors ${
              slowMode
                ? 'bg-[#F2CFA0]/20 border-[#F2CFA0]/50 text-[#F2CFA0]'
                : 'bg-white/[0.06] border-white/15 text-white/80 hover:text-white'
            }`}
          >
            {slowMode ? 'Velocidade 0.75x' : 'Velocidade 1.0x'}
          </button>
          <button
            type="button"
            onClick={() => {
              const next = (scenarioIdx + 1) % CONVERSATIONAL_SCENARIOS.length;
              setScenarioIdx(next);
              setActiveStepIdx(0);
              stopAudio();
            }}
            className="px-3 py-1 rounded-full text-[11px] font-medium bg-white/[0.08] border border-white/15 hover:bg-white/[0.14] text-white"
          >
            Trocar situação →
          </button>
        </div>
      </div>

      <p className="text-[12.5px] text-white/75">{scenario.context}</p>

      {/* Etapas clicáveis da frase com áudio natural individual */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {scenario.steps.map((step, idx) => {
          const isActive = idx === activeStepIdx;
          const isPlayingThis = playingKey === `step-${idx}`;
          return (
            <button
              key={step.role}
              type="button"
              onClick={() => {
                setActiveStepIdx(idx);
                void speakNaturalEnglish(step.chunk, `step-${idx}`);
              }}
              className={`text-left p-3.5 rounded-xl border transition-all flex flex-col gap-1.5 ${
                isActive
                  ? 'bg-[#9ACBF5]/20 border-[#9ACBF5] ring-1 ring-[#9ACBF5]/40'
                  : 'bg-white/[0.04] border-white/12 hover:bg-white/[0.08]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono text-[#9ACBF5]">
                <span>{step.role}</span>
                <span className="material-symbols-outlined text-[16px]">
                  {isPlayingThis ? 'graphic_eq' : 'volume_up'}
                </span>
              </div>
              <span className="text-[15px] font-bold text-white">{step.chunk}</span>
              <span className="text-[11.5px] text-white/70">{step.ptHint}</span>
            </button>
          );
        })}
      </div>

      {/* Frase montada até a etapa atual + botão de ouvir frase completa */}
      <div className="p-4 rounded-xl bg-black/30 border border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <span className="text-[10.5px] font-mono uppercase tracking-wider text-[#94DFC8]">
            Frase montada até aqui
          </span>
          <p className="text-[16px] font-bold text-white">{activeStep.cumulative}</p>
          <p className="text-[12px] text-white/70">{scenario.fullTranslation}</p>
        </div>
        <button
          type="button"
          onClick={() =>
            void speakNaturalEnglish(
              scenario.steps[scenario.steps.length - 1].cumulative,
              'full-sentence',
            )
          }
          className="px-4 py-2 rounded-full bg-[#94DFC8] text-[#14221E] text-[12px] font-bold flex items-center gap-1.5 shrink-0 self-start sm:self-center"
        >
          <span className="material-symbols-outlined text-[16px]">
            {playingKey === 'full-sentence' ? 'graphic_eq' : 'play_circle'}
          </span>
          <span>Ouvir frase inteira</span>
        </button>
      </div>
    </div>
  );
}
