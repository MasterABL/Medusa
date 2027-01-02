'use client';

import React, { useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';

/**
 * Laboratório Visual Interativo de Biologia (Ecologia — #1 no ENEM)
 * Mostra plantas aquáticas, peixes, sol, algas e oxigênio dissolvido reagindo em tempo real
 * ao nível de nutrientes/esgoto (Eutrofização) + cadeia trófica clicável.
 */
export function InteractiveBiologyEcologyLab() {
  const [nutrientLevel, setNutrientLevel] = useState<number>(20); // 0 = lago limpo, 100 = eutrofizado
  const [selectedTrophic, setSelectedTrophic] = useState<'produtor' | 'primario' | 'secundario' | 'decompositor'>('produtor');

  const algaeOpacity = Math.min(0.92, 0.08 + (nutrientLevel / 100) * 0.85);
  const oxygenPct = Math.max(8, Math.round(96 - nutrientLevel * 0.88));
  const lightReach = Math.max(15, 100 - nutrientLevel * 0.85);
  const isCritical = oxygenPct < 35;

  const trophicInfo: Record<
    typeof selectedTrophic,
    { label: string; example: string; energy: string; mercury: string; desc: string }
  > = {
    produtor: {
      label: 'Produtores (Plantas & Algas)',
      example: 'Fitoplâncton, aguapés e plantas aquáticas',
      energy: '100% da energia',
      mercury: '1x (base)',
      desc: 'Fazem fotossíntese usando luz solar e liberam oxigênio (O₂). São a base de toda cadeia alimentar.',
    },
    primario: {
      label: 'Consumidores Primários (Herbívoros)',
      example: 'Zooplâncton e peixes pequenos',
      energy: '~10% da energia',
      mercury: '10x acumulado',
      desc: 'Comem algas e plantas. Só cerca de 10% da energia passa adiante — o resto vira calor e movimento.',
    },
    secundario: {
      label: 'Consumidores de Topo (Predadores)',
      example: 'Peixes grandes, garças e humanos',
      energy: '~1% da energia',
      mercury: '100x+ (Magnificação Trófica)',
      desc: 'Recebem menos energia, mas concentram muito mais poluentes persistentes (como o metal pesado mercúrio e o inseticida organoclorado DDT) — pegadinha clássica do ENEM!',
    },
    decompositor: {
      label: 'Decompositores (Bactérias & Fungos)',
      example: 'Bactérias aeróbicas no fundo do lago',
      energy: 'Reciclam matéria',
      mercury: 'Devolvem nutrientes',
      desc: 'Quando muitas algas morrem de uma vez, as bactérias se multiplicam e consomem todo o O₂ da água, sufocando os peixes.',
    },
  };

  const activeInfo = trophicInfo[selectedTrophic];

  return (
    <div
      id="biology-ecology-visual-lab"
      className="w-full rounded-2xl bg-[#0E1613] border border-medusa-primary/30 p-5 sm:p-6 shadow-calm flex flex-col gap-5 text-white overflow-hidden"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-medusa-primary/20 border border-medusa-primary/40 text-medusa-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px]">eco</span>
          </span>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-medusa-primary font-bold block">
              Simulador Visual · Biologia ENEM (#1 Ecologia)
            </span>
            <h3 className="text-[15.5px] sm:text-[17px] font-bold text-white">
              Ecossistema Aquático, Eutrofização e Cadeia Alimentar
            </h3>
          </div>
        </div>

        <span
          className={`text-[11px] font-mono font-semibold px-3 py-1 rounded-full border self-start sm:self-auto whitespace-nowrap ${
            isCritical
              ? 'bg-red-500/15 text-red-300 border-red-500/40'
              : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
          }`}
        >
          O₂ dissolvido: {oxygenPct}% · {isCritical ? 'Hipóxia (Peixes em risco!)' : 'Lago equilibrado'}
        </span>
      </div>

      {/* Ilustração SVG Viva do Lago (Sol, Algas, Plantas, Peixes e Bactérias) */}
      <div className="w-full rounded-xl overflow-hidden border border-white/10 bg-[#091214] relative">
        <svg viewBox="0 0 720 260" className="w-full h-auto block" role="img" aria-label="Simulador visual de ecossistema aquático e eutrofização">
          <defs>
            <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#122634" />
              <stop offset="100%" stopColor="#1B3B4B" />
            </linearGradient>
            <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isCritical ? '#1C3B2B' : '#0E4D64'} />
              <stop offset="100%" stopColor={isCritical ? '#0C1A13' : '#072230'} />
            </linearGradient>
          </defs>

          {/* Céu */}
          <rect x="0" y="0" width="720" height="72" fill="url(#skyGrad)" />

          {/* Sol + Raios */}
          <circle cx="635" cy="34" r="18" fill="#FFE066" />
          <g stroke="#FFE066" strokeWidth="2" opacity={lightReach / 100}>
            <line x1="600" y1="54" x2="540" y2="145" strokeDasharray="5 5" />
            <line x1="635" y1="58" x2="605" y2="165" strokeDasharray="5 5" />
            <line x1="560" y1="52" x2="460" y2="135" strokeDasharray="5 5" />
          </g>

          {/* Cano de despejo de esgoto/fertilizante (esquerda) */}
          <rect x="0" y="42" width="54" height="18" rx="3" fill="#4B5563" />
          {nutrientLevel > 15 && (
            <path
              d="M54 51 Q76 58 84 82"
              fill="none"
              stroke="#A3E635"
              strokeWidth={Math.max(2, nutrientLevel / 14)}
              strokeLinecap="round"
              opacity="0.75"
            />
          )}

          {/* Água */}
          <rect x="0" y="72" width="720" height="188" fill="url(#waterGrad)" />

          {/* Tapete de Algas na Superfície (cresce com o slider!) */}
          <rect x="0" y="70" width="720" height={8 + (nutrientLevel / 100) * 18} fill="#4ADE80" opacity={algaeOpacity} />
          <text x="16" y="64" fill="#A7F3D0" fontSize="11" fontFamily="monospace">
            {nutrientLevel > 60 ? 'Bloom de algas bloqueando a luz solar!' : 'Superfície limpa · luz entra normalmente'}
          </text>

          {/* Fundo do lago */}
          <path d="M0 232 Q180 220 360 234 T720 228 L720 260 L0 260 Z" fill="#1F2923" />

          {/* Plantas aquáticas (Produtores) */}
          <g
            className="cursor-pointer"
            onClick={() => {
              setSelectedTrophic('produtor');
              playFeedback('toggle');
            }}
          >
            {[115, 145, 520, 555, 610].map((px, i) => (
              <path
                key={px}
                d={`M${px} 234 Q${px - 10} 195 ${px + 6} ${155 + (i % 2) * 14} Q${px + 16} 195 ${px + 8} 234`}
                fill={isCritical ? '#5C6F52' : '#22C55E'}
                opacity="0.9"
              />
            ))}
          </g>

          {/* Peixes pequenos (Consumidores primários) */}
          <g
            className="cursor-pointer"
            opacity={isCritical ? 0.35 : 0.95}
            transform={isCritical ? 'translate(0, 18) rotate(180 250 150)' : ''}
            onClick={() => {
              setSelectedTrophic('primario');
              playFeedback('toggle');
            }}
          >
            <ellipse cx="245" cy="148" rx="18" ry="8" fill="#38BDF8" />
            <polygon points="227,148 214,140 214,156" fill="#0284C7" />
            <circle cx="255" cy="146" r="2" fill="#0F172A" />

            <ellipse cx="310" cy="172" rx="16" ry="7" fill="#67E8F9" />
            <polygon points="294,172 282,165 282,179" fill="#0891B2" />
            <circle cx="319" cy="170" r="2" fill="#0F172A" />
          </g>

          {/* Peixe Predador (Consumidor secundário) */}
          <g
            className="cursor-pointer"
            opacity={isCritical ? 0.3 : 1}
            onClick={() => {
              setSelectedTrophic('secundario');
              playFeedback('toggle');
            }}
          >
            <ellipse cx="445" cy="142" rx="30" ry="13" fill="#F59E0B" />
            <polygon points="415,142 394,129 394,155" fill="#D97706" />
            <circle cx="462" cy="139" r="3" fill="#0F172A" />
          </g>

          {/* Bactérias Decompositoras no fundo (multiplicam com eutrofização) */}
          <g
            className="cursor-pointer"
            onClick={() => {
              setSelectedTrophic('decompositor');
              playFeedback('toggle');
            }}
          >
            {Array.from({ length: Math.max(4, Math.round(nutrientLevel / 7)) }).map((_, i) => (
              <circle
                key={i}
                cx={80 + ((i * 47) % 580)}
                cy={238 + ((i * 7) % 12)}
                r="4"
                fill="#F472B6"
                opacity="0.85"
              />
            ))}
          </g>

          {/* Bolhas de O₂ animadas suavemente */}
          {!isCritical &&
            [130, 260, 450, 540, 625].map((bx, i) => (
              <circle
                key={bx}
                cx={bx}
                cy={125 + i * 14}
                r={3 + (i % 2)}
                fill="none"
                stroke="#94DFC8"
                strokeWidth="1.5"
                opacity="0.85"
                className="motion-safe:animate-pulse"
              />
            ))}

          {/* Fluxo visual da Cadeia Alimentar (setas de energia) */}
          <g opacity={isCritical ? 0.35 : 0.85} stroke="#94DFC8" strokeWidth="1.6" fill="none" strokeDasharray="4 4">
            <path d="M160 185 Q205 162 226 154" />
            <path d="M332 166 Q372 152 406 146" />
          </g>
        </svg>
      </div>

      {/* Pirâmide de Energia vs. Magnificação Trófica (comparação visual direta) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[12px]">
        {[
          { id: 'produtor' as const, title: '1. Produtores', energy: '100% energia', width: '100%', tox: '1x poluente', color: 'bg-[#94DFC8]/25 border-[#94DFC8]/50 text-[#94DFC8]' },
          { id: 'primario' as const, title: '2. Herbívoros', energy: '~10% energia', width: '48%', tox: '10x poluente', color: 'bg-[#9ACBF5]/22 border-[#9ACBF5]/50 text-[#9ACBF5]' },
          { id: 'secundario' as const, title: '3. Predadores', energy: '~1% energia', width: '18%', tox: '100x+ poluente', color: 'bg-[#F2CFA0]/22 border-[#F2CFA0]/50 text-[#F2CFA0]' },
        ].map((tier) => (
          <button
            key={tier.id}
            type="button"
            onClick={() => {
              setSelectedTrophic(tier.id);
              playFeedback('toggle');
            }}
            className={`text-left p-3 rounded-xl border transition-all ${
              selectedTrophic === tier.id ? `${tier.color} ring-1 ring-white/30` : 'bg-white/[0.03] border-white/10 text-white/80 hover:bg-white/[0.06]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 font-semibold">
              <span>{tier.title}</span>
              <span className="text-[10.5px] font-mono">{tier.energy}</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 mt-2 overflow-hidden">
              <div className="h-full rounded-full bg-current transition-all duration-300" style={{ width: tier.width }} />
            </div>
            <div className="text-[10.5px] font-mono text-white/65 mt-1.5">Acúmulo: {tier.tox}</div>
          </button>
        ))}
      </div>

      {/* Controle deslizante de Eutrofização */}
      <div className="flex flex-col gap-2 bg-white/[0.04] p-3.5 rounded-xl border border-white/10">
        <div className="flex items-center justify-between text-[12px]">
          <span className="font-semibold text-white">Simule o despejo de esgoto / fertilizante no lago:</span>
          <span className="font-mono text-medusa-primary font-bold">{nutrientLevel}% nutrientes</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={nutrientLevel}
          onChange={(e) => setNutrientLevel(Number(e.target.value))}
          className="w-full accent-[#71DBD2] cursor-pointer"
          aria-label="Nível de nutrientes no ecossistema"
        />
        <div className="flex justify-between text-[10.5px] font-mono text-white/55">
          <span>0% · Água limpa e oxigenada</span>
          <span>50% · Algas crescendo</span>
          <span>100% · Eutrofização severa (morte de peixes)</span>
        </div>
      </div>

      {/* Seletor interativo dos Níveis Tróficos */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(
          [
            { id: 'produtor', label: '1. Plantas / Algas' },
            { id: 'primario', label: '2. Peixe Pequeno' },
            { id: 'secundario', label: '3. Predador Topo' },
            { id: 'decompositor', label: '4. Bactérias' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setSelectedTrophic(tab.id);
              playFeedback('toggle');
            }}
            className={`px-3 py-2 rounded-xl text-[11.5px] font-semibold border transition-colors text-left ${
              selectedTrophic === tab.id
                ? 'bg-medusa-primary/20 border-medusa-primary text-white'
                : 'bg-white/[0.03] border-white/10 text-white/70 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="p-3.5 rounded-xl bg-black/30 border border-white/10 flex flex-col gap-1.5 text-[12.5px]">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="font-bold text-medusa-primary">{activeInfo.label}</span>
          <div className="flex items-center gap-2 text-[10.5px] font-mono">
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              Energia: {activeInfo.energy}
            </span>
            <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
              Metais: {activeInfo.mercury}
            </span>
          </div>
        </div>
        <p className="text-white/85 leading-relaxed">{activeInfo.desc}</p>
        <span className="text-[11px] font-mono text-white/55">Exemplos: {activeInfo.example}</span>
      </div>
    </div>
  );
}
