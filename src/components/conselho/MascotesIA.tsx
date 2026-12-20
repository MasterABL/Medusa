'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { mascotVoiceEngine, useMascotSpeechState } from '@/lib/mascotVoiceEngine';
import { MascotVivoRig } from './MascotVivoRig';

const MascoteRiveCanvas = dynamic(
  () => import('./MascoteRiveCanvas').then((m) => m.MascoteRiveCanvas),
  { ssr: false }
);

export type MascotStyleMode = 'vivo' | '3d';
const MASCOT_STYLE_KEY = 'medusa_mascot_style_v1';

export function useMascotStyleMode(): [MascotStyleMode, (next: MascotStyleMode) => void] {
  const [mode, setModeState] = useState<MascotStyleMode>('vivo');

  useEffect(() => {
    const sync = () => {
      try {
        const saved = localStorage.getItem(MASCOT_STYLE_KEY);
        if (saved === '3d' || saved === 'vivo') setModeState(saved);
      } catch {}
    };
    sync();
    window.addEventListener('medusa:mascot-style', sync);
    return () => window.removeEventListener('medusa:mascot-style', sync);
  }, []);

  const setMode = (next: MascotStyleMode) => {
    setModeState(next);
    try {
      localStorage.setItem(MASCOT_STYLE_KEY, next);
      window.dispatchEvent(new Event('medusa:mascot-style'));
    } catch {}
  };

  return [mode, setMode];
}

export type CouncilAgentId = 'gemini' | 'gpt' | 'qwen' | 'claude' | 'antigravity' | 'zapia';

export type MascotMood = 'idle' | 'alegre' | 'pensativo' | 'alerta' | 'comemorando' | 'falando';

export interface MascotProfile {
  id: CouncilAgentId;
  name: string;
  animal: string;
  role: string;
  tier: string;
  imageSrc: string;
  riveSrc: string;
  pastelBg: string;
  pastelBorder: string;
  pastelText: string;
  voiceLabel: string;
  strength: string;
  limit: string;
  greeting: string;
}

