'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  calculateCleanerProduction,
  calculateLineBalance,
  calculateMrpExplosion,
  calculatePerformanceFromFourVs,
  calculatePertCpm,
  LAYOUT_SPECS,
  OPERATION_PRESETS,
  type FourVsInput,
  type LayoutKind,
  type OperationPresetId,
} from './producaoModel';

const fmtBRL = (v: number) =>
  `R$ ${Math.abs(v).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`;

/* ============================================================================
 * PROD U2 (fac-mod-2): Radar Polar 5 Objetivos de Desempenho + 4 Vs Editáveis
 * ============================================================================ */
export function ProdU2QuatroVsLab() {
  const [preset, setPreset] = useState<OperationPresetId>('fabrica');
  const [vs, setVs] = useState<FourVsInput>(OPERATION_PRESETS.fabrica.vs);

  const scores = calculatePerformanceFromFourVs(vs);
  const axes: Array<{ label: string; value: number }> = [
    { label: 'Qualidade', value: scores.qualidade },
    { label: 'Velocidade', value: scores.velocidade },
    { label: 'Confiabilidade', value: scores.confiabilidade },
    { label: 'Flexibilidade', value: scores.flexibilidade },
    { label: 'Custo', value: scores.custo },
  ];

  const cx = 170;
  const cy = 148;
  const maxR = 104;
  const pt = (idx: number, pct: number) => {
    const rad = (-90 + idx * 72) * (Math.PI / 180);
    const r = (pct / 100) * maxR;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };
  const poly = axes.map((a, i) => {
    const p = pt(i, a.value);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(' ');

  const selectPreset = (id: OperationPresetId) => {
    setPreset(id);
    setVs(OPERATION_PRESETS[id].vs);
  };

  return (
    <section
      aria-label="Laboratório interativo dos 4 Vs e 5 Objetivos de Desempenho de Slack (Unidade II)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade II · Os 4 Vs &amp; 5 Objetivos de Desempenho (Nigel Slack)
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            Como Volume, Variedade, Variação e Visibilidade deformam a estratégia da fábrica
          </h3>
        </div>
        <span data-testid="prod-u2-top-score" className="rounded-full bg-[#278d77]/15 px-3.5 py-1.5 text-xs font-semibold text-[#1d6f5d] dark:text-[#94dfc8]">
          Custo: {scores.custo} · Flexibilidade: {scores.flexibilidade}
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
        <div className="min-w-0 p-4 sm:p-6 space-y-5">
          {/* Seletor de Operações Reais */}
          <div className="flex flex-wrap gap-2">
            {(Object.keys(OPERATION_PRESETS) as OperationPresetId[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={preset === id}
                onClick={() => selectPreset(id)}
                className={
                  'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ' +
                  (preset === id
                    ? 'bg-[#143f37] text-white'
                    : 'border border-border bg-surface-secondary/50 text-text-secondary hover:text-text-primary')
                }
              >
                {OPERATION_PRESETS[id].name}
              </button>
            ))}
          </div>

          <div className="grid gap-5 md:grid-cols-[320px_1fr] items-center">
            <svg viewBox="0 0 340 296" className="w-full max-w-[330px] mx-auto" role="img" aria-label="Radar polar dos 5 Objetivos de Desempenho">
              {[25, 50, 75, 100].map((ring) => (
                <polygon
                  key={ring}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.14"
                  points={[0, 1, 2, 3, 4].map((i) => {
                    const p = pt(i, ring);
                    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                  }).join(' ')}
                />
              ))}
              {axes.map((a, i) => {
                const p = pt(i, 100);
                const lp = pt(i, 122);
                return (
                  <g key={a.label}>
                    <line x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="currentColor" strokeOpacity="0.14" />
                    <text x={lp.x} y={lp.y + 3} textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor">
                      {a.label}
                    </text>
                  </g>
                );
              })}
              <motion.polygon
                initial={false}
                animate={{ points: poly }}
                transition={{ type: 'spring', stiffness: 180, damping: 22 }}
                fill="#278d77"
                fillOpacity="0.24"
                stroke="#278d77"
                strokeWidth="2.8"
              />
              {axes.map((a, i) => {
                const p = pt(i, a.value);
                return <circle key={`dot-${a.label}`} cx={p.x} cy={p.y} r="4.5" fill="#278d77" stroke="#ffffff" strokeWidth="1.5" />;
              })}
            </svg>

            <div className="space-y-2.5 text-xs">
              {axes.map((a) => (
                <div key={a.label} className="rounded-2xl bg-surface-secondary/45 px-3.5 py-2.5 space-y-1.5">
                  <div className="flex justify-between font-medium">
                    <span className="text-text-primary">{a.label}</span>
                    <strong className="font-mono text-[#278d77] dark:text-[#94dfc8]">{a.value}/100</strong>
                  </div>
                  <div className="h-2 rounded-full bg-border/50 overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-[#278d77]"
                      initial={false}
                      animate={{ width: `${a.value}%` }}
                      transition={{ type: 'spring', stiffness: 200, damping: 24 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 flex flex-col justify-between gap-4 text-xs">
          <div className="space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
              Ajuste os 4 Vs da operação
            </div>
            {(
              [
                { k: 'volume', label: '1. Volume (escala)', accent: 'accent-[#278d77]' },
                { k: 'variedade', label: '2. Variedade (mix de itens)', accent: 'accent-[#7c6fd6]' },
                { k: 'variacao', label: '3. Variação da demanda', accent: 'accent-[#d28546]' },
                { k: 'visibilidade', label: '4. Visibilidade (contato c/ cliente)', accent: 'accent-[#2a6f97]' },
              ] as const
            ).map((item) => (
              <label key={item.k} className="block space-y-1">
                <div className="flex justify-between font-medium">
                  <span>{item.label}</span>
                  <span className="font-mono font-bold">{vs[item.k]}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  step={5}
                  value={vs[item.k]}
                  onChange={(e) => setVs((prev) => ({ ...prev, [item.k]: Number(e.target.value) }))}
                  className={`w-full ${item.accent}`}
                />
              </label>
            ))}

            <p className="border-l-2 border-[#278d77] pl-3 leading-relaxed text-text-secondary">
              {OPERATION_PRESETS[preset].note}
            </p>
          </div>

          <button
            type="button"
            onClick={() => selectPreset('fabrica')}
            className="rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-semibold"
          >
            Restaurar Fábrica Toppan
          </button>
        </aside>
      </div>
    </section>
  );
}

/* ============================================================================
 * PROD U3 (fac-mod-3): Planta Baixa Interativa dos 4 Tipos de Layout
 * ============================================================================ */
export function ProdU3LayoutLab() {
  const [layout, setLayout] = useState<LayoutKind>('funcional');
  const cur = LAYOUT_SPECS[layout];

  return (
    <section
      aria-label="Laboratório interativo dos 4 Tipos de Arranjo Físico e Layout (Unidade III)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade III · Arranjo Físico (Layout) &amp; Fluxo de Materiais
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            Compare o trajeto real das peças nos 4 tipos de chão de fábrica
          </h3>
        </div>
        <span data-testid="prod-u3-distance" className="rounded-full bg-[#2a6f97]/15 px-3.5 py-1.5 text-xs font-semibold text-[#21597a] dark:text-[#9acbf5]">
          Trajeto médio: {cur.distanceMeters} metros · Flexibilidade: {cur.flexibilityPct}%
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
        <div className="min-w-0 p-4 sm:p-6 space-y-4">
          <div className="rounded-2xl bg-surface-secondary/45 border border-border/50 p-3 sm:p-4">
            <svg viewBox="0 0 680 210" className="w-full" role="img" aria-label={`Planta baixa do arranjo físico ${cur.title}`}>
              <rect x="14" y="14" width="652" height="182" rx="16" fill="currentColor" fillOpacity="0.03" stroke="currentColor" strokeOpacity="0.14" strokeDasharray="5 5" />

              {layout === 'posicional' && (
                <g>
                  <rect x="230" y="64" width="220" height="82" rx="16" fill="#d28546" fillOpacity="0.18" stroke="#d28546" strokeWidth="2.2" />
                  <text x="340" y="100" textAnchor="middle" fontSize="14" fontWeight="800" fill="currentColor">PRODUTO FIXO (Navio / Obra)</text>
                  <text x="340" y="122" textAnchor="middle" fontSize="11" fontWeight="700" fill="#d28546">Equipes e máquinas vão até ele</text>
                  {[
                    { x: 100, y: 58, tx: 226, ty: 90, lbl: 'Solda' },
                    { x: 100, y: 152, tx: 226, ty: 124, lbl: 'Pintura' },
                    { x: 580, y: 58, tx: 454, ty: 90, lbl: 'Elétrica' },
                    { x: 580, y: 152, tx: 454, ty: 124, lbl: 'Inspeção' },
                  ].map((r) => (
                    <g key={r.lbl}>
                      <line x1={r.x} y1={r.y} x2={r.tx} y2={r.ty} stroke="#d28546" strokeWidth="2.2" strokeDasharray="5 4" />
                      <circle cx={r.x} cy={r.y} r="25" fill="#d28546" fillOpacity="0.15" stroke="#d28546" strokeWidth="1.6" />
                      <text x={r.x} y={r.y + 4} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="currentColor">{r.lbl}</text>
                    </g>
                  ))}
                </g>
              )}

              {layout === 'funcional' && (
                <g>
                  {[
                    { x: 52, y: 30, lbl: 'Setor Corte' },
                    { x: 478, y: 30, lbl: 'Setor Dobra' },
                    { x: 52, y: 132, lbl: 'Setor Pintura' },
                    { x: 478, y: 132, lbl: 'Setor Inspeção' },
                  ].map((b) => (
                    <g key={b.lbl}>
                      <rect x={b.x} y={b.y} width="150" height="48" rx="12" fill="#7c6fd6" fillOpacity="0.16" stroke="#7c6fd6" strokeWidth="1.8" />
                      <text x={b.x + 75} y={b.y + 29} textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor">{b.lbl}</text>
                    </g>
                  ))}
                  <motion.path
                    d="M202 54 L478 54 L202 156 L478 156"
                    fill="none"
                    stroke="#d96b78"
                    strokeWidth="3.2"
                    strokeDasharray="8 5"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.75 }}
                  />
                  <text x="340" y="191" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#d96b78">
                    Zigue-zague longo entre setores (120 metros!)
                  </text>
                </g>
              )}

              {layout === 'celular' && (
                <g>
                  <motion.path
                    d="M148 56 L148 148 Q148 168 180 168 L500 168 Q532 168 532 148 L532 56"
                    fill="none"
                    stroke="#278d77"
                    strokeWidth="4.5"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.65 }}
                  />
                  {[
                    { x: 148, y: 62, lbl: '1. Corte' },
                    { x: 256, y: 158, lbl: '2. Dobra' },
                    { x: 424, y: 158, lbl: '3. Pintura' },
                    { x: 532, y: 62, lbl: '4. Saída' },
                  ].map((s) => (
                    <g key={s.lbl}>
                      <rect x={s.x - 52} y={s.y - 20} width="104" height="40" rx="12" fill="#278d77" fillOpacity="0.18" stroke="#278d77" strokeWidth="1.8" />
                      <text x={s.x} y={s.y + 4} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="currentColor">{s.lbl}</text>
                    </g>
                  ))}
                  <text x="340" y="98" textAnchor="middle" fontSize="12" fontWeight="800" fill="#278d77">
                    CÉLULA EM U · 1 operador multifuncional (32m)
                  </text>
                </g>
              )}

              {layout === 'produto' && (
                <g>
                  <motion.line
                    x1="64"
                    y1="102"
                    x2="616"
                    y2="102"
                    stroke="#2a6f97"
                    strokeWidth="5"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.55 }}
                  />
                  {[120, 266, 412, 558].map((x, i) => (
                    <g key={x}>
                      <rect x={x - 52} y="78" width="104" height="48" rx="12" fill="#2a6f97" fillOpacity="0.18" stroke="#2a6f97" strokeWidth="2" />
                      <text x={x} y="106" textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor">Estação {i + 1}</text>
                    </g>
                  ))}
                  <text x="340" y="160" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#2a6f97">
                    Fluxo 100% linear (22m) · Velocidade máxima · Baixa flexibilidade
                  </text>
                </g>
              )}
            </svg>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            <div className="rounded-2xl bg-surface-secondary/45 p-3">
              <span className="text-text-muted block">Trajeto médio da peça</span>
              <strong className="text-lg font-mono text-text-primary">{cur.distanceMeters} metros</strong>
            </div>
            <div className="rounded-2xl bg-surface-secondary/45 p-3">
              <span className="text-text-muted block">Custo unitário</span>
              <strong className="text-lg font-mono text-[#278d77] dark:text-[#94dfc8]">{cur.unitCostLabel}</strong>
            </div>
            <div className="rounded-2xl bg-surface-secondary/45 p-3">
              <span className="text-text-muted block">Exemplo real</span>
              <strong className="text-xs font-semibold text-text-primary">{cur.example}</strong>
            </div>
          </div>
        </div>

        <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 flex flex-col justify-between gap-4 text-xs">
          <div className="space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
              Escolha o Arranjo Físico
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['posicional', 'funcional', 'celular', 'produto'] as LayoutKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={layout === k}
                  onClick={() => setLayout(k)}
                  className={
                    'rounded-xl border px-3 py-2.5 text-left font-semibold transition-colors ' +
                    (layout === k
                      ? 'border-[#143f37] bg-[#143f37] text-white'
                      : 'border-border bg-surface text-text-secondary hover:text-text-primary')
                  }
                >
                  {LAYOUT_SPECS[k].short}
                </button>
              ))}
            </div>

            <p className="border-l-2 border-[#278d77] pl-3 leading-relaxed text-text-secondary">
              {cur.desc}
            </p>
          </div>

          <div className="rounded-xl bg-surface p-3 border border-border/60 font-mono flex justify-between">
            <span>Escala / Volume</span>
            <strong className="text-[#2a6f97] dark:text-[#9acbf5]">{cur.volumePct}%</strong>
          </div>
        </aside>
      </div>
    </section>
  );
}

