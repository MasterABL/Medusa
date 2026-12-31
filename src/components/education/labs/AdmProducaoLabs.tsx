'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { playFeedback } from '@/lib/audioFeedback';
import { LabStageFrame } from './LabStageFrame';
import {
  ProdU2QuatroVsLab,
  ProdU3LayoutLab,
  ProdU4MrpLab,
  ProdU5PertAndLineLab,
  ProdU6PdcaPlLab,
} from './ProducaoLabsV2';

/* ============================================================================
 * UNIDADE I (fac-mod-1): MÃ¡quina do Tempo Industrial (ArtesÃ£o â†’ Massa â†’ Enxuta)
 * ============================================================================ */
function EraProducaoLab() {
  const [era, setEra] = useState<'artesao' | 'massa' | 'enxuta'>('artesao');
  const [visited, setVisited] = useState<string[]>(['artesao']);

  const eras = {
    artesao: {
      year: '1750',
      label: 'ProduÃ§Ã£o Artesanal',
      accent: '#FBBF24',
      lead: '1 mestre faz tudo do comeÃ§o ao fim: alta personalizaÃ§Ã£o, mas lento e caro.',
      cost: 92,
      stock: 15,
      variety: 95,
      speed: 18,
      facts: ['Ferramentas manuais', 'Cliente acompanha de perto', 'Baixo volume / preÃ§o alto'],
    },
    massa: {
      year: '1913',
      label: 'Massa (Taylor & Ford)',
      accent: '#38BDF8',
      lead: 'Linha de montagem, tarefas repetitivas e estoques gigantes para nunca parar a fÃ¡brica.',
      cost: 32,
      stock: 94,
      variety: 14,
      speed: 88,
      facts: ['Ford T "qualquer cor, desde que preto"', 'Alto estoque de peÃ§as paradas', 'Escala gigantesca e preÃ§o baixo'],
    },
    enxuta: {
      year: '1970+',
      label: 'Enxuta (Toyota / Lean)',
      accent: '#71DBD2',
      lead: 'ProduÃ§Ã£o puxada (Kanban/JIT): sÃ³ faz o que o cliente pediu, com zero desperdÃ­cio e variedade.',
      cost: 28,
      stock: 18,
      variety: 86,
      speed: 84,
      facts: ['Estoques mÃ­nimos (Just-in-Time)', 'Equipes multifuncionais + Kaizen', 'Alta variedade sem perder qualidade'],
    },
  };

  const cur = eras[era];
  const handleSelect = (id: 'artesao' | 'massa' | 'enxuta') => {
    setEra(id);
    setVisited((prev) => (prev.includes(id) ? prev : [...prev, id]));
    playFeedback('toggle');
  };

  return (
    <LabStageFrame
      badge="Unidade I Â· MÃ¡quina do Tempo Industrial"
      title="Do ArtesÃ£o Ã  Toyota: veja a fÃ¡brica se transformar"
      subtitle="Compare os 3 grandes modelos produtivos da histÃ³ria na prÃ¡tica â€” observe o estoque parado, o custo e a variedade mudarem na cena."
      mission="Explore as 3 eras (Artesanal, Massa e Enxuta) para comparar como a Toyota resolveu o estoque gigante do Fordismo."
      missionDone={visited.length === 3}
      accentHex={cur.accent}
    >
      {/* Seletor de Era com indicador spring layoutId */}
      <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-white/[0.04] border border-white/10">
        {(['artesao', 'massa', 'enxuta'] as const).map((id) => {
          const item = eras[id];
          const active = era === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelect(id)}
              className={`relative py-2.5 px-3 rounded-xl text-center transition-colors ${
                active ? 'text-[#0D1311] font-bold' : 'text-white/75 hover:text-white'
              }`}
            >
              {active && (
                <motion.div
                  layoutId="era-active-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  className="absolute inset-0 rounded-xl"
                  style={{ backgroundColor: item.accent }}
                />
              )}
              <span className="relative z-10 text-[10px] font-mono block opacity-80">{item.year}</span>
              <span className="relative z-10 text-[12px] sm:text-[13px] block truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Cena SVG Ilustrada por Era */}
      <div className="rounded-2xl bg-[#080E0C] border border-white/10 p-4 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={era}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.22 }}
          >
            <svg viewBox="0 0 700 185" className="w-full h-auto block" role="img" aria-label={`Cena visual ${cur.label}`}>
              {era === 'artesao' && (
                <g>
                  <rect x="60" y="110" width="210" height="45" rx="8" fill="#292214" stroke="#FBBF24" strokeWidth="1.8" />
                  <text x="165" y="137" textAnchor="middle" fill="#FDE68A" fontSize="13" fontWeight="bold">Bancada Ãšnica do Mestre</text>
                  <circle cx="165" cy="68" r="20" fill="#FBBF24" opacity="0.25" stroke="#FBBF24" strokeWidth="2" />
                  <text x="165" y="73" textAnchor="middle" fill="#FDE68A" fontSize="12" fontFamily="monospace">1x</text>
                  <path d="M295 100 L405 100" stroke="#FBBF24" strokeWidth="2.5" strokeDasharray="6 6" />
                  <polygon points="405,94 420,100 405,106" fill="#FBBF24" />
                  <rect x="440" y="64" width="200" height="74" rx="14" fill="#1E1B12" stroke="#FBBF24" strokeWidth="1.6" />
                  <text x="540" y="96" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="bold">1 PeÃ§a Sob Medida</text>
                  <text x="540" y="118" textAnchor="middle" fill="#FBBF24" fontSize="11" fontFamily="monospace">Exclusiva Â· Cara Â· Lenta</text>
                </g>
              )}

              {era === 'massa' && (
                <g>
                  {/* Pilha gigante de estoque parado */}
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <rect
                      key={i}
                      x={42 + (i % 3) * 26}
                      y={122 - Math.floor(i / 3) * 22}
                      width="22"
                      height="18"
                      rx="3"
                      fill="#F59E0B"
                      opacity="0.85"
                    />
                  ))}
                  <text x="80" y="55" textAnchor="middle" fill="#FBBF24" fontSize="10" fontFamily="monospace" fontWeight="bold">
                    ESTOQUE GIGANTE
                  </text>

                  {/* Linha reta Ford */}
                  <line x1="150" y1="110" x2="640" y2="110" stroke="#38BDF8" strokeWidth="8" strokeLinecap="round" opacity="0.3" />
                  {[200, 320, 440, 560].map((x, idx) => (
                    <g key={x}>
                      <rect x={x - 36} y="82" width="72" height="54" rx="10" fill="#10212B" stroke="#38BDF8" strokeWidth="1.6" />
                      <text x={x} y="106" textAnchor="middle" fill="#E0F2FE" fontSize="11" fontWeight="bold">Posto {idx + 1}</text>
                      <text x={x} y="123" textAnchor="middle" fill="#38BDF8" fontSize="9.5" fontFamily="monospace">1 tarefa fixa</text>
                    </g>
                  ))}
                  <text x="395" y="164" textAnchor="middle" fill="#7DD3FC" fontSize="11" fontFamily="monospace">
                    ProduÃ§Ã£o empurrada: 100% padronizado Â· Zero variedade Â· Baixo custo por unidade
                  </text>
                </g>
              )}

              {era === 'enxuta' && (
                <g>
                  {/* CÃ©lula em U Lean */}
                  <path d="M120 60 L120 130 Q120 155 155 155 L425 155 Q460 155 460 130 L460 60" fill="none" stroke="#71DBD2" strokeWidth="5" opacity="0.55" />
                  {[
                    { x: 120, y: 78, lbl: 'CÃ©lula 1' },
                    { x: 215, y: 145, lbl: 'Qualidade' },
                    { x: 365, y: 145, lbl: 'FlexÃ­vel' },
                    { x: 460, y: 78, lbl: 'Entrega JIT' },
                  ].map((n) => (
                    <g key={n.lbl}>
                      <rect x={n.x - 42} y={n.y - 18} width="84" height="36" rx="10" fill="#11241F" stroke="#71DBD2" strokeWidth="1.6" />
                      <text x={n.x} y={n.y + 4} textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="bold">{n.lbl}</text>
                    </g>
                  ))}
                  {/* CartÃ£o Kanban puxando */}
                  <rect x="520" y="58" width="140" height="72" rx="14" fill="#132922" stroke="#34D399" strokeWidth="1.8" />
                  <text x="590" y="86" textAnchor="middle" fill="#34D399" fontSize="11" fontFamily="monospace" fontWeight="bold">CARTÃƒO KANBAN</text>
                  <text x="590" y="106" textAnchor="middle" fill="#FFFFFF" fontSize="11.5">Cliente PUXA</text>
                  <text x="590" y="121" textAnchor="middle" fill="#94A3B8" fontSize="9.5">SÃ³ produz o vendido</text>
                </g>
              )}
            </svg>
          </motion.div>
        </AnimatePresence>

        <p className="text-[12.5px] text-white/80 mt-2">{cur.lead}</p>
      </div>

      {/* 4 Medidores Animados Spring */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Custo UnitÃ¡rio', val: cur.cost, color: '#FB7185' },
          { label: 'Estoque Parado', val: cur.stock, color: '#FBBF24' },
          { label: 'Variedade', val: cur.variety, color: '#A78BFA' },
          { label: 'Velocidade', val: cur.speed, color: '#71DBD2' },
        ].map((m) => (
          <div key={m.label} className="p-3 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
            <div className="flex justify-between text-[11px] font-mono">
              <span className="text-white/65">{m.label}</span>
              <span className="font-bold text-white">{m.val}%</span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: m.color }}
                animate={{ width: `${m.val}%` }}
                transition={{ type: 'spring', stiffness: 260, damping: 24 }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {cur.facts.map((f) => (
          <span key={f} className="px-3 py-1 rounded-full bg-white/[0.05] border border-white/10 text-[11.5px] text-white/85">
            {f}
          </span>
        ))}
      </div>
    </LabStageFrame>
  );
}



export function AdmProducaoUnitLab({ moduleId }: { moduleId?: string | null }) {
  switch (moduleId) {
    case 'fac-mod-1':
      return <EraProducaoLab />;
    case 'fac-mod-2':
      return <ProdU2QuatroVsLab />;
    case 'fac-mod-3':
      return <ProdU3LayoutLab />;
    case 'fac-mod-4':
      return <ProdU4MrpLab />;
    case 'fac-mod-5':
      return <ProdU5PertAndLineLab />;
    case 'fac-mod-6':
      return <ProdU6PdcaPlLab />;
    default:
      return <EraProducaoLab />;
  }
}