export const COUNCIL_MASCOTS: Record<CouncilAgentId, MascotProfile> = {
  gemini: {
    id: 'gemini',
    name: 'Gemini',
    animal: 'Coruja',
    role: 'A Estrategista',
    tier: 'Tier 1 · Principal',
    imageSrc: '/mascotes/gemini-coruja.jpg',
    riveSrc: '/mascotes/rive/gemini.riv',
    pastelBg: 'rgba(113, 219, 210, 0.22)',
    pastelBorder: 'rgba(113, 219, 210, 0.65)',
    pastelText: '#26736C',
    voiceLabel: 'Francisca Neural · PT-BR',
    strength: 'Visão global, NotebookLM, triagem de Gmail e estudo leve.',
    limit: 'Não executa comandos locais no notebook.',
    greeting: 'Bom dia. Escolhemos só o essencial de hoje para você avançar com calma.',
  },
  gpt: {
    id: 'gpt',
    name: 'ChatGPT',
    animal: 'Raposa',
    role: 'O Pragmático',
    tier: 'Tier 2 · Produto & Caixa',
    imageSrc: '/mascotes/gpt-raposa.jpg',
    riveSrc: '/mascotes/rive/gpt.riv',
    pastelBg: 'rgba(173, 228, 181, 0.24)',
    pastelBorder: 'rgba(173, 228, 181, 0.68)',
    pastelText: '#2E6F40',
    voiceLabel: 'Antonio Neural · PT-BR',
    strength: 'Decisões financeiras, metas, produto e revisão de qualidade.',
    limit: 'Sem alteração automática na sua agenda.',
    greeting: 'Antes de confirmar, confira o impacto desta escolha no orçamento do mês.',
  },
  qwen: {
    id: 'qwen',
    name: 'Qwen-3.8',
    animal: 'Corvo',
    role: 'Advogado do Diabo',
    tier: 'Revisor Crítico',
    imageSrc: '/mascotes/qwen-corvo.jpg',
    riveSrc: '/mascotes/rive/qwen.riv',
    pastelBg: 'rgba(201, 195, 230, 0.26)',
    pastelBorder: 'rgba(167, 158, 214, 0.65)',
    pastelText: '#5A5080',
    voiceLabel: 'Antonio Analítico · PT-BR',
    strength: 'Corta excessos, filtra ruído no e-mail e aponta furos de plano.',
    limit: 'Atua na análise crítica, não em edição externa.',
    greeting: 'Separei só o que pede ação real hoje e deixei o ruído pronto para arquivar.',
  },
  claude: {
    id: 'claude',
    name: 'Claude',
    animal: 'Polvo',
    role: 'O Arquiteto',
    tier: 'Tier 4 · Poupado',
    imageSrc: '/mascotes/claude-polvo.jpg',
    riveSrc: '/mascotes/rive/claude.riv',
    pastelBg: 'rgba(227, 160, 142, 0.24)',
    pastelBorder: 'rgba(227, 160, 142, 0.65)',
    pastelText: '#8E4A3A',
    voiceLabel: 'Brian Neural · Calmo',
    strength: 'Arquitetura profunda, segurança e integridade de dados.',
    limit: 'Cota gratuita curta — acionado apenas em decisões críticas.',
    greeting: 'Nuvem sincronizada por registro e segredos protegidos no servidor.',
  },
  antigravity: {
    id: 'antigravity',
    name: 'Antigravity',
    animal: 'Falcão',
    role: 'O Engenheiro',
    tier: 'Infra Local & Nuvem',
    imageSrc: '/mascotes/antigravity-falcao.jpg',
    riveSrc: '/mascotes/rive/antigravity.riv',
    pastelBg: 'rgba(113, 219, 210, 0.22)',
    pastelBorder: 'rgba(255, 241, 140, 0.72)',
    pastelText: '#266C66',
    voiceLabel: 'Antonio Ágil · PT-BR',
    strength: 'Código do Medusa, sync D1, automação e estabilidade.',
    limit: 'Depende do notebook para ações locais.',
    greeting: 'Passo a passo calmo hoje constrói consistência sem peso.',
  },
  zapia: {
    id: 'zapia',
    name: 'Zapia',
    animal: 'Beija-flor',
    role: 'A Operacional',
    tier: 'Tier 3 · Agenda & Ritmo',
    imageSrc: '/mascotes/zapia-beijaflor.jpg',
    riveSrc: '/mascotes/rive/zapia.riv',
    pastelBg: 'rgba(208, 234, 163, 0.26)',
    pastelBorder: 'rgba(173, 228, 181, 0.68)',
    pastelText: '#496E24',
    voiceLabel: 'Ava Neural · Leve',
    strength: 'Conflitos de agenda, prazos confirmados e lembretes gentis.',
    limit: 'Não edita eventos nem envia mensagens sem autorização.',
    greeting: 'Uma pausa para beber água pode ser bem-vinda.',
  },
};

export const ENABLED_RIVE_MASCOTS: Partial<Record<CouncilAgentId, string>> = {};

export function speakAsMascot(
  id: CouncilAgentId,
  text: string,
  phraseKey?: string,
  sourceInstanceId?: string
) {
  void mascotVoiceEngine.speakSingle({ agentId: id, text, phraseKey, sourceInstanceId });
}

export function stopMascotSpeech() {
  mascotVoiceEngine.stop();
}

/**
 * Mascote limpo e calmo (zero pulso irritante, zero stickers artificiais de boca/asa):
 * - Quando parado: retrato 3D nítido e sereno com leve acompanhamento de cursor (ou Rive .riv real)
 * - Quando falando: expansão suave e anel de onda vocal sincronizado com o áudio neural real
 */