/* ============================================================================
 * PROD U4 (fac-mod-4): Explosão da Árvore do Produto (BOM) & MRP com Lead Time
 * ============================================================================ */
export function ProdU4MrpLab() {
  const [demandBikes, setDemandBikes] = useState(50);
  const [stockFrames, setStockFrames] = useState(10);
  const [stockWheels, setStockWheels] = useState(30);
  const [stockTires, setStockTires] = useState(20);

  const mrp = calculateMrpExplosion(demandBikes, stockFrames, stockWheels, stockTires, 6);

  return (
    <section
      aria-label="Laboratório interativo de Árvore do Produto BOM e Explosão MRP (Unidade IV)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade IV · Planejamento de Necessidades de Materiais (MRP &amp; BOM)
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            Explosão de Demanda Dependente: o que comprar e em qual semana pedir
          </h3>
        </div>
        <span data-testid="prod-u4-wheels" className="rounded-full bg-[#278d77]/15 px-3.5 py-1.5 text-xs font-semibold text-[#1d6f5d] dark:text-[#94dfc8]">
          Rodas líquidas: {mrp.wheels.net} un · Pneus líquidos: {mrp.tires.net} un
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
        <div className="min-w-0 p-4 sm:p-6 space-y-4">
          <svg viewBox="0 0 680 236" className="w-full" role="img" aria-label="Árvore BOM explodindo Bicicleta em Quadros, Rodas e Pneus com descontos de estoque">
            <line x1="340" y1="64" x2="175" y2="108" stroke="#278d77" strokeOpacity="0.55" strokeWidth="2.4" />
            <line x1="340" y1="64" x2="505" y2="108" stroke="#d28546" strokeOpacity="0.55" strokeWidth="2.4" />
            <line x1="505" y1="166" x2="505" y2="188" stroke="#7c6fd6" strokeOpacity="0.55" strokeWidth="2.4" />

            {/* Nível 0 */}
            <rect x="215" y="12" width="250" height="54" rx="14" fill="#143f37" />
            <text x="340" y="33" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#94dfc8">
              NÍVEL 0 · ITEM PAI (Entrega Semana {mrp.deliveryWeek})
            </text>
            <text x="340" y="53" textAnchor="middle" fontSize="15" fontWeight="800" fill="#ffffff">
              Bicicleta · Pedido: {mrp.demandBikes} un
            </text>

            {/* Nível 1 Quadro */}
            <rect x="44" y="106" width="262" height="62" rx="14" fill="#2a6f97" fillOpacity="0.14" stroke="#2a6f97" strokeWidth="1.8" />
            <text x="175" y="125" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#2a6f97">
              NÍVEL 1 · Quadro (×1 por bike)
            </text>
            <text x="175" y="144" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="currentColor">
              Bruta {mrp.frames.gross} − Est {mrp.frames.stock} = Comprar {mrp.frames.net}
            </text>
            <text x="175" y="160" textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.72">
              Lead Time 2 sem → Liberar na Semana {mrp.frames.releaseWeek}
            </text>

            {/* Nível 1 Roda */}
            <rect x="374" y="106" width="262" height="62" rx="14" fill="#d28546" fillOpacity="0.14" stroke="#d28546" strokeWidth="1.8" />
            <text x="505" y="125" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#d28546">
              NÍVEL 1 · Roda (×2 por bike!)
            </text>
            <text x="505" y="144" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="currentColor">
              Bruta {mrp.wheels.gross} − Est {mrp.wheels.stock} = Montar {mrp.wheels.net}
            </text>
            <text x="505" y="160" textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.72">
              Lead Time 1 sem → Liberar na Semana {mrp.wheels.releaseWeek}
            </text>

            {/* Nível 2 Pneu */}
            <rect x="374" y="186" width="262" height="42" rx="12" fill="#7c6fd6" fillOpacity="0.15" stroke="#7c6fd6" strokeWidth="1.6" />
            <text x="505" y="206" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="currentColor">
              NÍVEL 2 · Pneus: Bruta {mrp.tires.gross} − Est {mrp.tires.stock} = {mrp.tires.net} un
            </text>
            <text x="505" y="221" textAnchor="middle" fontSize="9.5" fill="#7c6fd6" fontWeight="700">
              Liberar compra na Semana {mrp.tires.releaseWeek}
            </text>
          </svg>
        </div>

        <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 flex flex-col justify-between gap-4 text-xs">
          <div className="space-y-3">
            <label className="block space-y-1">
              <div className="flex justify-between font-medium"><span>Demanda de Bicicletas</span><span className="font-mono font-bold">{demandBikes} un</span></div>
              <input type="range" min={10} max={120} step={10} value={demandBikes} onChange={(e) => setDemandBikes(Number(e.target.value))} className="w-full accent-[#278d77]" />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between font-medium"><span>Estoque de Quadros</span><span className="font-mono font-bold">{stockFrames} un</span></div>
              <input type="range" min={0} max={60} step={5} value={stockFrames} onChange={(e) => setStockFrames(Number(e.target.value))} className="w-full accent-[#2a6f97]" />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between font-medium"><span>Estoque de Rodas</span><span className="font-mono font-bold">{stockWheels} un</span></div>
              <input type="range" min={0} max={100} step={10} value={stockWheels} onChange={(e) => setStockWheels(Number(e.target.value))} className="w-full accent-[#d28546]" />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between font-medium"><span>Estoque de Pneus</span><span className="font-mono font-bold">{stockTires} un</span></div>
              <input type="range" min={0} max={100} step={10} value={stockTires} onChange={(e) => setStockTires(Number(e.target.value))} className="w-full accent-[#7c6fd6]" />
            </label>
          </div>

          <button
            type="button"
            onClick={() => { setDemandBikes(80); setStockFrames(10); setStockWheels(30); setStockTires(20); }}
            className="rounded-full bg-[#143f37] px-4 py-2 text-xs font-semibold text-white"
          >
            Testar pedido de 80 bicicletas
          </button>
        </aside>
      </div>
    </section>
  );
}

