'use client';

import React, { useEffect, useState } from 'react';
import type { CouncilAgentId, MascotMood } from './MascotesIA';
import type { MascotViseme } from '@/lib/mascotVoiceEngine';

interface MascotVivoRigProps {
  id: CouncilAgentId;
  mood: MascotMood;
  viseme: MascotViseme;
  speaking: boolean;
  lookX: number; // -1..1
  lookY: number; // -1..1
}

const PALETTES: Record<
  CouncilAgentId,
  {
    bg: string;
    body: string;
    belly: string;
    accent: string;
    beakOrNose: string;
    cheek: string;
    isBird: boolean;
  }
> = {
  gemini: {
    bg: '#E8F7F4',
    body: '#A8DCD6',
    belly: '#F4FAF8',
    accent: '#63B9B0',
    beakOrNose: '#E8B87D',
    cheek: '#F2B8B5',
    isBird: true,
  },
  gpt: {
    bg: '#FBF0E4',
    body: '#E8AE84',
    belly: '#FFF8F0',
    accent: '#C47D4E',
    beakOrNose: '#3A2E2A',
    cheek: '#F2A999',
    isBird: false,
  },
  qwen: {
    bg: '#EFEBF8',
    body: '#8E88A8',
    belly: '#D8D4EB',
    accent: '#5E587A',
    beakOrNose: '#D9A760',
    cheek: '#C8B8E0',
    isBird: true,
  },
  claude: {
    bg: '#FAEEE9',
    body: '#DF9B87',
    belly: '#FBE5DC',
    accent: '#B96F5B',
    beakOrNose: '#8A4838',
    cheek: '#F2A9A2',
    isBird: false,
  },
  antigravity: {
    bg: '#E9F4F7',
    body: '#7FB7C7',
    belly: '#F2F9FB',
    accent: '#4F899B',
    beakOrNose: '#E6B85C',
    cheek: '#F0B6AC',
    isBird: true,
  },
  zapia: {
    bg: '#EFF8E6',
    body: '#A7D68B',
    belly: '#F7FCF2',
    accent: '#6EA45A',
    beakOrNose: '#D99E52',
    cheek: '#F2B6B0',
    isBird: true,
  },
};

/**
 * Personagem vetorial articulado com:
 * - Piscar natural dos olhos
 * - Pupilas acompanhando o cursor
 * - Sobrancelhas expressivas por humor
 * - Boca/bico com 5 formas reais de visema (rest, mm, aa, ee, oo) sincronizadas com formantes do áudio
 */
