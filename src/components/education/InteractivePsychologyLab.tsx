'use client';

import React, { useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';

/**
 * Simulador Visual 60fps — Psicologia do Trabalho (Cruzeiro do Sul Virtual)
 * Aba 1: Pirâmide de Maslow clicável em SVG
 * Aba 2: Teoria dos 2 Fatores de Herzberg (Higiênicos vs. Motivacionais independentes)
 * Aba 3: Grid Gerencial de Liderança (Blake & Mouton 9×9)
 */
export function InteractivePsychologyLab({ initialTab = 'maslow' }: { initialTab?: 'maslow' | 'herzberg' | 'grid' }) {
  const [tab, setTab] = useState<'maslow' | 'herzberg' | 'grid'>(initialTab);

  // --- Maslow ---
  const [maslowTier, setMaslowTier] = useState<number>(3);
  const tiers = [
    { id: 5, name: '5. Autorrealização', color: '#71DBD2', work: 'Autonomia criativa, projetos desafiadores, crescimento pessoal e propósito.', y: 12, w: 120 },
    { id: 4, name: '4. Estima', color: '#38BDF8', work: 'Reconhecimento do chefe, promoção, feedback positivo e status profissional.', y: 46, w: 200 },
    { id: 3, name: '3. Sociais', color: '#A78BFA', work: 'Bom clima na equipe, amizade com colegas, pertencimento ao setor.', y: 80, w: 280 },
    { id: 2, name: '2. Segurança', color: '#FBBF24', work: 'Registro CLT, plano de saúde, estabilidade, EPIs e regras claras.', y: 114, w: 360 },
    { id: 1, name: '1. Fisiológicas', color: '#FB7185', work: 'Salário base para alimentação/moradia, pausas, água e descanso adequado.', y: 148, w: 440 },
  ];
  const activeTier = tiers.find((t) => t.id === maslowTier) ?? tiers[2];

  // --- Herzberg ---
  const [hygiene, setHygiene] = useState<number>(75); // Salário, ambiente, supervisão
  const [motivators, setMotivators] = useState<number>(25); // Reconhecimento, autonomia, crescimento

  const dissatisfactionLabel =
    hygiene < 40 ? 'Alta Insatisfação' : hygiene < 70 ? 'Insatisfação Moderada' : 'Sem Insatisfação (Neutro)';
  const motivationLabel =
    motivators < 40 ? 'Sem Motivação (só cumpre tabela)' : motivators < 75 ? 'Motivação Moderada' : 'Alta Motivação Real!';

  // --- Grid Gerencial (Blake & Mouton) ---
  const [prodFocus, setProdFocus] = useState<number>(9);
  const [peopleFocus, setPeopleFocus] = useState<number>(9);

  const getGridDiagnosis = (x: number, y: number) => {
    if (x <= 3 && y <= 3) return { code: '(1,1) Empobrecido', desc: 'Esforço mínimo tanto para a meta quanto para a equipe. O líder apenas "empurra com a barriga".' };
    if (x <= 3 && y >= 7) return { code: '(1,9) Clube Campestre', desc: 'Ambiente super amigável e confortável, mas ritmo de entrega baixo e metas frouxas.' };
    if (x >= 7 && y <= 3) return { code: '(9,1) Autoridade-Obediência', desc: 'Foco total em metas e cobrança rígida; pessoas tratadas como peças — alto estresse/turnover.' };
    if (x >= 7 && y >= 7) return { code: '(9,9) Gestão em Equipe (Ideal)', desc: 'Alta produtividade combinada com confiança, respeito e engajamento genuíno da equipe!' };
    return { code: '(5,5) Meio-Termo', desc: 'Equilíbrio razoável: entrega o suficiente sem sobrecarregar, mas raramente alcança excelência.' };
  };
  const gridDiag = getGridDiagnosis(prodFocus, peopleFocus);

  return (
    <div
      id="psychology-visual-lab"
      className="p-5 sm:p-6 rounded-2xl bg-[#0E1513] border border-medusa-primary/30 text-white shadow-calm flex flex-col gap-5 overflow-hidden"
    >
      <div className="flex items-start justify-between gap-3 flex-wrap border-b border-white/10 pb-3.5">
        <div className="space-y-0.5">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-medusa-primary block">
            Simulador Visual · Psicologia do Trabalho
          </span>
          <h3 className="text-[16px] sm:text-[17px] font-bold text-white">
            {tab === 'maslow'
              ? 'Pirâmide de Maslow Aplicada às Empresas'
              : tab === 'herzberg'
                ? 'Teoria dos 2 Fatores de Herzberg (Higiênicos vs. Motivacionais)'
                : 'Grid Gerencial de Liderança (Blake & Mouton 9×9)'}
          </h3>
        </div>

        <div className="flex items-center p-0.5 rounded-xl bg-white/[0.06] border border-white/10 flex-wrap">
          {(
            [
              { id: 'maslow', label: 'Maslow' },
              { id: 'herzberg', label: 'Herzberg' },
              { id: 'grid', label: 'Grid 9×9' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                playFeedback('toggle');
              }}
              className={`px-3 py-1 rounded-lg text-[11px] font-mono font-semibold transition-colors ${
                tab === t.id ? 'bg-medusa-primary text-[#1C2420]' : 'text-white/70 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'maslow' && (
        <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-4 items-center">
          <div className="rounded-xl bg-[#09100E] border border-white/10 p-3">
            <svg viewBox="0 0 480 190" className="w-full h-auto block" role="img" aria-label="Pirâmide de Maslow interativa">
              {tiers.map((t) => {
                const isActive = t.id === maslowTier;
                const x = (480 - t.w) / 2;
                return (
                  <g
                    key={t.id}
                    className="cursor-pointer"
                    onClick={() => {
                      setMaslowTier(t.id);
                      playFeedback('toggle');
                    }}
                  >
                    <rect
                      x={x}
                      y={t.y}
                      width={t.w}
                      height="30"
                      rx="6"
                      fill={t.color}
                      opacity={isActive ? 0.92 : 0.24}
                      stroke={t.color}
                      strokeWidth={isActive ? 2 : 1}
                    />
                    <text
                      x="240"
                      y={t.y + 19}
                      textAnchor="middle"
                      fill={isActive ? '#0D1311' : '#FFFFFF'}
                      fontSize="11.5"
                      fontWeight="bold"
                      fontFamily="sans-serif"
                    >
                      {t.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-2">
            <span className="text-[10.5px] font-mono uppercase font-bold" style={{ color: activeTier.color }}>
              Camada Selecionada · Clique na pirâmide
            </span>
            <h4 className="text-[16px] font-bold text-white">{activeTier.name}</h4>
            <p className="text-[13px] text-white/85 leading-relaxed">{activeTier.work}</p>
            <p className="text-[11px] text-white/55 pt-1 border-t border-white/10">
              Regra de Maslow: necessidades da base tendem a exigir atendimento mínimo antes que o topo domine a motivação.
            </p>
          </div>
        </div>
      )}

      {tab === 'herzberg' && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="p-4 rounded-xl bg-[#09100E] border border-amber-500/35 flex flex-col gap-2.5">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-mono uppercase font-bold text-amber-300">Fatores Higiênicos (Ambiente)</span>
                <span className="font-mono font-bold text-white">{hygiene}%</span>
              </div>
              <input type="range" min={0} max={100} value={hygiene} onChange={(e) => setHygiene(Number(e.target.value))} className="w-full accent-[#FBBF24] cursor-pointer" />
              <div className="text-[12px] text-amber-200 font-semibold">{dissatisfactionLabel}</div>
              <p className="text-[11px] text-white/60">Salário, benefícios, ar-condicionado e regras evitam insatisfação — mas sozinhos NÃO geram motivação extra!</p>
            </div>

            <div className="p-4 rounded-xl bg-[#09100E] border border-medusa-primary/35 flex flex-col gap-2.5">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-mono uppercase font-bold text-medusa-primary">Fatores Motivacionais (Conteúdo)</span>
                <span className="font-mono font-bold text-white">{motivators}%</span>
              </div>
              <input type="range" min={0} max={100} value={motivators} onChange={(e) => setMotivators(Number(e.target.value))} className="w-full accent-[#71DBD2] cursor-pointer" />
              <div className="text-[12px] text-medusa-primary font-semibold">{motivationLabel}</div>
              <p className="text-[11px] text-white/60">Reconhecimento, desafio, autonomia e plano de carreira são o que realmente move o engajamento.</p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 text-[12px] text-white/85">
            <strong>Diagnóstico ao vivo:</strong>{' '}
            {hygiene >= 70 && motivators < 40
              ? 'Salário e ambiente estão bons (sem reclamações), mas sem reconhecimento/crescimento a equipe fica apenas no modo neutro — pegadinha #1 de Herzberg!'
              : hygiene < 40 && motivators >= 70
                ? 'O trabalho é empolgante, mas salário/ambiente precários geram forte desgaste e risco de demissão.'
                : hygiene >= 70 && motivators >= 70
                  ? 'Cenário ideal: sem insatisfação higiênica + alta motivação intrínseca!'
                  : 'Ajuste os sliders acima para ver como Insatisfação e Motivação funcionam em escalas separadas.'}
          </div>
        </div>
      )}

      {tab === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-[1fr_1.1fr] gap-4 items-center">
          <div className="rounded-xl bg-[#09100E] border border-white/10 p-3">
            <svg viewBox="0 0 240 240" className="w-full max-w-[240px] mx-auto block" role="img" aria-label="Grid Gerencial 9 por 9">
              {/* Grade 9x9 */}
              {[1, 3, 5, 7, 9].map((n) => {
                const pos = 30 + ((n - 1) / 8) * 180;
                return (
                  <g key={n} opacity="0.22">
                    <line x1={pos} y1="30" x2={pos} y2="210" stroke="#FFFFFF" strokeWidth="1" />
                    <line x1="30" y1={pos} x2="210" y2={pos} stroke="#FFFFFF" strokeWidth="1" />
                  </g>
                );
              })}
              <rect x="30" y="30" width="180" height="180" fill="none" stroke="#71DBD2" strokeWidth="1.2" opacity="0.5" />
              <text x="120" y="232" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="monospace">
                Foco na Produção (1 → 9)
              </text>
              <text x="12" y="120" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="monospace" transform="rotate(-90 12 120)">
                Foco nas Pessoas (1 → 9)
              </text>

              {/* Ponto do Líder */}
              <circle
                cx={30 + ((prodFocus - 1) / 8) * 180}
                cy={210 - ((peopleFocus - 1) / 8) * 180}
                r="8"
                fill="#71DBD2"
                stroke="#09100E"
                strokeWidth="2.5"
              />
            </svg>
          </div>

          <div className="flex flex-col gap-3">
            <div className="p-3.5 rounded-xl bg-medusa-primary/10 border border-medusa-primary/35 space-y-1">
              <span className="text-[10px] font-mono uppercase font-bold text-medusa-primary">
                Estilo ({prodFocus},{peopleFocus})
              </span>
              <h4 className="text-[15px] font-bold text-white">{gridDiag.code}</h4>
              <p className="text-[12.5px] text-white/85 leading-relaxed">{gridDiag.desc}</p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11.5px]">
              <label className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
                <div className="flex justify-between"><span>Produção</span><span className="font-mono font-bold">{prodFocus}</span></div>
                <input type="range" min={1} max={9} value={prodFocus} onChange={(e) => setProdFocus(Number(e.target.value))} className="w-full accent-[#71DBD2]" />
              </label>
              <label className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
                <div className="flex justify-between"><span>Pessoas</span><span className="font-mono font-bold">{peopleFocus}</span></div>
                <input type="range" min={1} max={9} value={peopleFocus} onChange={(e) => setPeopleFocus(Number(e.target.value))} className="w-full accent-[#71DBD2]" />
              </label>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '1,1', x: 1, y: 1 },
                { label: '1,9', x: 1, y: 9 },
                { label: '5,5', x: 5, y: 5 },
                { label: '9,1', x: 9, y: 1 },
                { label: '9,9', x: 9, y: 9 },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setProdFocus(p.x);
                    setPeopleFocus(p.y);
                    playFeedback('toggle');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-medusa-primary hover:text-[#1C2420] text-[11px] font-mono border border-white/10"
                >
                  ({p.label})
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