/* ============================================================================
 * PROD U5 (fac-mod-5): Rede PERT-CPM + Linha de Produção / Gargalo / Takt Time
 * ============================================================================ */
export function ProdU5PertAndLineLab() {
  const [tab, setTab] = useState<'pert' | 'linha'>('pert');
  const [durB, setDurB] = useState(6);
  const [durC, setDurC] = useState(4);

  const [dailyDemand, setDailyDemand] = useState(70);
  const [cycA, setCycA] = useState(4.0);
  const [cycB, setCycB] = useState(7.0);
  const [cycC, setCycC] = useState(4.5);
  const [mode, setMode] = useState<'push' | 'pull'>('push');

  const pert = calculatePertCpm(durB, durC);
  const line = calculateLineBalance(420, dailyDemand, [cycA, cycB, cycC], mode);
  const stationNames = ['1. Separação', '2. Montagem', '3. Expedição'];

  return (
    <section
      aria-label="Laboratório interativo de Rede PERT-CPM, Gargalo e Takt Time (Unidade V)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade V · Sequenciamento PERT-CPM, Gargalo &amp; Push vs. Pull
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            {tab === 'pert'
              ? 'Caminho Crítico (Folga = 0): qual etapa atrasa o projeto inteiro'
              : 'Linha de Produção & Takt Time: veja a fila crescer no gargalo'}
          </h3>
        </div>
        <div className="flex flex-wrap gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'pert'}
            onClick={() => setTab('pert')}
            className={
              'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ' +
              (tab === 'pert' ? 'bg-[#143f37] text-white' : 'border border-border bg-surface-secondary/50 text-text-secondary')
            }
          >
            1. Rede PERT-CPM
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'linha'}
            onClick={() => setTab('linha')}
            className={
              'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ' +
              (tab === 'linha' ? 'bg-[#143f37] text-white' : 'border border-border bg-surface-secondary/50 text-text-secondary')
            }
          >
            2. Gargalo &amp; Push/Pull
          </button>
        </div>
      </header>

      {tab === 'pert' ? (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
          <div className="min-w-0 p-4 sm:p-6 space-y-4">
            <svg viewBox="0 0 680 196" className="w-full" role="img" aria-label="Rede PERT-CPM destacando o caminho crítico">
              <line x1="112" y1="98" x2="242" y2="52" stroke={pert.topIsCritical ? '#e11d48' : '#94a3b8'} strokeWidth={pert.topIsCritical ? 3.5 : 2} />
              <line x1="336" y1="52" x2="432" y2="52" stroke={pert.topIsCritical ? '#e11d48' : '#94a3b8'} strokeWidth={pert.topIsCritical ? 3.5 : 2} />
              <line x1="524" y1="52" x2="588" y2="98" stroke={pert.topIsCritical ? '#e11d48' : '#94a3b8'} strokeWidth={pert.topIsCritical ? 3.5 : 2} />

              <line x1="112" y1="98" x2="242" y2="144" stroke={pert.botIsCritical ? '#e11d48' : '#94a3b8'} strokeWidth={pert.botIsCritical ? 3.5 : 2} />
              <line x1="336" y1="144" x2="432" y2="144" stroke={pert.botIsCritical ? '#e11d48' : '#94a3b8'} strokeWidth={pert.botIsCritical ? 3.5 : 2} />
              <line x1="524" y1="144" x2="588" y2="98" stroke={pert.botIsCritical ? '#e11d48' : '#94a3b8'} strokeWidth={pert.botIsCritical ? 3.5 : 2} />

              <rect x="24" y="72" width="90" height="52" rx="14" fill="#e11d48" fillOpacity="0.14" stroke="#e11d48" strokeWidth="2" />
              <text x="69" y="95" textAnchor="middle" fontSize="12" fontWeight="800" fill="currentColor">A · Início</text>
              <text x="69" y="112" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#e11d48">2 dias</text>

              {[
                { x: 242, y: 26, title: 'B · Compras', days: `${durB} dias`, crit: pert.topIsCritical },
                { x: 432, y: 26, title: 'D · Setup', days: '3 dias', crit: pert.topIsCritical },
                { x: 242, y: 118, title: 'C · Molde', days: `${durC} dias`, crit: pert.botIsCritical },
                { x: 432, y: 118, title: 'E · Teste', days: '4 dias', crit: pert.botIsCritical },
              ].map((n) => (
                <g key={n.title}>
                  <rect
                    x={n.x}
                    y={n.y}
                    width="94"
                    height="52"
                    rx="14"
                    fill={n.crit ? '#e11d48' : '#278d77'}
                    fillOpacity="0.14"
                    stroke={n.crit ? '#e11d48' : '#278d77'}
                    strokeWidth="2"
                  />
                  <text x={n.x + 47} y={n.y + 23} textAnchor="middle" fontSize="11.5" fontWeight="800" fill="currentColor">{n.title}</text>
                  <text x={n.x + 47} y={n.y + 40} textAnchor="middle" fontSize="10.5" fontWeight="700" fill={n.crit ? '#e11d48' : '#278d77'}>{n.days}</text>
                </g>
              ))}

              <circle cx="622" cy="98" r="32" fill="#143f37" />
              <text x="622" y="94" textAnchor="middle" fontSize="10" fontWeight="700" fill="#94dfc8">PRAZO</text>
              <text x="622" y="112" textAnchor="middle" fontSize="14" fontWeight="800" fill="#ffffff">{pert.projectDays}d</text>
            </svg>

            <div className="grid gap-3 sm:grid-cols-3 text-xs border-t border-border/50 pt-4">
              <div className="rounded-2xl bg-surface-secondary/45 p-3">
                <span className="text-text-muted block">Caminho Superior (A→B→D)</span>
                <strong className="text-lg font-mono">{pert.pathTop} dias · folga {pert.slackTop}d</strong>
              </div>
              <div className="rounded-2xl bg-surface-secondary/45 p-3">
                <span className="text-text-muted block">Caminho Inferior (A→C→E)</span>
                <strong className="text-lg font-mono">{pert.pathBot} dias · folga {pert.slackBot}d</strong>
              </div>
              <div className="rounded-2xl bg-surface-secondary/45 p-3">
                <span className="text-text-muted block">Prazo Total do Projeto</span>
                <strong data-testid="prod-u5-days" className="text-lg font-mono text-rose-600 dark:text-rose-300">{pert.projectDays} dias</strong>
              </div>
            </div>
          </div>

          <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 flex flex-col justify-between gap-4 text-xs">
            <div className="space-y-3.5">
              <label className="block space-y-1">
                <div className="flex justify-between font-medium"><span>Duração Etapa B (Superior)</span><span className="font-mono font-bold">{durB} dias</span></div>
                <input type="range" min={2} max={10} value={durB} onChange={(e) => setDurB(Number(e.target.value))} className="w-full accent-[#e11d48]" />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between font-medium"><span>Duração Etapa C (Inferior)</span><span className="font-mono font-bold">{durC} dias</span></div>
                <input type="range" min={2} max={10} value={durC} onChange={(e) => setDurC(Number(e.target.value))} className="w-full accent-[#278d77]" />
              </label>
              <p className="border-l-2 border-[#e11d48] pl-3 leading-relaxed text-text-secondary">
                {pert.topIsCritical && pert.botIsCritical
                  ? `Empate! Os dois caminhos são críticos (${pert.projectDays} dias) e não têm folga.`
                  : pert.topIsCritical
                    ? `A → B → D é o Caminho Crítico (${pert.pathTop}d, folga 0). Qualquer atraso em B atrasa o projeto inteiro.`
                    : `A → C → E virou o Caminho Crítico (${pert.pathBot}d, folga 0)! O caminho superior ganhou ${pert.slackTop}d de folga.`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => { setDurB(4); setDurC(7); }}
              className="rounded-full bg-[#143f37] px-4 py-2 text-xs font-semibold text-white"
            >
              Inverter Caminho Crítico (C = 7d)
            </button>
          </aside>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
          <div className="min-w-0 p-4 sm:p-6 space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { idx: 0, name: stationNames[0], cyc: cycA, wip: 0 },
                { idx: 1, name: stationNames[1], cyc: cycB, wip: line.wipBeforeB },
                { idx: 2, name: stationNames[2], cyc: cycC, wip: line.wipBeforeC },
              ].map((st) => {
                const isBottleneck = line.bottleneckIndex === st.idx;
                return (
                  <div
                    key={st.name}
                    className={
                      'rounded-2xl border p-4 space-y-2 ' +
                      (isBottleneck
                        ? 'border-rose-500/60 bg-rose-500/10'
                        : 'border-border/60 bg-surface-secondary/45')
                    }
                  >
                    <div className="flex items-center justify-between text-xs">
                      <strong className="text-text-primary">{st.name}</strong>
                      {isBottleneck && (
                        <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                          GARGALO
                        </span>
                      )}
                    </div>
                    <div className="text-2xl font-mono font-extrabold text-text-primary">{st.cyc.toFixed(1)} min/un</div>
                    <div className="text-[11px] text-text-secondary">
                      Fila acumulada (WIP): <strong>{st.wip} peças</strong>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid gap-3 sm:grid-cols-3 text-xs border-t border-border/50 pt-4">
              <div className="rounded-2xl bg-surface-secondary/45 p-3">
                <span className="text-text-muted block">Takt Time (420 min ÷ {dailyDemand} un)</span>
                <strong className="text-lg font-mono text-[#2a6f97]">{line.taktTime} min/un</strong>
              </div>
              <div className="rounded-2xl bg-surface-secondary/45 p-3">
                <span className="text-text-muted block">Capacidade real da linha</span>
                <strong className={'text-lg font-mono ' + (line.meetsDemand ? 'text-[#278d77]' : 'text-rose-600 dark:text-rose-300')}>
                  {line.maxCapacity} un/dia
                </strong>
              </div>
              <div className="rounded-2xl bg-surface-secondary/45 p-3">
                <span className="text-text-muted block">Eficiência de Balanceamento</span>
                <strong className="text-lg font-mono text-text-primary">{line.efficiencyPct}%</strong>
              </div>
            </div>
          </div>

          <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-1.5">
              {(['push', 'pull'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  onClick={() => setMode(m)}
                  className={
                    'rounded-xl border py-2 font-semibold ' +
                    (mode === m ? 'border-[#143f37] bg-[#143f37] text-white' : 'border-border bg-surface text-text-secondary')
                  }
                >
                  {m === 'push' ? 'Empurrada (Push)' : 'Puxada (Kanban)'}
                </button>
              ))}
            </div>
            <label className="block space-y-1">
              <div className="flex justify-between"><span>Demanda diária</span><span className="font-mono font-bold">{dailyDemand} un</span></div>
              <input type="range" min={40} max={100} step={5} value={dailyDemand} onChange={(e) => setDailyDemand(Number(e.target.value))} className="w-full accent-[#2a6f97]" />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between"><span>Ciclo Montagem (Estação 2)</span><span className="font-mono font-bold">{cycB.toFixed(1)} min</span></div>
              <input type="range" min={3} max={9} step={0.5} value={cycB} onChange={(e) => setCycB(Number(e.target.value))} className="w-full accent-[#e11d48]" />
            </label>
            <button
              type="button"
              onClick={() => { setCycA(4.5); setCycB(5.5); setCycC(4.5); setMode('pull'); }}
              className="w-full rounded-full border border-border bg-surface px-3.5 py-2 font-semibold"
            >
              Balancear linha &amp; ligar Kanban
            </button>
          </aside>
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * PROD U6 (fac-mod-6): Roda PDCA Giratória + Produção mais Limpa (P+L)
 * ============================================================================ */
export function ProdU6PdcaPlLab() {
  const [step, setStep] = useState(0);
  const [preventionPct, setPreventionPct] = useState(40);
  const [reusePct, setReusePct] = useState(50);

  const phases = [
    { code: 'P', title: 'PLAN (Planejar)', color: '#2a6f97', desc: 'Mapear o defeito ou desperdício na fonte (Ishikawa / 5 Porquês) e definir meta mensurável.' },
    { code: 'D', title: 'DO (Executar)', color: '#278d77', desc: 'Treinar a equipe e aplicar a melhoria planejada em escala controlada coletando dados reais.' },
    { code: 'C', title: 'CHECK (Verificar)', color: '#d28546', desc: 'Comparar o resultado real com a meta: o refugo caiu? O consumo de água/energia diminuiu?' },
    { code: 'A', title: 'ACT (Agir / Padronizar)', color: '#7c6fd6', desc: 'Se bateu a meta, vira padrão oficial (POP). Se desviou, corrige a causa raiz e gira o PDCA de novo.' },
  ];
  const cur = phases[step];
  const pl = calculateCleanerProduction(500, preventionPct, reusePct, 18);

  return (
    <section
      aria-label="Laboratório interativo de Ciclo PDCA e Produção mais Limpa (Unidade VI)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade VI · Qualidade (PDCA · ISO 9001) &amp; Produção mais Limpa (P+L)
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            Gire o PDCA e compare prevenção na fonte (P+L) vs. tratamento fim-de-tubo
          </h3>
        </div>
        <span data-testid="prod-u6-savings" className="rounded-full bg-emerald-500/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          Economia P+L: {fmtBRL(pl.savingsBrl)}/mês · Descarte: {pl.disposedKg} kg
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
        <div className="min-w-0 p-4 sm:p-6 space-y-5">
          <div className="grid gap-5 md:grid-cols-[210px_1fr] items-center">
            <div className="flex justify-center">
              <svg viewBox="0 0 200 200" className="w-44 h-44" role="img" aria-label="Roda giratória do ciclo PDCA">
                <motion.g
                  animate={{ rotate: step * 90 }}
                  transition={{ type: 'spring', stiffness: 170, damping: 20 }}
                  style={{ transformOrigin: '100px 100px' }}
                >
                  <circle cx="100" cy="100" r="76" fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="18" />
                  <path d="M100 24 A76 76 0 0 1 176 100" fill="none" stroke="#2a6f97" strokeWidth="18" strokeLinecap="round" />
                  <path d="M176 100 A76 76 0 0 1 100 176" fill="none" stroke="#278d77" strokeWidth="18" strokeLinecap="round" />
                  <path d="M100 176 A76 76 0 0 1 24 100" fill="none" stroke="#d28546" strokeWidth="18" strokeLinecap="round" />
                  <path d="M24 100 A76 76 0 0 1 100 24" fill="none" stroke="#7c6fd6" strokeWidth="18" strokeLinecap="round" />
                </motion.g>
                <circle cx="100" cy="100" r="46" fill="currentColor" fillOpacity="0.06" stroke={cur.color} strokeWidth="2.5" />
                <text x="100" y="96" textAnchor="middle" fill={cur.color} fontSize="24" fontWeight="800" fontFamily="monospace">{cur.code}</text>
                <text x="100" y="116" textAnchor="middle" fill="currentColor" opacity="0.7" fontSize="10.5" fontFamily="monospace">Etapa {step + 1}/4</text>
              </svg>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-4 gap-2">
                {phases.map((p, idx) => (
                  <button
                    key={p.code}
                    type="button"
                    aria-pressed={step === idx}
                    onClick={() => setStep(idx)}
                    className={
                      'rounded-xl border py-2 font-mono text-xs font-bold transition-colors ' +
                      (step === idx ? 'text-white border-transparent' : 'border-border bg-surface-secondary/50 text-text-secondary')
                    }
                    style={step === idx ? { backgroundColor: p.color } : undefined}
                  >
                    {p.code}
                  </button>
                ))}
              </div>
              <div className="rounded-2xl bg-surface-secondary/45 p-4 space-y-1.5">
                <h4 className="text-sm font-bold" style={{ color: cur.color }}>{cur.title}</h4>
                <p className="text-xs leading-relaxed text-text-secondary">{cur.desc}</p>
              </div>
            </div>
          </div>

          {/* Barra proporcional P+L (500 kg base) */}
          <div className="border-t border-border/50 pt-4 space-y-2 text-xs">
            <div className="flex justify-between font-mono text-text-secondary">
              <span>Destino de 500 kg de resíduo industrial/mês</span>
              <span>Fim-de-tubo: {fmtBRL(pl.endOfPipeCost)} → P+L: <strong>{fmtBRL(pl.plCost)}</strong></span>
            </div>
            <div className="flex h-8 w-full overflow-hidden rounded-full border border-border/60">
              <motion.div
                className="bg-[#278d77] text-white text-[10.5px] font-bold flex items-center justify-center"
                initial={false}
                animate={{ width: `${(pl.preventedKg / pl.baselineWasteKg) * 100}%` }}
              >
                {pl.preventedKg > 45 ? `Evitado ${pl.preventedKg}kg` : ''}
              </motion.div>
              <motion.div
                className="bg-[#2a6f97] text-white text-[10.5px] font-bold flex items-center justify-center"
                initial={false}
                animate={{ width: `${(pl.reusedKg / pl.baselineWasteKg) * 100}%` }}
              >
                {pl.reusedKg > 45 ? `Reuso ${pl.reusedKg}kg` : ''}
              </motion.div>
              <motion.div
                className="bg-[#d28546] text-white text-[10.5px] font-bold flex items-center justify-center"
                initial={false}
                animate={{ width: `${(pl.disposedKg / pl.baselineWasteKg) * 100}%` }}
              >
                {pl.disposedKg > 45 ? `Descarte ${pl.disposedKg}kg` : ''}
              </motion.div>
            </div>
          </div>
        </div>

        <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 flex flex-col justify-between gap-4 text-xs">
          <div className="space-y-3.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
              Simule Produção mais Limpa (P+L)
            </div>
            <label className="block space-y-1">
              <div className="flex justify-between font-medium"><span>Nível 1 · Prevenção na fonte</span><span className="font-mono font-bold">{preventionPct}%</span></div>
              <input type="range" min={0} max={75} step={5} value={preventionPct} onChange={(e) => setPreventionPct(Number(e.target.value))} className="w-full accent-[#278d77]" />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between font-medium"><span>Nível 2 · Reuso interno</span><span className="font-mono font-bold">{reusePct}%</span></div>
              <input type="range" min={0} max={80} step={5} value={reusePct} onChange={(e) => setReusePct(Number(e.target.value))} className="w-full accent-[#2a6f97]" />
            </label>
            <p className="border-l-2 border-[#278d77] pl-3 leading-relaxed text-text-secondary">
              Diferença-chave da prova: <strong>Fim-de-Tubo</strong> gasta dinheiro tratando lixo depois de pronto; <strong>P+L</strong> impede que o resíduo seja gerado no processo!
            </p>
          </div>
          <button
            type="button"
            onClick={() => { setStep(3); setPreventionPct(55); setReusePct(60); }}
            className="rounded-full bg-[#143f37] px-4 py-2 text-xs font-semibold text-white"
          >
            Aplicar P+L avançada + ACT
          </button>
        </aside>
      </div>
    </section>
  );
}
