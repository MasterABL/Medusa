'use client';

import React from 'react';

export function CopoAguaAnimado({
  ml,
  meta = 3000,
  splashKey = 0,
}: {
  ml: number;
  meta?: number;
  splashKey?: number;
}) {
  const pct = Math.max(0, Math.min(100, Math.round((ml / meta) * 100)));
  // Interior útil do copo no viewBox 0 0 80 100: y=18 (cheio) até y=86 (vazio)
  const liquidY = 86 - (pct / 100) * 66;

  return (
    <div className="relative w-[76px] h-[94px] flex-shrink-0 select-none" aria-label={`Copo de água em ${pct}%`}>
      <svg viewBox="0 0 80 100" className="w-full h-full overflow-visible">
        <defs>
          <clipPath id="medusa-glass-clip">
            <path d="M17 16 L63 16 L57 86 Q56.5 90 52 90 L28 90 Q23.5 90 23 86 Z" />
          </clipPath>
          <linearGradient id="medusa-water-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8DE8DF" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#5EC9BF" stopOpacity="0.98" />
          </linearGradient>
        </defs>

        {/* Fundo suave do copo */}
        <path
          d="M17 16 L63 16 L57 86 Q56.5 90 52 90 L28 90 Q23.5 90 23 86 Z"
          fill="rgba(113, 219, 210, 0.08)"
        />

        {/* Água subindo com onda animada */}
        <g clipPath="url(#medusa-glass-clip)">
          <g
            style={{
              transform: `translateY(${liquidY}px)`,
              transition: 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* Onda traseira suave */}
            <path
              className="water-wave-slide"
              d="M0 3 Q20 -3 40 3 T80 3 T120 3 T160 3 L160 95 L0 95 Z"
              fill="#ADE4B5"
              fillOpacity="0.38"
            />
            {/* Onda principal */}
            <path
              className="water-wave-slide"
              style={{ animationDuration: '2.7s' }}
              d="M0 1 Q20 6 40 1 T80 1 T120 1 T160 1 L160 95 L0 95 Z"
              fill="url(#medusa-water-grad)"
            />
          </g>

          {/* Bolhinhas ao adicionar água */}
          {splashKey > 0 && pct > 0 && (
            <g key={splashKey}>
              <circle cx="32" cy={Math.min(82, liquidY + 18)} r="2.4" fill="#FAFDF5" fillOpacity="0.85" className="water-bubble-rise" />
              <circle
                cx="46"
                cy={Math.min(84, liquidY + 24)}
                r="1.8"
                fill="#FAFDF5"
                fillOpacity="0.75"
                className="water-bubble-rise"
                style={{ animationDelay: '0.16s' }}
              />
              <circle
                cx="39"
                cy={Math.min(80, liquidY + 12)}
                r="1.5"
                fill="#FAFDF5"
                fillOpacity="0.8"
                className="water-bubble-rise"
                style={{ animationDelay: '0.28s' }}
              />
            </g>
          )}
        </g>

        {/* Contorno do copo de vidro */}
        <path
          d="M15 14 L65 14 L58.5 86.5 Q58 92 52 92 L28 92 Q22 92 21.5 86.5 Z"
          fill="none"
          stroke="var(--color-border-strong)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Reflexo vertical sutil no vidro */}
        <path
          d="M22 24 L25.5 78"
          stroke="#FFFFFF"
          strokeOpacity="0.32"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