export function MascotVivoRig({
  id,
  mood,
  viseme,
  speaking,
  lookX,
  lookY,
}: MascotVivoRigProps) {
  const p = PALETTES[id];
  const [blinking, setBlinking] = useState(false);

  // Piscar natural com intervalo orgânico
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let alive = true;
    let timeoutId: ReturnType<typeof setTimeout>;
    const scheduleBlink = () => {
      const delay = 2600 + Math.random() * 3400;
      timeoutId = setTimeout(() => {
        if (!alive) return;
        setBlinking(true);
        setTimeout(() => {
          if (alive) setBlinking(false);
          if (alive) scheduleBlink();
        }, 135);
      }, delay);
    };
    scheduleBlink();
    return () => {
      alive = false;
      clearTimeout(timeoutId);
    };
  }, []);

  const px = Math.max(-2.6, Math.min(2.6, lookX * 2.6));
  const py = Math.max(-2.0, Math.min(2.0, lookY * 2.0));
  const headTilt = speaking ? (viseme === 'aa' ? -1.8 : viseme === 'oo' ? 1.5 : 0.6) : 0;

  const browOffset =
    mood === 'alerta' ? 2.2 : mood === 'alegre' || mood === 'comemorando' ? -2.2 : speaking ? -1 : 0;

  // Renderização anatômica dos 5 visemas reais (bico para aves, boca para raposa/polvo)
  const renderMouth = () => {
    if (p.isBird) {
      // Bico superior fixo + mandíbula inferior articulada conforme visema real
      const jawDrop =
        viseme === 'aa' ? 6.5 : viseme === 'oo' ? 4.8 : viseme === 'ee' ? 3.0 : viseme === 'mm' ? 1.2 : 0;
      const mouthWidth = viseme === 'ee' ? 9.5 : viseme === 'oo' ? 5.2 : 7.5;

      return (
        <g transform="translate(50, 62)">
          {/* Interior da boca visível quando abre */}
          {jawDrop > 1.2 && (
            <ellipse
              cx={0}
              cy={1.8 + jawDrop * 0.32}
              rx={mouthWidth * 0.62}
              ry={jawDrop * 0.52}
              fill="#6E3538"
            />
          )}
          {/* Mandíbula inferior que se move de verdade */}
          <path
            d={`M ${-mouthWidth * 0.65} ${1.5 + jawDrop * 0.15} Q 0 ${4.5 + jawDrop} ${mouthWidth * 0.65} ${1.5 + jawDrop * 0.15} Z`}
            fill="#C9924A"
          />
          {/* Bico superior */}
          <path
            d={`M ${-mouthWidth} 0 Q 0 -6.5 ${mouthWidth} 0 Q 0 3.8 ${-mouthWidth} 0 Z`}
            fill={p.beakOrNose}
          />
        </g>
      );
    }

    // Mamífero / Polvo: 5 formatos de boca reais (rest, mm, aa, ee, oo)
    return (
      <g transform="translate(50, 65)">
        {id === 'gpt' && (
          <ellipse cx={0} cy={-5.5} rx={4.2} ry={3} fill={p.beakOrNose} />
        )}
        {viseme === 'rest' && (
          <path
            d="M -6.5 0 Q 0 4.5 6.5 0"
            fill="none"
            stroke="#4A322C"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        )}
        {viseme === 'mm' && (
          <path
            d="M -6 1 Q 0 2.5 6 1"
            fill="none"
            stroke="#4A322C"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        )}
        {viseme === 'aa' && (
          <g>
            <path
              d="M -8 -1 Q 0 -2 8 -1 Q 7.5 9 0 9 Q -7.5 9 -8 -1 Z"
              fill="#6E3538"
              stroke="#4A322C"
              strokeWidth="1.5"
            />
            <ellipse cx={0} cy={6.2} rx={4.2} ry={2.1} fill="#E4888B" />
          </g>
        )}
        {viseme === 'ee' && (
          <g>
            <path
              d="M -9 -0.5 Q 0 -1.5 9 -0.5 Q 8 4.8 0 4.8 Q -8 4.8 -9 -0.5 Z"
              fill="#6E3538"
              stroke="#4A322C"
              strokeWidth="1.4"
            />
            <rect x={-5.5} y={-0.6} width={11} height={2.1} rx={1} fill="#FFFDF9" />
          </g>
        )}
        {viseme === 'oo' && (
          <ellipse
            cx={0}
            cy={3}
            rx={4.6}
            ry={5.2}
            fill="#6E3538"
            stroke="#4A322C"
            strokeWidth="1.6"
          />
        )}
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 100 100"
      className="w-full h-full block"
      aria-hidden="true"
    >
      {/* Fundo pastel suave */}
      <rect width="100" height="100" fill={p.bg} />

      <g
        style={{
          transformOrigin: '50px 58px',
          transform: `rotate(${headTilt}deg)`,
          transition: 'transform 110ms ease-out',
        }}
      >
        {/* Orelhas / Penas / Tentáculos característicos de cada animal */}
        {id === 'gemini' && (
          <>
            <path d="M 24 32 L 18 14 L 36 24 Z" fill={p.accent} />
            <path d="M 76 32 L 82 14 L 64 24 Z" fill={p.accent} />
          </>
        )}
        {id === 'gpt' && (
          <>
            <path d="M 22 36 L 16 12 L 40 25 Z" fill={p.body} />
            <path d="M 24 31 L 20 18 L 35 26 Z" fill={p.belly} />
            <path d="M 78 36 L 84 12 L 60 25 Z" fill={p.body} />
            <path d="M 76 31 L 80 18 L 65 26 Z" fill={p.belly} />
          </>
        )}
        {id === 'qwen' && (
          <path d="M 42 20 Q 50 9 58 20 Q 53 16 48 21 Z" fill={p.accent} />
        )}
        {id === 'antigravity' && (
          <path d="M 36 22 L 50 10 L 64 22 Z" fill={p.accent} />
        )}
        {id === 'zapia' && (
          <path d="M 44 21 Q 54 10 62 19 Q 53 18 46 23 Z" fill={p.accent} />
        )}
        {id === 'claude' && (
          <g fill={p.accent} opacity="0.85">
            <circle cx="24" cy="83" r="6.5" />
            <circle cx="38" cy="87" r="6" />
            <circle cx="62" cy="87" r="6" />
            <circle cx="76" cy="83" r="6.5" />
          </g>
        )}

        {/* Cabeça & Corpo */}
        <ellipse cx="50" cy="56" rx="34" ry="33" fill={p.body} />
        <ellipse cx="50" cy="68" rx="22" ry="18" fill={p.belly} opacity="0.92" />

        {/* Bochechas suaves */}
        <ellipse cx="28" cy="60" rx="5.5" ry="3.2" fill={p.cheek} opacity="0.55" />
        <ellipse cx="72" cy="60" rx="5.5" ry="3.2" fill={p.cheek} opacity="0.55" />

        {/* Sobrancelhas expressivas */}
        <path
          d={`M 29 ${37 + browOffset} Q 36 ${34 + (mood === 'alerta' ? 3 : 0)} 43 ${37 + browOffset}`}
          fill="none"
          stroke={p.accent}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d={`M 57 ${37 + browOffset} Q 64 ${34 + (mood === 'alerta' ? 3 : 0)} 71 ${37 + browOffset}`}
          fill="none"
          stroke={p.accent}
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {/* Olhos com piscar natural + pupilas seguindo cursor */}
        {blinking ? (
          <g stroke="#2C3531" strokeWidth="2.6" strokeLinecap="round" fill="none">
            <path d="M 30 48 Q 36 52 42 48" />
            <path d="M 58 48 Q 64 52 70 48" />
          </g>
        ) : (
          <g>
            {/* Olho esquerdo */}
            <circle cx="36" cy="48" r="8.2" fill="#FFFFFF" />
            <circle cx={36 + px} cy={48 + py} r="4.6" fill="#232B27" />
            <circle cx={34.3 + px * 0.6} cy={46 + py * 0.6} r="1.7" fill="#FFFFFF" />

            {/* Olho direito */}
            <circle cx="64" cy="48" r="8.2" fill="#FFFFFF" />
            <circle cx={64 + px} cy={48 + py} r="4.6" fill="#232B27" />
            <circle cx={62.3 + px * 0.6} cy={46 + py * 0.6} r="1.7" fill="#FFFFFF" />
          </g>
        )}

        {/* Boca / Bico com Visemas Reais */}
        {renderMouth()}
      </g>
    </svg>
  );
}
