'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  FIN_U4_DMPL_EVENTS,
  FIN_U5_DOAR_EVENTS,
  calculateDmpl,
  calculateDoarCcl,
  calculateDva,
} from './faculdadeHojeModel';

const fmtBRL = (v: number) =>
  `${v < 0 ? '−' : ''}R$ ${Math.abs(v).toLocaleString('pt-BR')}`;

const fmtK = (v: number) =>
  `${v < 0 ? '−' : ''}${(Math.abs(v) / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`;

/* ============================================================================
 * FIN U4 (fin-mod-4): DVA (Fluxo Sankey Gerado -> Distribuído) + DMPL Viva
 * ============================================================================ */
export function FinU4DmplDvaLab() {
  const [tab, setTab] = useState<'dva' | 'dmpl'>('dva');

  // Estado DVA (Modelo FIPECAFI/CVM)
  const [receitas, setReceitas] = useState(200000);
  const [insumos, setInsumos] = useState(80000);
  const [depreciacao, setDepreciacao] = useState(10000);
  const [recFin, setRecFin] = useState(10000);
  const [pessoal, setPessoal] = useState(42000);
  const [governo, setGoverno] = useState(36000);
  const [juros, setJuros] = useState(18000);

  // Estado DMPL
  const [dmplIds, setDmplIds] = useState<string[]>([
    'aumento-capital',
    'lucro-exercicio',
    'reserva-lucros',
  ]);
  const [activeDmplId, setActiveDmplId] = useState<string>('reserva-lucros');

  const safeInsumos = Math.min(insumos, receitas - 20000);
  const vaMaxDist = Math.max(20000, receitas - safeInsumos - depreciacao + recFin);
  const safePessoal = Math.min(pessoal, Math.max(0, vaMaxDist - 10000));
  const safeGoverno = Math.min(governo, Math.max(0, vaMaxDist - safePessoal));
  const safeJuros = Math.min(juros, Math.max(0, vaMaxDist - safePessoal - safeGoverno));

  const dva = calculateDva({
    receitas,
    insumosTerceiros: safeInsumos,
    depreciacao,
    receitasFinanceiras: recFin,
    pessoal: safePessoal,
    governo: safeGoverno,
    jurosAlugueis: safeJuros,
  });

  const dmpl = calculateDmpl(dmplIds);
  const activeDmplEv =
    FIN_U4_DMPL_EVENTS.find((e) => e.id === activeDmplId) ?? FIN_U4_DMPL_EVENTS[0];

  const toggleDmpl = (id: string) => {
    setActiveDmplId(id);
    setDmplIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  // Faixas proporcionais do Sankey da DVA (Parte I -> Parte II)
  const distGroups = [
    { id: 'pessoal', label: '1. Pessoal (Salários)', value: safePessoal, pct: dva.shares.pessoalPct, color: '#278d77' },
    { id: 'governo', label: '2. Governo (Impostos)', value: safeGoverno, pct: dva.shares.governoPct, color: '#d96b78' },
    { id: 'terceiros', label: '3. Terceiros (Juros/Alug.)', value: safeJuros, pct: dva.shares.terceirosPct, color: '#d28546' },
    { id: 'socios', label: '4. Sócios (Lucros/Div.)', value: dva.capitalProprio, pct: dva.shares.sociosPct, color: '#7c6fd6' },
  ];

  // Coordenadas Y empilhadas na coluna central (VA a Distribuir) e na coluna direita (4 grupos)
  const totalBarH = 196;
  const topY = 42;
  let accMidY = topY;
  const ribbons = distGroups.map((g, idx) => {
    const h = dva.vaDistribuir > 0 ? Math.max(4, (g.value / dva.vaDistribuir) * totalBarH) : 4;
    const midY0 = accMidY;
    accMidY += h;
    const targetY = 34 + idx * 54;
    return { ...g, h, midY0, targetY };
  });

  // Escala proporcional da DMPL
  const maxPl = Math.max(dmpl.initialTotal, dmpl.finalTotal, 220000);
  const toPlH = (v: number) => (v <= 0 ? 0 : Math.max(4, (v / maxPl) * 150));

  return (
    <section
      aria-label="Laboratório interativo de DMPL e DVA (Unidade IV)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      {/* Cabeçalho com alternador DVA / DMPL */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade IV · Riqueza Gerada &amp; Mutações do Patrimônio Líquido
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            {tab === 'dva'
              ? 'DVA: Como a Riqueza Gerada (Parte I) é Distribuída à Sociedade (Parte II)'
              : 'DMPL: Histórico Vivo das Colunas do Patrimônio Líquido'}
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Alternar entre DVA e DMPL">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'dva'}
            onClick={() => setTab('dva')}
            className={
              'rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors ' +
              (tab === 'dva'
                ? 'bg-[#143f37] text-white'
                : 'border border-border bg-surface-secondary/50 text-text-secondary hover:text-text-primary')
            }
          >
            1. DVA (Fluxo de Riqueza)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'dmpl'}
            onClick={() => setTab('dmpl')}
            className={
              'rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors ' +
              (tab === 'dmpl'
                ? 'bg-[#143f37] text-white'
                : 'border border-border bg-surface-secondary/50 text-text-secondary hover:text-text-primary')
            }
          >
            2. DMPL (Mutações do PL)
          </button>
        </div>
      </header>

      {tab === 'dva' ? (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
          {/* Palco Visual Esquerdo: Diagrama de Fluxo Sankey da DVA */}
          <div className="min-w-0 p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-text-secondary">
                Parte I (Geração) → Parte II (Distribuição entre os 4 grupos da sociedade)
              </span>
              <span
                data-testid="fin-u4-dva-badge"
                className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
              >
                {dva.reconciled
                  ? `Parte I = Parte II (${fmtBRL(dva.vaDistribuir)}) ✓`
                  : 'Ajustando'}
              </span>
            </div>

            <svg
              viewBox="0 0 720 264"
              className="w-full"
              role="img"
              aria-label="Diagrama de fluxo da DVA conectando Receitas menos Insumos ao Valor Adicionado distribuído entre Pessoal, Governo, Terceiros e Sócios"
            >
              {/* Coluna Esquerda: Receitas -> Insumos -> VA */}
              <rect x="16" y="34" width="154" height="62" rx="14" fill="#2a6f97" />
              <text x="93" y="58" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#d8effa">
                RECEITAS BRUTAS
              </text>
              <text x="93" y="80" textAnchor="middle" fontSize="16" fontWeight="800" fill="#ffffff">
                {fmtK(receitas)}
              </text>

              <rect x="16" y="114" width="154" height="50" rx="12" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeOpacity="0.2" />
              <text x="93" y="135" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="currentColor" opacity="0.75">
                − Insumos &amp; Deprec.
              </text>
              <text x="93" y="154" textAnchor="middle" fontSize="13.5" fontWeight="700" fill="#c96a5b">
                −{fmtK(safeInsumos + depreciacao)}
              </text>

              <rect x="16" y="180" width="154" height="50" rx="12" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeOpacity="0.2" />
              <text x="93" y="201" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="currentColor" opacity="0.75">
                + Rec. Financeiras
              </text>
              <text x="93" y="220" textAnchor="middle" fontSize="13.5" fontWeight="700" fill="#278d77">
                +{fmtK(recFin)}
              </text>

              {/* Fluxo horizontal Parte I -> Bloco Central (VA a Distribuir) */}
              <path
                d="M 170 65 C 215 65, 215 110, 260 110"
                fill="none"
                stroke="#2a6f97"
                strokeOpacity="0.45"
                strokeWidth="12"
              />
              <path
                d="M 170 205 C 215 205, 215 170, 260 170"
                fill="none"
                stroke="#278d77"
                strokeOpacity="0.4"
                strokeWidth="6"
              />

              {/* Coluna Central: VA a Distribuir (100%) */}
              <rect x="260" y={topY} width="128" height={totalBarH} rx="16" fill="#143f37" />
              <text x="324" y="114" textAnchor="middle" fontSize="11" fontWeight="700" fill="#94dfc8">
                VA A DISTRIBUIR
              </text>
              <text x="324" y="142" textAnchor="middle" fontSize="20" fontWeight="800" fill="#ffffff">
                {fmtK(dva.vaDistribuir)}
              </text>
              <text x="324" y="164" textAnchor="middle" fontSize="11" fill="#cfece3">
                100% da riqueza
              </text>

              {/* Faixas Sankey proporcionais saindo do bloco central para os 4 grupos */}
              {ribbons.map((rb) => {
                const startY = rb.midY0 + rb.h / 2;
                const endY = rb.targetY + 21;
                const strokeW = Math.max(4, Math.min(34, rb.h * 0.72));
                return (
                  <g key={rb.id}>
                    <motion.path
                      d={`M 388 ${startY} C 438 ${startY}, 442 ${endY}, 490 ${endY}`}
                      fill="none"
                      stroke={rb.color}
                      strokeOpacity="0.48"
                      initial={false}
                      animate={{ strokeWidth: strokeW }}
                      transition={{ type: 'spring', stiffness: 170, damping: 22 }}
                    />
                    <rect
                      x="490"
                      y={rb.targetY}
                      width="214"
                      height="42"
                      rx="12"
                      fill={rb.color}
                      fillOpacity="0.16"
                      stroke={rb.color}
                      strokeWidth="1.5"
                    />
                    <text x="504" y={rb.targetY + 17} fontSize="11.5" fontWeight="700" fill="currentColor">
                      {rb.label}
                    </text>
                    <text x="504" y={rb.targetY + 34} fontSize="12" fontWeight="800" fill={rb.color}>
                      {fmtBRL(rb.value)} ({rb.pct}%)
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Resumo didático FIPECAFI/CVM */}
            <div className="grid gap-3 sm:grid-cols-3 border-t border-border/50 pt-4 text-xs">
              <div>
                <span className="text-text-muted block">Valor Adicionado Bruto</span>
                <strong className="text-base font-mono text-text-primary">{fmtBRL(dva.vaBruto)}</strong>
                <span className="block text-text-secondary">Receitas − Insumos de terceiros</span>
              </div>
              <div>
                <span className="text-text-muted block">Valor Adicionado Líquido</span>
                <strong className="text-base font-mono text-text-primary">{fmtBRL(dva.vaLiquido)}</strong>
                <span className="block text-text-secondary">Após descontar depreciação</span>
              </div>
              <div>
                <span className="text-text-muted block">Total a Distribuir</span>
                <strong data-testid="fin-u4-va-total" className="text-base font-mono text-[#278d77] dark:text-[#94dfc8]">
                  {fmtBRL(dva.vaDistribuir)}
                </strong>
                <span className="block text-text-secondary">100% dividido nos 4 grupos</span>
              </div>
            </div>
          </div>

          {/* Coluna Direita: Controles Compactos sem rolagem */}
          <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3 text-xs">
              <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
                Ajuste a geração e a divisão da riqueza
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between font-medium">
                  <span>Receitas Brutas</span>
                  <span className="font-mono font-bold">{fmtBRL(receitas)}</span>
                </div>
                <input
                  type="range"
                  min={120000}
                  max={320000}
                  step={10000}
                  value={receitas}
                  onChange={(e) => setReceitas(Number(e.target.value))}
                  className="w-full accent-[#2a6f97]"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between font-medium">
                  <span>Insumos de Terceiros (−)</span>
                  <span className="font-mono font-bold">{fmtBRL(safeInsumos)}</span>
                </div>
                <input
                  type="range"
                  min={30000}
                  max={180000}
                  step={5000}
                  value={safeInsumos}
                  onChange={(e) => setInsumos(Number(e.target.value))}
                  className="w-full accent-[#c96a5b]"
                />
              </label>

              <div className="border-t border-border/50 pt-3 space-y-3">
                <label className="block space-y-1">
                  <div className="flex justify-between font-medium">
                    <span>1. Pessoal (Salários &amp; Encargos)</span>
                    <span className="font-mono font-bold">{fmtBRL(safePessoal)}</span>
                  </div>
                  <input
                    type="range"
                    min={10000}
                    max={Math.max(10000, vaMaxDist - 10000)}
                    step={2000}
                    value={safePessoal}
                    onChange={(e) => setPessoal(Number(e.target.value))}
                    className="w-full accent-[#278d77]"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between font-medium">
                    <span>2. Governo (Impostos)</span>
                    <span className="font-mono font-bold">{fmtBRL(safeGoverno)}</span>
                  </div>
                  <input
                    type="range"
                    min={5000}
                    max={Math.max(5000, vaMaxDist - safePessoal)}
                    step={2000}
                    value={safeGoverno}
                    onChange={(e) => setGoverno(Number(e.target.value))}
                    className="w-full accent-[#d96b78]"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between font-medium">
                    <span>3. Terceiros (Juros &amp; Aluguéis)</span>
                    <span className="font-mono font-bold">{fmtBRL(safeJuros)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, vaMaxDist - safePessoal - safeGoverno)}
                    step={2000}
                    value={safeJuros}
                    onChange={(e) => setJuros(Number(e.target.value))}
                    className="w-full accent-[#d28546]"
                  />
                </label>

                <div className="flex items-center justify-between rounded-xl bg-[#7c6fd6]/15 px-3 py-2 font-mono">
                  <span className="font-semibold text-text-primary">4. Sobra p/ Sócios</span>
                  <strong data-testid="fin-u4-socios" className="text-sm text-[#7c6fd6] dark:text-[#c6b7f5]">
                    {fmtBRL(dva.capitalProprio)} ({dva.shares.sociosPct}%)
                  </strong>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setReceitas(200000);
                setInsumos(80000);
                setDepreciacao(10000);
                setRecFin(10000);
                setPessoal(42000);
                setGoverno(36000);
                setJuros(18000);
              }}
              className="rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-semibold hover:bg-surface-secondary transition-colors"
            >
              Restaurar cenário base (R$ 200k)
            </button>
          </aside>
        </div>
      ) : (
        /* TAB 2: DMPL — Mutações do Patrimônio Líquido */
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
          <div className="min-w-0 p-4 sm:p-6 space-y-5">
            <svg
              viewBox="0 0 600 220"
              className="w-full max-h-[235px]"
              role="img"
              aria-label="Comparativo proporcional do Patrimônio Líquido inicial e final na DMPL"
            >
              <line x1="36" y1="184" x2="564" y2="184" stroke="currentColor" strokeOpacity="0.24" strokeDasharray="3 3" />

              {/* Barra Saldo Inicial */}
              {[
                { label: 'Saldo Inicial', x: 110, data: dmpl.initial, total: dmpl.initialTotal },
                { label: 'Saldo Final (DMPL)', x: 370, data: dmpl.final, total: dmpl.finalTotal },
              ].map((col) => {
                const hCap = toPlH(col.data.capital);
                const hRes = toPlH(col.data.reservas);
                const hLuc = toPlH(Math.max(0, col.data.lucrosAcum));
                const yCap = 184 - hCap;
                const yRes = yCap - hRes - 2;
                const yLuc = yRes - hLuc - 2;
                return (
                  <g key={col.label}>
                    <motion.rect x={col.x} width="120" rx="6" fill="#1f6f5f" initial={false} animate={{ y: yCap, height: hCap }} transition={{ type: 'spring', stiffness: 180, damping: 22 }} />
                    <text x={col.x + 60} y={yCap + hCap / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">
                      Capital {fmtK(col.data.capital)}
                    </text>

                    <motion.rect x={col.x} width="120" rx="6" fill="#2a6f97" initial={false} animate={{ y: yRes, height: hRes }} transition={{ type: 'spring', stiffness: 180, damping: 22 }} />
                    {hRes >= 18 && (
                      <text x={col.x + 60} y={yRes + hRes / 2 + 4} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#ffffff">
                        Reservas {fmtK(col.data.reservas)}
                      </text>
                    )}

                    {hLuc > 0 && (
                      <>
                        <motion.rect x={col.x} width="120" rx="6" fill="#7c6fd6" initial={false} animate={{ y: yLuc, height: hLuc }} transition={{ type: 'spring', stiffness: 180, damping: 22 }} />
                        {hLuc >= 18 && (
                          <text x={col.x + 60} y={yLuc + hLuc / 2 + 4} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#ffffff">
                            Lucros {fmtK(col.data.lucrosAcum)}
                          </text>
                        )}
                      </>
                    )}

                    <text x={col.x + 60} y={Math.max(16, yLuc - 8)} textAnchor="middle" fontSize="13" fontWeight="800" fill="currentColor">
                      {fmtBRL(col.total)}
                    </text>
                    <text x={col.x + 60} y="205" textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor" opacity="0.85">
                      {col.label}
                    </text>
                  </g>
                );
              })}

              {/* Seta de variação líquida */}
              <line x1="248" y1="108" x2="348" y2="108" stroke="#278d77" strokeWidth="3" strokeDasharray="5 4" />
              <text x="298" y="96" textAnchor="middle" fontSize="12" fontWeight="800" fill="#278d77">
                {dmpl.netVariation >= 0 ? `+${fmtK(dmpl.netVariation)}` : fmtK(dmpl.netVariation)}
              </text>
            </svg>

            {/* Tabela limpa das colunas da DMPL */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-border/60 text-text-muted">
                    <th className="py-2 pr-3">Conta do PL</th>
                    <th className="py-2 px-2 text-right">Inicial</th>
                    <th className="py-2 pl-2 text-right">Final</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40 text-text-primary">
                  <tr>
                    <td className="py-2 pr-3">Capital Social</td>
                    <td className="py-2 px-2 text-right">{fmtBRL(dmpl.initial.capital)}</td>
                    <td className="py-2 pl-2 text-right font-bold">{fmtBRL(dmpl.final.capital)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-3">Reservas de Lucros</td>
                    <td className="py-2 px-2 text-right">{fmtBRL(dmpl.initial.reservas)}</td>
                    <td className="py-2 pl-2 text-right font-bold">{fmtBRL(dmpl.final.reservas)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-3">Lucros Acumulados</td>
                    <td className="py-2 px-2 text-right">{fmtBRL(dmpl.initial.lucrosAcum)}</td>
                    <td className="py-2 pl-2 text-right font-bold">{fmtBRL(dmpl.final.lucrosAcum)}</td>
                  </tr>
                  <tr className="font-bold">
                    <td className="py-2 pr-3">Total do PL</td>
                    <td className="py-2 px-2 text-right">{fmtBRL(dmpl.initialTotal)}</td>
                    <td data-testid="fin-u4-dmpl-final" className="py-2 pl-2 text-right text-[#278d77] dark:text-[#94dfc8]">
                      {fmtBRL(dmpl.finalTotal)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
              Ligue/desligue mutações do exercício
            </div>
            <div className="space-y-2">
              {FIN_U4_DMPL_EVENTS.map((ev) => {
                const active = dmplIds.includes(ev.id);
                return (
                  <button
                    key={ev.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleDmpl(ev.id)}
                    className={
                      'flex w-full items-center justify-between gap-2 rounded-2xl border p-3 text-left text-xs transition-colors ' +
                      (active
                        ? 'border-[#143f37] bg-surface-secondary/80 dark:border-[#94dfc8]/60'
                        : 'border-border/60 bg-surface hover:bg-surface-secondary/40')
                    }
                  >
                    <span className="font-semibold text-text-primary">{ev.label}</span>
                    <span
                      className={
                        'shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ' +
                        (active ? 'bg-[#143f37] text-white' : 'bg-surface-secondary text-text-muted')
                      }
                    >
                      {active ? 'Ativo' : 'Fora'}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="border-l-2 border-[#278d77] pl-3 text-xs leading-relaxed text-text-secondary">
              <strong className="text-text-primary">Por que mudou assim:</strong> {activeDmplEv.explanation}
            </p>
          </aside>
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * FIN U5 (fin-mod-5): DOAR (Origens − Aplicações = ΔCCL) + Termômetro de Folga
 * ============================================================================ */
export function FinU5DoarCclLab() {
  const [initialAc, setInitialAc] = useState(90000);
  const [initialPc, setInitialPc] = useState(100000);
  const [selectedIds, setSelectedIds] = useState<string[]>(['lucro-op', 'compra-imob']);
  const [activeId, setActiveId] = useState<string>('compra-imob');

  const res = calculateDoarCcl(initialAc, initialPc, selectedIds);
  const activeEv = FIN_U5_DOAR_EVENTS.find((e) => e.id === activeId) ?? FIN_U5_DOAR_EVENTS[0];

  const toggle = (id: string) => {
    setActiveId(id);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  // Ponte DOAR: CCL Inicial -> +Origens -> -Aplicações -> = CCL Final
  const p1 = res.initialCcl;
  const p2 = p1 + res.origens;
  const p3 = res.finalCcl;
  const maxVal = Math.max(40000, p1, p2, p3, Math.abs(p1), Math.abs(p3));
  const minVal = Math.min(-30000, p1, p2, p3);
  const span = Math.max(maxVal - minVal, 1);
  const toY = (v: number) => 28 + ((maxVal - v) / span) * 145;
  const zeroY = toY(0);

  const steps = [
    { label: 'CCL Inicial', start: 0, end: p1, color: p1 >= 0 ? '#2a6f97' : '#d96b78', total: true, delta: p1 },
    { label: '+Origens', start: p1, end: p2, color: '#278d77', total: false, delta: res.origens },
    { label: '−Aplicações', start: p2, end: p3, color: '#d28546', total: false, delta: -res.aplicacoes },
    { label: '= CCL Final', start: 0, end: p3, color: p3 >= 0 ? '#143f37' : '#be123c', total: true, delta: p3 },
  ];

  const healthy = res.finalCcl >= 0;

  return (
    <section
      aria-label="Laboratório interativo de DOAR e Capital Circulante Líquido (Unidade V)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade V · DOAR &amp; Capital Circulante Líquido (CCL = AC − PC)
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            Fôlego de Curto Prazo: Origens trazem folga, Aplicações consomem folga
          </h3>
        </div>
        <span
          data-testid="fin-u5-status-badge"
          className={
            'rounded-full px-3.5 py-1.5 text-xs font-semibold ' +
            (healthy
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/15 text-rose-700 dark:text-rose-300')
          }
        >
          {healthy
            ? `Folga de curto prazo (Liq. ${res.liquidezCorrente.toFixed(2)}) ✓`
            : `Sufoco de curto prazo (Liq. ${res.liquidezCorrente.toFixed(2)})`}
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
        {/* Palco Esquerdo: Ponte da DOAR + Indicadores AC vs PC */}
        <div className="min-w-0 p-4 sm:p-6 space-y-5">
          <svg
            viewBox="0 0 540 212"
            className="w-full"
            role="img"
            aria-label="Gráfico ponte da DOAR conectando CCL Inicial, Origens, Aplicações e CCL Final"
          >
            <line x1="20" y1={zeroY} x2="520" y2={zeroY} stroke="currentColor" strokeOpacity="0.3" strokeDasharray="4 3" />
            <text x="16" y={zeroY - 5} fontSize="10" fill="currentColor" opacity="0.6">R$ 0</text>

            {steps.map((s, idx) => {
              const x = 44 + idx * 124;
              const y1 = toY(Math.max(s.start, s.end));
              const y2 = toY(Math.min(s.start, s.end));
              const h = Math.max(5, y2 - y1);
              const endY = toY(s.end);
              const nextX = x + 124;
              const isZero = !s.total && s.delta === 0;
              return (
                <g key={s.label}>
                  {idx < steps.length - 1 && (
                    <line
                      x1={x + 76}
                      y1={endY}
                      x2={nextX}
                      y2={endY}
                      stroke="currentColor"
                      strokeOpacity="0.34"
                      strokeWidth="1.4"
                      strokeDasharray="3 3"
                    />
                  )}
                  {isZero ? (
                    <g>
                      <line x1={x + 12} y1={endY} x2={x + 64} y2={endY} stroke="currentColor" strokeOpacity="0.5" strokeWidth="2.2" />
                      <circle cx={x + 38} cy={endY} r="4.5" fill="currentColor" fillOpacity="0.55" />
                    </g>
                  ) : (
                    <motion.rect
                      x={x}
                      width="76"
                      rx="8"
                      fill={s.color}
                      initial={false}
                      animate={{ y: y1, height: h }}
                      transition={{ type: 'spring', stiffness: 185, damping: 22 }}
                    />
                  )}
                  <text x={x + 38} y={Math.max(18, y1 - 8)} textAnchor="middle" fontSize="12.5" fontWeight="800" fill="currentColor">
                    {!s.total && s.delta > 0 ? `+${fmtK(s.delta)}` : fmtK(s.delta)}
                  </text>
                  <text x={x + 38} y="198" textAnchor="middle" fontSize="12" fontWeight="600" fill="currentColor" opacity="0.86">
                    {s.label}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* 3 Métricas diretas (AC Final, PC Final, CCL Final) */}
          <div className="grid gap-3 sm:grid-cols-3 border-t border-border/50 pt-4">
            <div className="rounded-2xl bg-surface-secondary/50 p-3.5">
              <span className="text-xs text-text-muted block">Ativo Circulante (AC)</span>
              <strong className="text-xl font-mono text-text-primary">{fmtBRL(res.finalAc)}</strong>
            </div>
            <div className="rounded-2xl bg-surface-secondary/50 p-3.5">
              <span className="text-xs text-text-muted block">Passivo Circulante (PC)</span>
              <strong className="text-xl font-mono text-text-primary">{fmtBRL(res.finalPc)}</strong>
            </div>
            <div className="rounded-2xl bg-surface-secondary/50 p-3.5">
              <span className="text-xs text-text-muted block">CCL Final (AC − PC)</span>
              <strong
                data-testid="fin-u5-ccl-final"
                className={'text-xl font-mono ' + (healthy ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300')}
              >
                {fmtBRL(res.finalCcl)}
              </strong>
            </div>
          </div>

          <p className="border-l-2 border-[#278d77] pl-3.5 text-sm leading-relaxed text-text-secondary">
            <strong className="text-text-primary">Último evento:</strong> {activeEv.explanation}
          </p>
        </div>

        {/* Coluna Direita: Controles de AC/PC iniciais + Eventos de Origem/Aplicação */}
        <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 space-y-4">
          <div className="space-y-2.5 text-xs">
            <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
              Ponto de partida (Curto Prazo)
            </div>
            <label className="block space-y-1">
              <div className="flex justify-between font-medium">
                <span>Ativo Circulante Inicial</span>
                <span className="font-mono font-bold">{fmtBRL(initialAc)}</span>
              </div>
              <input
                type="range"
                min={50000}
                max={160000}
                step={5000}
                value={initialAc}
                onChange={(e) => setInitialAc(Number(e.target.value))}
                className="w-full accent-[#278d77]"
              />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between font-medium">
                <span>Passivo Circulante Inicial</span>
                <span className="font-mono font-bold">{fmtBRL(initialPc)}</span>
              </div>
              <input
                type="range"
                min={50000}
                max={160000}
                step={5000}
                value={initialPc}
                onChange={(e) => setInitialPc(Number(e.target.value))}
                className="w-full accent-[#d96b78]"
              />
            </label>
          </div>

          <div className="border-t border-border/50 pt-3 space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
              Origens (+) e Aplicações (−) na DOAR
            </div>
            {FIN_U5_DOAR_EVENTS.map((ev) => {
              const active = selectedIds.includes(ev.id);
              const isOrigem = ev.kind === 'origem';
              return (
                <button
                  key={ev.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggle(ev.id)}
                  className={
                    'flex w-full items-center justify-between gap-2 rounded-2xl border p-3 text-left text-xs transition-colors ' +
                    (active
                      ? 'border-[#143f37] bg-surface-secondary/80 dark:border-[#94dfc8]/60'
                      : 'border-border/60 bg-surface hover:bg-surface-secondary/40')
                  }
                >
                  <span className="font-semibold text-text-primary">{ev.label}</span>
                  <span
                    className={
                      'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ' +
                      (active
                        ? isOrigem
                          ? 'bg-[#278d77] text-white'
                          : 'bg-[#d28546] text-white'
                        : 'bg-surface-secondary text-text-muted')
                    }
                  >
                    {active ? (isOrigem ? 'Origem' : 'Aplicação') : 'Fora'}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </section>
  );
}

/* ============================================================================
 * FIN U6 (fin-mod-6): Notas Explicativas ("Bula") + 3 Parágrafos + Mesa do Auditor
 * ============================================================================ */
const EXPLANATORY_NOTES = [
  {
    id: 'estoques',
    line: 'Estoques · R$ 180.000',
    noteCode: 'Nota 6',
    title: 'Critério de avaliação de estoques',
    detail:
      'Avaliados pelo Custo Médio Ponderado (sem UEPS, proibido pelo fisco no Brasil). R$ 12.000 em itens obsoletos já possuem provisão para perdas.',
  },
  {
    id: 'imobilizado',
    line: 'Imobilizado · R$ 640.000',
    noteCode: 'Nota 11',
    title: 'Taxas de depreciação e garantias',
    detail:
      'Máquinas depreciadas em 10 anos (10% a.a.) pelo método linear. Uma extrusora de R$ 200.000 está dada em garantia de financiamento bancário.',
  },
  {
    id: 'contingencias',
    line: 'Provisões Judiciais · R$ 45.000',
    noteCode: 'Nota 18',
    title: 'Processos trabalhistas e tributários',
    detail:
      'R$ 45.000 têm perda provável (provisionados no Passivo). Outros R$ 90.000 têm perda apenas possível — não entram no saldo, mas precisam ser divulgados aqui!',
  },
  {
    id: 'subsequentes',
    line: 'Eventos Subsequentes · 15/01',
    noteCode: 'Nota 24',
    title: 'Fato relevante após o fechamento (31/12)',
    detail:
      'Em 15/01 ocorreu incêndio parcial no depósito auxiliar (coberto por seguro). Não altera os números de 31/12, mas o investidor precisa saber antes de decidir.',
  },
] as const;

const AUDIT_CASES = [
  {
    id: 'a1',
    scenario:
      'As demonstrações seguem 100% as normas contábeis (CPC/IFRS) e não há distorções relevantes.',
    answer: 'sem_ressalva',
    explain: 'Parecer Sem Ressalva ("Limpo"): as demonstrações representam adequadamente a posição patrimonial e financeira.',
  },
  {
    id: 'a2',
    scenario:
      'O balanço está correto no geral, EXCETO por um estoque isolado que não pôde ser conferido (efeito relevante, porém não generalizado).',
    answer: 'com_ressalva',
    explain: 'Parecer Com Ressalva: problema relevante, mas pontual ("exceto quanto aos efeitos do assunto descrito...").',
  },
  {
    id: 'a3',
    scenario:
      'A empresa omitiu dívidas relevantes e inflou receitas em quase todas as contas — as demonstrações NÃO refletem a realidade.',
    answer: 'adverso',
    explain: 'Parecer Adverso: distorções relevantes E generalizadas tornam o conjunto das demonstrações enganoso.',
  },
  {
    id: 'a4',
    scenario:
      'A administração bloqueou o acesso do auditor aos livros fiscais, contratos e extratos bancários — impossível obter evidência suficiente.',
    answer: 'abstencao',
    explain: 'Abstenção de Opinião: limitação de escopo tão grave e generalizada que o auditor não consegue formar opinião.',
  },
] as const;

export function FinU6GovernancaAuditoriaLab() {
  const [activeNoteId, setActiveNoteId] = useState<string>(EXPLANATORY_NOTES[0].id);
  const [caseIdx, setCaseIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [hits, setHits] = useState(0);

  const note =
    EXPLANATORY_NOTES.find((n) => n.id === activeNoteId) ?? EXPLANATORY_NOTES[0];
  const curCase = AUDIT_CASES[caseIdx];

  const handlePick = (optId: string) => {
    if (picked) return;
    setPicked(optId);
    if (optId === curCase.answer) setHits((h) => h + 1);
  };

  return (
    <section
      aria-label="Laboratório interativo de Notas Explicativas, Conselho Fiscal e Parecer de Auditoria (Unidade VI)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade VI · Governança, Notas Explicativas &amp; Parecer de Auditoria
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            Raio-X das Notas Explicativas + Mesa do Auditor Independente
          </h3>
        </div>
        <span className="rounded-full bg-surface-secondary px-3 py-1 text-xs font-mono text-text-secondary">
          Conselho Fiscal: 3 a 5 membros + suplentes
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,1fr)] lg:items-stretch">
        {/* Esquerda: Raio-X das Notas Explicativas + 3 Parágrafos do Parecer */}
        <div className="min-w-0 p-4 sm:p-6 space-y-6">
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-text-primary">
              1. Clique em uma linha do Balanço para abrir a &ldquo;bula&rdquo; (Nota Explicativa)
            </h4>
            <div className="grid gap-2 sm:grid-cols-2">
              {EXPLANATORY_NOTES.map((n) => {
                const active = n.id === activeNoteId;
                return (
                  <button
                    key={n.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveNoteId(n.id)}
                    className={
                      'flex items-center justify-between gap-2 rounded-2xl border p-3 text-left text-xs transition-colors ' +
                      (active
                        ? 'border-[#143f37] bg-surface-secondary/80 dark:border-[#94dfc8]/60'
                        : 'border-border/60 bg-surface hover:bg-surface-secondary/40')
                    }
                  >
                    <span className="font-semibold text-text-primary">{n.line}</span>
                    <span className="shrink-0 rounded-full bg-[#278d77]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#143f37] dark:text-[#94dfc8]">
                      {n.noteCode}
                    </span>
                  </button>
                );
              })}
            </div>

            <motion.div
              key={note.id}
              initial={{ opacity: 0.5, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              aria-live="polite"
              className="border-l-2 border-[#278d77] pl-3.5 space-y-1"
            >
              <div className="text-xs font-mono font-bold text-[#278d77] dark:text-[#94dfc8]">
                {note.noteCode} · {note.title}
              </div>
              <p className="text-sm leading-relaxed text-text-secondary">{note.detail}</p>
            </motion.div>
          </div>

          {/* Anatomia dos 3 Parágrafos Obrigatórios do Parecer */}
          <div className="border-t border-border/50 pt-5 space-y-2.5">
            <h4 className="text-sm font-bold text-text-primary">
              2. Os 3 Parágrafos Básicos do Parecer de Auditoria (cai em prova!)
            </h4>
            <div className="grid gap-2.5 sm:grid-cols-3 text-xs">
              <div className="rounded-2xl bg-surface-secondary/50 p-3.5 space-y-1">
                <span className="font-mono font-bold text-[#2a6f97]">1º Parágrafo</span>
                <div className="font-bold text-text-primary">Identificação &amp; Papéis</div>
                <p className="text-text-secondary leading-relaxed">
                  Administração elabora o balanço; Auditor apenas opina de forma independente.
                </p>
              </div>
              <div className="rounded-2xl bg-surface-secondary/50 p-3.5 space-y-1">
                <span className="font-mono font-bold text-[#278d77]">2º Parágrafo</span>
                <div className="font-bold text-text-primary">Extensão dos Trabalhos</div>
                <p className="text-text-secondary leading-relaxed">
                  Explica as normas de auditoria e a amostragem/testes aplicados nos saldos.
                </p>
              </div>
              <div className="rounded-2xl bg-surface-secondary/50 p-3.5 space-y-1">
                <span className="font-mono font-bold text-[#7c6fd6]">3º Parágrafo</span>
                <div className="font-bold text-text-primary">Opinião Formal</div>
                <p className="text-text-secondary leading-relaxed">
                  Sem Ressalva, Com Ressalva, Adverso ou Abstenção de Opinião.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Direita: Mesa do Auditor Interativa (4 casos reais) */}
        <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-text-muted">
              <span>MESA DO AUDITOR · CASO {caseIdx + 1}/{AUDIT_CASES.length}</span>
              <span data-testid="fin-u6-hits" className="font-bold text-text-primary">
                Acertos: {hits}
              </span>
            </div>

            <blockquote className="rounded-2xl bg-surface p-4 text-sm leading-relaxed text-text-primary border border-border/60">
              &ldquo;{curCase.scenario}&rdquo;
            </blockquote>

            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'sem_ressalva', label: 'Sem Ressalva (Limpo)' },
                { id: 'com_ressalva', label: 'Com Ressalva' },
                { id: 'adverso', label: 'Parecer Adverso' },
                { id: 'abstencao', label: 'Abstenção de Opinião' },
              ].map((opt) => {
                const isRight = picked && opt.id === curCase.answer;
                const isWrong = picked === opt.id && opt.id !== curCase.answer;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handlePick(opt.id)}
                    className={
                      'rounded-xl border p-3 text-left text-xs font-semibold transition-colors ' +
                      (isRight
                        ? 'border-emerald-600 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : isWrong
                          ? 'border-rose-600 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                          : 'border-border bg-surface text-text-primary hover:bg-surface-secondary')
                    }
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {picked && (
              <div aria-live="polite" className="space-y-2.5 border-t border-border/50 pt-3">
                <p className="text-xs leading-relaxed text-text-secondary">
                  <strong className="text-text-primary">
                    {picked === curCase.answer ? '✓ Correto: ' : '✗ Atenção: '}
                  </strong>
                  {curCase.explain}
                </p>
                <div className="flex gap-2">
                  {caseIdx < AUDIT_CASES.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setCaseIdx((i) => i + 1);
                        setPicked(null);
                      }}
                      className="rounded-full bg-[#143f37] px-4 py-1.5 text-xs font-semibold text-white"
                    >
                      Próximo caso →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setCaseIdx(0);
                        setPicked(null);
                        setHits(0);
                      }}
                      className="rounded-full border border-border bg-surface px-4 py-1.5 text-xs font-semibold"
                    >
                      Refazer 4 casos
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