export function MascotAvatar({
  id,
  size = 52,
  speaking = false,
  mood = 'idle',
  enableCursorTrack = false,
  interactive = false,
  instanceId,
  expandOnSpeak = false,
  riveUrl,
}: {
  id: CouncilAgentId;
  size?: number;
  speaking?: boolean;
  mood?: MascotMood;
  enableCursorTrack?: boolean;
  interactive?: boolean;
  instanceId?: string;
  expandOnSpeak?: boolean;
  riveUrl?: string;
}) {
  const m = COUNCIL_MASCOTS[id];
  const speech = useMascotSpeechState();
  const [styleMode] = useMascotStyleMode();

  const matchesInstance =
    speech.speakingAgentId === id &&
    (!speech.sourceInstanceId || !instanceId || speech.sourceInstanceId === instanceId);
  const isActuallySpeaking = speaking || matchesInstance;
  const voiceEnergy = isActuallySpeaking ? speech.mouthOpenness : 0;
  const activeViseme = isActuallySpeaking ? speech.viseme : 'rest';
  const effectiveMood: MascotMood = isActuallySpeaking ? 'falando' : mood;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [look, setLook] = useState({ x: 0, y: 0 });

  const targetRiveUrl = riveUrl || ENABLED_RIVE_MASCOTS[id];
  const hasRiveFile = Boolean(targetRiveUrl);

  useEffect(() => {
    if (!enableCursorTrack || typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    let rafId = 0;
    const handlePointerMove = (e: PointerEvent) => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const el = containerRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 320));
        const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 320));
        setLook({ x: dx, y: dy });
      });
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [enableCursorTrack]);

  const handleClick = () => {
    if (!interactive) return;
    if (isActuallySpeaking) {
      stopMascotSpeech();
    } else {
      speakAsMascot(id, m.greeting, undefined, instanceId);
    }
  };

  const scaleVal = expandOnSpeak && isActuallySpeaking ? 1.08 + voiceEnergy * 0.04 : 1;
  const bodyTransform = enableCursorTrack
    ? `perspective(280px) rotateY(${(look.x * 7).toFixed(2)}deg) rotateX(${(-look.y * 6).toFixed(2)}deg) scale(${scaleVal.toFixed(3)})`
    : `scale(${scaleVal.toFixed(3)})`;

  return (
    <div
      ref={containerRef}
      onClick={interactive ? handleClick : undefined}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? `Ouvir ${m.name} (${m.animal})` : undefined}
      aria-hidden={interactive ? undefined : true}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleClick();
              }
            }
          : undefined
      }
      style={{
        width: size,
        height: size,
        background: m.pastelBg,
        borderColor: effectiveMood === 'alerta' ? '#C45B5B' : m.pastelBorder,
      }}
      className={`relative rounded-full border-2 flex items-center justify-center shrink-0 select-none transition-all duration-300 ${
        interactive
          ? 'cursor-pointer hover:shadow-md active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring'
          : ''
      } ${
        isActuallySpeaking
          ? 'shadow-[0_0_0_4px_rgba(113,219,210,0.28)]'
          : effectiveMood === 'alerta'
            ? 'shadow-[0_0_0_3px_rgba(196,91,91,0.22)]'
            : 'shadow-subtle'
      }`}
      title={`${m.name} · ${m.animal}`}
    >
      {/* Anel vocal suave que acompanha a voz real sem parecer cartoon */}
      {isActuallySpeaking && voiceEnergy > 0.08 && (
        <span
          aria-hidden="true"
          style={{
            borderColor: m.pastelBorder,
            transform: `scale(${(1.05 + voiceEnergy * 0.18).toFixed(3)})`,
            opacity: Math.min(0.8, 0.25 + voiceEnergy * 0.55),
          }}
          className="pointer-events-none absolute inset-0 rounded-full border-2 transition-transform duration-75"
        />
      )}

      <div
        className="w-full h-full rounded-full overflow-hidden relative bg-[#F8F5EE]"
        style={{
          transform: bodyTransform,
          transition: 'transform 160ms cubic-bezier(0.2, 0.9, 0.25, 1)',
        }}
      >
        {hasRiveFile && targetRiveUrl ? (
          <MascoteRiveCanvas
            src={targetRiveUrl}
            mood={effectiveMood}
            lookX={look.x}
            lookY={look.y}
            className="w-full h-full"
          />
        ) : styleMode === 'vivo' ? (
          <MascotVivoRig
            id={id}
            mood={effectiveMood}
            viseme={activeViseme}
            speaking={isActuallySpeaking}
            lookX={look.x}
            lookY={look.y}
          />
        ) : (
          <img
            src={m.imageSrc}
            alt={`${m.name} (${m.animal})`}
            draggable={false}
            className="w-full h-full object-cover scale-[1.1]"
          />
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{ boxShadow: 'inset 0 0 10px rgba(28, 36, 32, 0.14)' }}
        />
      </div>
    </div>
  );
}
