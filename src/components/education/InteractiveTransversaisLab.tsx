'use client';

import React, { useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';

const MILESTONES = [
  {
    year: '1948',
    title: 'DUDH (ONU)',
    tag: 'Direitos Humanos',
    desc: 'Declaração Universal dos Direitos Humanos: dignidade, igualdade e proteção contra discriminação como padrão global.',
  },
  {
    year: '1988',
    title: 'Constituição Federal',
    tag: 'Cidadania BR',
    desc: 'Art. 5º e Art. 225: direitos fundamentais individuais/sociais e meio ambiente ecologicamente equilibrado como dever de todos.',
  },
  {
    year: '2003',
    title: 'Lei 10.639/03',
    tag: 'Diversidade',
    desc: 'Obrigatoriedade do ensino da História e Cultura Afro-Brasileira e Africana, valorizando identidade e enfrentando o racismo estrutural.',
  },
  {
    year: '2010',
    title: 'PNRS (Lei 12.305)',
    tag: 'Sustentabilidade',
    desc: 'Política Nacional de Resíduos Sólidos: responsabilidade compartilhada, logística reversa e Produção mais Limpa (ISO 14001).',
  },
];

/**
 * Simulador Visual — Temas Transversais (Linha do Tempo + Radar ESG)
 */
export function InteractiveTransversaisLab() {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = MILESTONES[activeIdx];

  return (
    <div
      id="transversais-visual-lab"
      className="p-5 sm:p-6 rounded-2xl bg-[#0E1513] border border-medusa-primary/30 text-white shadow-calm flex flex-col gap-4 overflow-hidden"
    >
      <div className="space-y-0.5 border-b border-white/10 pb-3">
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-medusa-primary block">
          Linha do Tempo Interativa · Temas Transversais
        </span>
        <h3 className="text-[16px] font-bold text-white">
          Marcos Legais: Direitos Humanos, Cultura &amp; Sustentabilidade
        </h3>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {MILESTONES.map((m, idx) => (
          <button
            key={m.year}
            type="button"
            onClick={() => {
              setActiveIdx(idx);
              playFeedback('toggle');
            }}
            className={`p-3 rounded-xl border text-left transition-all ${
              activeIdx === idx
                ? 'bg-medusa-primary/20 border-medusa-primary text-white scale-[1.02]'
                : 'bg-white/[0.04] border-white/10 text-white/70 hover:text-white'
            }`}
          >
            <span className="text-[15px] font-mono font-extrabold text-medusa-primary block">{m.year}</span>
            <span className="text-[12px] font-semibold block truncate">{m.title}</span>
          </button>
        ))}
      </div>

      <div className="p-4 rounded-xl bg-[#09100E] border border-white/10 flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <span className="text-[10.5px] font-mono uppercase px-2 py-0.5 rounded-full bg-medusa-primary/15 text-medusa-primary border border-medusa-primary/35 font-bold">
            {current.year} · {current.tag}
          </span>
          <span className="text-[14px] font-bold text-white">{current.title}</span>
        </div>
        <p className="text-[13px] text-white/85 leading-relaxed">{current.desc}</p>
      </div>
    </div>
  );
}
