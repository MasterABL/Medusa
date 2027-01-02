'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  calculateCarregamento,
  calculateCmvAndGiro,
  calculateExponentialSeries,
  calculateLecCost,
  calculatePontoDePedido,
  calculateSingleExponential,
  calculateStockValuation,
  type StockValuationMethod,
} from './demandaModel';

const fmtBRL = (v: number) =>
  `${v < 0 ? '−' : ''}R$ ${Math.abs(v).toLocaleString('pt-BR', {
    minimumFractionDigits: Math.abs(v % 1) > 0.001 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;

const fmtK = (v: number) =>
  `${v < 0 ? '−' : ''}${(Math.abs(v) / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`;

/* ============================================================================
 * DEM U1 (dem-mod-1): Fluxo Visual do Estoque (EI + Compras -> CMV + EF) + Giro
 * ============================================================================ */
export function DemU1CmvGiroLab() {
  const [ei, setEi] = useState(50000);
  const [compras, setCompras] = useState(200000);
  const [ef, setEf] = useState(70000);

  const safeEf = Math.min(ef, ei + compras);
  const res = calculateCmvAndGiro(ei, compras, safeEf);
  const totalPool = Math.max(1, ei + compras);
  const cmvPct = Math.round((res.cmv / totalPool) * 100);
  const efPct = 100 - cmvPct;

  const gaugePct = Math.min(100, Math.round((res.giro / 10) * 100));
  const arcLen = 2 * Math.PI * 50;

  return (
    <section
      aria-label="Laboratório interativo de CMV, Giro de Estoque e Cobertura (Unidade I)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade I · Logística Integrada, CMV &amp; Giro de Estoque
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            Fluxo do Capital no Estoque: quanto girou em vendas vs. ficou parado
          </h3>
        </div>
        <span
          data-testid="dem-u1-giro-badge"
          className={
            'rounded-full px-3.5 py-1.5 text-xs font-semibold ' +
            (res.coberturaDias <= 60
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'bg-amber-500/15 text-amber-800 dark:text-amber-300')
          }
        >
          Giro: {res.giro.toFixed(2)}×/ano · Cobertura: {res.coberturaDias} dias
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
        {/* Esquerda: Diagrama de Fluxo EI + Compras -> CMV + EF + Velocímetro */}
        <div className="min-w-0 p-4 sm:p-6 space-y-5">
          <div className="grid gap-5 md:grid-cols-[1.45fr_200px] items-center">
            <svg
              viewBox="0 0 540 220"
              className="w-full"
              role="img"
              aria-label="Fluxo visual mostrando Estoque Inicial mais Compras divididos em CMV vendido e Estoque Final"
            >
              {/* Entradas */}
              <rect x="14" y="26" width="146" height="68" rx="14" fill="#2a6f97" />
              <text x="87" y="52" textAnchor="middle" fontSize="11" fontWeight="700" fill="#d9f0fa">
                ESTOQUE INICIAL
              </text>
              <text x="87" y="76" textAnchor="middle" fontSize="16" fontWeight="800" fill="#ffffff">
                {fmtK(ei)}
              </text>

              <rect x="14" y="122" width="146" height="68" rx="14" fill="#278d77" />
              <text x="87" y="148" textAnchor="middle" fontSize="11" fontWeight="700" fill="#daf8ee">
                + COMPRAS NO ANO
              </text>
              <text x="87" y="172" textAnchor="middle" fontSize="16" fontWeight="800" fill="#ffffff">
                {fmtK(compras)}
              </text>

              {/* Curvas de entrada */}
              <path d="M 160 60 C 198 60, 198 92, 232 92" fill="none" stroke="#2a6f97" strokeOpacity="0.45" strokeWidth="9" />
              <path d="M 160 156 C 198 156, 198 128, 232 128" fill="none" stroke="#278d77" strokeOpacity="0.45" strokeWidth="12" />

              {/* Pool Disponível */}
              <rect x="232" y="42" width="108" height="136" rx="16" fill="#143f37" />
              <text x="286" y="92" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#94dfc8">
                DISPONÍVEL
              </text>
              <text x="286" y="118" textAnchor="middle" fontSize="17" fontWeight="800" fill="#ffffff">
                {fmtK(totalPool)}
              </text>
              <text x="286" y="138" textAnchor="middle" fontSize="10" fill="#cfece3">
                EI + Compras
              </text>

              {/* Curvas de saída proporcionais */}
              <motion.path
                d="M 340 84 C 374 84, 374 62, 404 62"
                fill="none"
                stroke="#278d77"
                strokeOpacity="0.55"
                initial={false}
                animate={{ strokeWidth: Math.max(4, (cmvPct / 100) * 26) }}
                transition={{ type: 'spring', stiffness: 170, damping: 22 }}
              />
              <motion.path
                d="M 340 144 C 374 144, 374 156, 404 156"
                fill="none"
                stroke="#d28546"
                strokeOpacity="0.55"
                initial={false}
                animate={{ strokeWidth: Math.max(4, (efPct / 100) * 26) }}
                transition={{ type: 'spring', stiffness: 170, damping: 22 }}
              />

              {/* Saídas */}
              <rect x="404" y="26" width="124" height="72" rx="14" fill="#278d77" fillOpacity="0.16" stroke="#278d77" strokeWidth="1.8" />
              <text x="466" y="49" textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor">
                CMV VENDIDO
              </text>
              <text x="466" y="71" textAnchor="middle" fontSize="16" fontWeight="800" fill="#278d77">
                {fmtK(res.cmv)}
              </text>
              <text x="466" y="88" textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.7">
                {cmvPct}% girou
              </text>

              <rect x="404" y="120" width="124" height="72" rx="14" fill="#d28546" fillOpacity="0.16" stroke="#d28546" strokeWidth="1.8" />
              <text x="466" y="143" textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor">
                ESTOQUE FINAL
              </text>
              <text x="466" y="165" textAnchor="middle" fontSize="16" fontWeight="800" fill="#d28546">
                {fmtK(safeEf)}
              </text>
              <text x="466" y="182" textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.7">
                {efPct}% parado
              </text>
            </svg>

            {/* Velocímetro do Giro */}
            <div className="flex flex-col items-center justify-center rounded-2xl bg-surface-secondary/50 p-4">
              <svg viewBox="0 0 132 132" className="w-32 h-32">
                <circle cx="66" cy="66" r="50" fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="10" />
                <motion.circle
                  cx="66"
                  cy="66"
                  r="50"
                  fill="none"
                  stroke={res.coberturaDias <= 60 ? '#278d77' : '#d28546'}
                  strokeWidth="10"
                  strokeLinecap="round"
                  transform="rotate(-90 66 66)"
                  initial={false}
                  animate={{ strokeDasharray: `${(gaugePct / 100) * arcLen} ${arcLen}` }}
                  transition={{ type: 'spring', stiffness: 150, damping: 20 }}
                />
                <text x="66" y="64" textAnchor="middle" fontSize="22" fontWeight="800" fill="currentColor">
                  {res.giro.toFixed(1)}×
                </text>
                <text x="66" y="82" textAnchor="middle" fontSize="10.5" fill="currentColor" opacity="0.7">
                  giros/ano
                </text>
              </svg>
              <span className="mt-1 text-xs font-mono font-semibold text-text-secondary">
                Renova a cada {res.coberturaDias} dias
              </span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 border-t border-border/50 pt-4 text-xs">
            <div className="rounded-2xl bg-surface-secondary/45 p-3">
              <span className="text-text-muted block">CMV = EI + Compras − EF</span>
              <strong data-testid="dem-u1-cmv" className="text-lg font-mono text-text-primary">{fmtBRL(res.cmv)}</strong>
            </div>
            <div className="rounded-2xl bg-surface-secondary/45 p-3">
              <span className="text-text-muted block">Estoque Médio = (EI + EF) ÷ 2</span>
              <strong className="text-lg font-mono text-text-primary">{fmtBRL(res.estoqueMedio)}</strong>
            </div>
            <div className="rounded-2xl bg-surface-secondary/45 p-3">
              <span className="text-text-muted block">Giro = CMV ÷ Estoque Médio</span>
              <strong className="text-lg font-mono text-[#278d77] dark:text-[#94dfc8]">{res.giro.toFixed(2)} vezes</strong>
            </div>
          </div>
        </div>

        {/* Direita: Controles */}
        <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 flex flex-col justify-between gap-4 text-xs">
          <div className="space-y-3.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
              Simule a política de estoque
            </div>
            <label className="block space-y-1">
              <div className="flex justify-between font-medium">
                <span>Estoque Inicial (EI)</span>
                <span className="font-mono font-bold">{fmtBRL(ei)}</span>
              </div>
              <input type="range" min={10000} max={150000} step={5000} value={ei} onChange={(e) => setEi(Number(e.target.value))} className="w-full accent-[#2a6f97]" />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between font-medium">
                <span>Compras no período</span>
                <span className="font-mono font-bold">{fmtBRL(compras)}</span>
              </div>
              <input type="range" min={50000} max={400000} step={10000} value={compras} onChange={(e) => setCompras(Number(e.target.value))} className="w-full accent-[#278d77]" />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between font-medium">
                <span>Estoque Final (EF)</span>
                <span className="font-mono font-bold">{fmtBRL(safeEf)}</span>
              </div>
              <input type="range" min={10000} max={Math.min(200000, ei + compras)} step={5000} value={safeEf} onChange={(e) => setEf(Number(e.target.value))} className="w-full accent-[#d28546]" />
            </label>

            <p className="border-l-2 border-[#278d77] pl-3 leading-relaxed text-text-secondary">
              {res.coberturaDias <= 60
                ? 'Giro ágil: pouco capital parado e rápida conversão do estoque em caixa.'
                : 'Atenção (Dilema de Dias/Wanke): cobertura alta significa dinheiro empatado na prateleira por muitos meses.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setEi(50000);
              setCompras(200000);
              setEf(70000);
            }}
            className="rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-semibold hover:bg-surface-secondary transition-colors"
          >
            Exemplo da aula (Giro 3,0×)
          </button>
        </aside>
      </div>
    </section>
  );
}

/* ============================================================================
 * DEM U2 (dem-mod-2): Curva de Custo Total & LEC + Exemplo do Sapato (Cc)
 * ============================================================================ */
export function DemU2CustosLecLab() {
  const [tab, setTab] = useState<'lec' | 'sapato'>('lec');
  const [lotQ, setLotQ] = useState(200);
  const [ca, setCa] = useState(10.6);
  const [jurosPct, setJurosPct] = useState(12);
  const [precoUnit, setPrecoUnit] = useState(25);

  const D = 2400;
  const B = 150;
  const Cc = 9;
  const lecData = calculateLecCost(D, B, Cc, 0, lotQ);
  const sapato = calculateCarregamento(ca, jurosPct, precoUnit);

  const samples = [80, 110, 140, 180, 220, 260, 283, 320, 380, 440, 520, 600];
  const xFor = (q: number) => 48 + ((q - 80) / 520) * 560;
  const yFor = (c: number) => Math.max(22, Math.min(186, 192 - (c / 5800) * 162));

  const linePed = samples.map((q) => `${xFor(q).toFixed(0)},${yFor((D / q) * B).toFixed(0)}`).join(' ');
  const lineCar = samples.map((q) => `${xFor(q).toFixed(0)},${yFor((q / 2) * Cc).toFixed(0)}`).join(' ');
  const lineTot = samples.map((q) => `${xFor(q).toFixed(0)},${yFor((D / q) * B + (q / 2) * Cc).toFixed(0)}`).join(' ');

  return (
    <section
      aria-label="Laboratório interativo de Custos de Estoque, Carregamento e LEC (Unidade II)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade II · Custo Total (Ct), Lote Econômico (LEC) &amp; Carregamento (Cc)
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            {tab === 'lec'
              ? 'Equilíbrio de Custos: Comprar Toda Hora vs. Estocar Demais'
              : 'Exemplo do Sapato (PDF): quanto custa manter 1 unidade parada por ano'}
          </h3>
        </div>
        <div className="flex flex-wrap gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'lec'}
            onClick={() => setTab('lec')}
            className={
              'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ' +
              (tab === 'lec' ? 'bg-[#143f37] text-white' : 'border border-border bg-surface-secondary/50 text-text-secondary')
            }
          >
            1. Curva Custo Total &amp; LEC
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'sapato'}
            onClick={() => setTab('sapato')}
            className={
              'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ' +
              (tab === 'sapato' ? 'bg-[#143f37] text-white' : 'border border-border bg-surface-secondary/50 text-text-secondary')
            }
          >
            2. Custo Carregamento (Cc)
          </button>
        </div>
      </header>

      {tab === 'lec' ? (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
          <div className="min-w-0 p-4 sm:p-6 space-y-4">
            <svg viewBox="0 0 640 218" className="w-full" role="img" aria-label="Curvas de Custo de Pedido, Carregamento e Custo Total destacando o ponto mínimo LEC">
              <line x1="48" y1="192" x2="612" y2="192" stroke="currentColor" strokeOpacity="0.22" />
              <line x1="48" y1="20" x2="48" y2="192" stroke="currentColor" strokeOpacity="0.22" />

              <polyline fill="none" stroke="#2a6f97" strokeWidth="2.4" strokeDasharray="6 4" points={linePed} />
              <polyline fill="none" stroke="#d28546" strokeWidth="2.4" strokeDasharray="6 4" points={lineCar} />
              <polyline fill="none" stroke="#278d77" strokeWidth="3.6" points={lineTot} />

              {/* Linha vertical do LEC ótimo */}
              <line x1={xFor(lecData.lec)} y1="24" x2={xFor(lecData.lec)} y2="192" stroke="#278d77" strokeOpacity="0.35" strokeDasharray="3 3" />
              <text x={xFor(lecData.lec)} y="18" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#278d77">
                LEC ideal ({lecData.lec} un)
              </text>

              {/* Marcador do lote escolhido Q */}
              <line x1={xFor(lotQ)} y1="28" x2={xFor(lotQ)} y2="192" stroke="currentColor" strokeOpacity="0.25" />
              <circle cx={xFor(lotQ)} cy={yFor(lecData.custoTotal)} r="7.5" fill={lecData.nearLec ? '#10b981' : '#278d77'} stroke="#ffffff" strokeWidth="2" />
              <circle cx={xFor(lotQ)} cy={yFor(lecData.custoPedidosTotal)} r="4.5" fill="#2a6f97" />
              <circle cx={xFor(lotQ)} cy={yFor(lecData.custoCarregamentoTotal)} r="4.5" fill="#d28546" />

              <text x="330" y="212" textAnchor="middle" fontSize="11" fill="currentColor" opacity="0.75">
                Tamanho do Lote de Compra (Q = {lotQ} unidades)
              </text>
            </svg>

            <div className="grid gap-3 sm:grid-cols-3 text-xs border-t border-border/50 pt-4">
              <div className="rounded-2xl bg-surface-secondary/45 p-3">
                <span className="text-text-muted block">Custo de Pedidos ({lecData.pedidosAno}×/ano)</span>
                <strong className="text-lg font-mono text-[#2a6f97]">{fmtBRL(lecData.custoPedidosTotal)}</strong>
              </div>
              <div className="rounded-2xl bg-surface-secondary/45 p-3">
                <span className="text-text-muted block">Custo de Carregamento (Q/2)</span>
                <strong className="text-lg font-mono text-[#d28546]">{fmtBRL(lecData.custoCarregamentoTotal)}</strong>
              </div>
              <div className="rounded-2xl bg-surface-secondary/45 p-3">
                <span className="text-text-muted block">Custo Total Anual (Ct)</span>
                <strong data-testid="dem-u2-ct" className="text-lg font-mono text-[#278d77] dark:text-[#94dfc8]">
                  {fmtBRL(lecData.custoTotal)}
                </strong>
              </div>
            </div>
          </div>

          <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 flex flex-col justify-between gap-4 text-xs">
            <div className="space-y-3.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
                Encontre o fundo do vale (LEC)
              </div>
              <label className="block space-y-1.5">
                <div className="flex justify-between font-medium">
                  <span>Lote de Compra (Q)</span>
                  <span className="font-mono font-bold">{lotQ} un</span>
                </div>
                <input type="range" min={80} max={600} step={5} value={lotQ} onChange={(e) => setLotQ(Number(e.target.value))} className="w-full accent-[#278d77]" />
              </label>

              <p className="border-l-2 border-[#278d77] pl-3 leading-relaxed text-text-secondary">
                {lecData.nearLec
                  ? `Excelente! Perto de ${lecData.lec} un, o custo de emitir pedidos e o custo de estocar se igualam no menor Custo Total (${fmtBRL(lecData.custoMinimo)}).`
                  : lotQ < lecData.lec
                    ? 'Lote pequeno demais: você emite pedidos demais no ano e o custo de aquisição dispara.'
                    : 'Lote grande demais: menos pedidos, mas o estoque médio (Q/2) infla o custo de armazenagem.'}
              </p>

              <p className="text-[11px] text-text-muted">
                Hipótese didática: demanda constante de 2.400 un/ano, custo por pedido B = R$ 150 e carregamento Cc = R$ 9/un/ano.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setLotQ(lecData.lec)}
              className="rounded-full bg-[#143f37] px-4 py-2 text-xs font-semibold text-white"
            >
              Ir para o ponto ótimo LEC ({lecData.lec} un)
            </button>
          </aside>
        </div>
      ) : (
        /* TAB 2: Exemplo do Sapato (Cc = Ca + i × P) */
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
          <div className="min-w-0 p-4 sm:p-6 space-y-5">
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-text-secondary">Composição de 1 unidade parada no ano (Cc = Ca + i × P)</span>
                <strong data-testid="dem-u2-cc" className="text-base text-[#278d77] dark:text-[#94dfc8]">
                  Cc = {fmtBRL(sapato.cc)} / un·ano
                </strong>
              </div>
              <div className="flex h-12 w-full overflow-hidden rounded-2xl border border-border/60">
                <motion.div
                  className="flex items-center justify-center bg-[#2a6f97] text-xs font-bold text-white"
                  initial={false}
                  animate={{ width: `${(sapato.ca / Math.max(0.1, sapato.cc)) * 100}%` }}
                >
                  Armazenagem {fmtBRL(sapato.ca)}
                </motion.div>
                <motion.div
                  className="flex items-center justify-center bg-[#d28546] text-xs font-bold text-white"
                  initial={false}
                  animate={{ width: `${(sapato.custoCapital / Math.max(0.1, sapato.cc)) * 100}%` }}
                >
                  Juros {fmtBRL(sapato.custoCapital)}
                </motion.div>
              </div>
            </div>

            <p className="border-l-2 border-[#278d77] pl-3.5 text-sm leading-relaxed text-text-secondary">
              Só para manter <strong>1 par de sapato de {fmtBRL(precoUnit)}</strong> parado na prateleira durante 1 ano, a empresa gasta{' '}
              <strong className="text-text-primary">{fmtBRL(sapato.cc)}</strong> ({Math.round((sapato.cc / Math.max(1, precoUnit)) * 100)}% do valor do produto!).
            </p>
          </div>

          <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 space-y-3 text-xs">
            <label className="block space-y-1">
              <div className="flex justify-between font-medium"><span>Armazenagem física (Ca)</span><span className="font-mono font-bold">{fmtBRL(ca)}</span></div>
              <input type="range" min={2} max={25} step={0.2} value={ca} onChange={(e) => setCa(Number(e.target.value))} className="w-full accent-[#2a6f97]" />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between font-medium"><span>Preço unitário (P)</span><span className="font-mono font-bold">{fmtBRL(precoUnit)}</span></div>
              <input type="range" min={10} max={100} step={5} value={precoUnit} onChange={(e) => setPrecoUnit(Number(e.target.value))} className="w-full accent-[#278d77]" />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between font-medium"><span>Taxa de juros (i % a.a.)</span><span className="font-mono font-bold">{jurosPct}%</span></div>
              <input type="range" min={4} max={24} step={1} value={jurosPct} onChange={(e) => setJurosPct(Number(e.target.value))} className="w-full accent-[#d28546]" />
            </label>
            <button
              type="button"
              onClick={() => { setCa(10.6); setJurosPct(12); setPrecoUnit(25); }}
              className="rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-semibold"
            >
              Exemplo do PDF (R$ 13,60)
            </button>
          </aside>
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * DEM U3 (dem-mod-3): Suavização Exponencial (α) + Série Temporal + Erro MAD
 * ============================================================================ */
export function DemU3PrevisaoLab() {
  const [alpha, setAlpha] = useState(0.3);
  const [pdfAlpha, setPdfAlpha] = useState(0.1);
  const actual = [100, 108, 104, 130, 142, 138, 155];
  const series = calculateExponentialSeries(actual, alpha);
  const pdfCalc = calculateSingleExponential(pdfAlpha, 1000, 1050);

  const xAt = (i: number) => 54 + i * 94;
  const yAt = (v: number) => 176 - ((v - 85) / 80) * 144;

  return (
    <section
      aria-label="Laboratório interativo de Previsão de Demanda e Suavização Exponencial (Unidade III)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade III · Previsão de Demanda &amp; Suavização Exponencial (α)
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            Veja como o peso Alfa (α) aproxima ou suaviza a curva de previsão
          </h3>
        </div>
        <span data-testid="dem-u3-mad" className="rounded-full bg-[#7c6fd6]/15 px-3.5 py-1.5 text-xs font-semibold text-[#5b4eb8] dark:text-[#c6b7f5]">
          Erro Médio (MAD): {series.mad} un
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
        <div className="min-w-0 p-4 sm:p-6 space-y-4">
          <svg viewBox="0 0 660 206" className="w-full" role="img" aria-label="Gráfico comparando Demanda Real com Previsão por Suavização Exponencial ao longo de 7 meses">
            <line x1="42" y1="176" x2="634" y2="176" stroke="currentColor" strokeOpacity="0.2" />
            {/* Linhas verticais de erro entre real e previsto */}
            {actual.map((v, i) => (
              <line
                key={`err-${i}`}
                x1={xAt(i)}
                y1={yAt(v)}
                x2={xAt(i)}
                y2={yAt(series.forecast[i])}
                stroke="#d96b78"
                strokeOpacity="0.45"
                strokeWidth="2"
                strokeDasharray="3 2"
              />
            ))}
            <polyline fill="none" stroke="#2a6f97" strokeWidth="2.8" points={actual.map((v, i) => `${xAt(i)},${yAt(v)}`).join(' ')} />
            <polyline fill="none" stroke="#7c6fd6" strokeWidth="3.5" points={series.forecast.map((v, i) => `${xAt(i)},${yAt(v)}`).join(' ')} />
            {actual.map((v, i) => (
              <g key={i}>
                <circle cx={xAt(i)} cy={yAt(v)} r="4.5" fill="#2a6f97" />
                <circle cx={xAt(i)} cy={yAt(series.forecast[i])} r="5" fill="#7c6fd6" stroke="#ffffff" strokeWidth="1.5" />
                <text x={xAt(i)} y="196" textAnchor="middle" fontSize="11" fill="currentColor" opacity="0.75">
                  Mês {i + 1}
                </text>
              </g>
            ))}
          </svg>

          <div className="flex flex-wrap gap-4 text-xs border-t border-border/50 pt-3">
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#2a6f97]" /> Demanda Real</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#7c6fd6]" /> Previsão (α = {alpha.toFixed(1)})</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#d96b78]" /> Desvio (Erro mês a mês)</span>
          </div>
        </div>

        <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 space-y-4 text-xs">
          <label className="block space-y-1.5">
            <div className="flex justify-between font-medium">
              <span>Alfa (α) na série de 7 meses</span>
              <span className="font-mono font-bold">α = {alpha.toFixed(1)}</span>
            </div>
            <input type="range" min={0.1} max={0.9} step={0.1} value={alpha} onChange={(e) => setAlpha(Number(e.target.value))} className="w-full accent-[#7c6fd6]" />
          </label>

          <p className="border-l-2 border-[#7c6fd6] pl-3 leading-relaxed text-text-secondary">
            {alpha <= 0.3
              ? 'α baixo suaviza picos pontuais, mas demora mais para acompanhar tendências de alta.'
              : 'α alto reage rápido à última venda real — ótimo em tendência, mas sensível a ruído.'}
          </p>

          <div className="border-t border-border/50 pt-3 space-y-2">
            <div className="font-mono text-[11px] uppercase text-text-muted">Conta real do PDF (Pós-Páscoa)</div>
            <p className="text-text-secondary">
              Real anterior: <strong>1.000 un</strong> · Previsão anterior: <strong>1.050 un</strong>
            </p>
            <label className="block space-y-1">
              <div className="flex justify-between"><span>Peso α do exemplo</span><span className="font-mono font-bold">{pdfAlpha.toFixed(2)}</span></div>
              <input type="range" min={0.05} max={0.8} step={0.05} value={pdfAlpha} onChange={(e) => setPdfAlpha(Number(e.target.value))} className="w-full accent-[#278d77]" />
            </label>
            <div className="rounded-xl bg-surface p-2.5 font-mono text-text-primary border border-border/60">
              Nova Previsão = <strong data-testid="dem-u3-pdf-forecast">{pdfCalc.novaPrevisao} un</strong>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}

/* ============================================================================
 * DEM U4 (dem-mod-4): Gráfico Dente-de-Serra do Ponto de Pedido (PP) + Atraso
 * ============================================================================ */
export function DemU4PontoPedidoLab() {
  const [consumo, setConsumo] = useState(20);
  const [tr, setTr] = useState(5);
  const [emin, setEmin] = useState(30);
  const [atraso, setAtraso] = useState(0);

  const res = calculatePontoDePedido(consumo, tr, emin, atraso);
  const maxStock = Math.max(220, res.pontoPedido + 90);
  const yFor = (v: number) => 176 - (Math.max(-30, v) / maxStock) * 140;
  const zeroY = yFor(0);

  // Trajetória dente-de-serra: Dia 0 (cheio) -> Dia 4 (bate PP, dispara pedido!) -> Dia 4+TR+atraso (chega reposição!)
  const startStock = res.pontoPedido + consumo * 4;
  const pts = [
    `50,${yFor(startStock)}`,
    `230,${yFor(res.pontoPedido)}`,
    `${230 + (tr + atraso) * 34},${yFor(res.saldoNaChegada)}`,
    `${230 + (tr + atraso) * 34},${yFor(Math.max(0, res.saldoNaChegada) + 140)}`,
    `590,${yFor(Math.max(0, res.saldoNaChegada) + 70)}`,
  ].join(' ');

  return (
    <section
      aria-label="Laboratório interativo de Ponto de Pedido e Estoque de Segurança (Unidade IV)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade IV · Ponto de Pedido (PP) &amp; Estoque Mínimo de Segurança
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            Dente-de-Serra: quando disparar a compra para não faltar mercadoria
          </h3>
        </div>
        <span
          data-testid="dem-u4-status"
          className={
            'rounded-full px-3.5 py-1.5 text-xs font-semibold ' +
            (res.houveRuptura
              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
              : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300')
          }
        >
          {res.houveRuptura
            ? `RUPTURA! Faltaram ${Math.abs(res.saldoNaChegada)} un`
            : `Protegido · Chegou com ${res.saldoNaChegada} un ✓`}
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
        <div className="min-w-0 p-4 sm:p-6 space-y-4">
          <svg viewBox="0 0 620 212" className="w-full" role="img" aria-label="Gráfico dente-de-serra do Ponto de Pedido e Estoque de Segurança">
            {/* Faixa do Estoque de Segurança */}
            <rect x="44" y={yFor(emin)} width="556" height={Math.max(4, zeroY - yFor(emin))} fill="#278d77" fillOpacity="0.14" />
            <line x1="44" y1={zeroY} x2="600" y2={zeroY} stroke="currentColor" strokeOpacity="0.3" />
            {/* Linha do Ponto de Pedido (PP) */}
            <line x1="44" y1={yFor(res.pontoPedido)} x2="600" y2={yFor(res.pontoPedido)} stroke="#d28546" strokeWidth="1.8" strokeDasharray="5 4" />
            <text x="48" y={yFor(res.pontoPedido) + 15} textAnchor="start" fontSize="11" fontWeight="700" fill="#d28546">
              Ponto de Pedido (PP = {res.pontoPedido} un)
            </text>
            <text x="596" y={yFor(emin) - 5} textAnchor="end" fontSize="10.5" fontWeight="700" fill="#278d77">
              Segurança (E.MIN = {emin} un)
            </text>

            {/* Curva dente-de-serra */}
            <polyline fill="none" stroke={res.houveRuptura ? '#e11d48' : '#2a6f97'} strokeWidth="3.5" points={pts} />
            <circle cx="230" cy={yFor(res.pontoPedido)} r="6" fill="#d28546" stroke="#ffffff" strokeWidth="2" />
            <text x="230" y={yFor(res.pontoPedido) - 12} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#d28546">
              Dispara compra!
            </text>
          </svg>

          <div className="grid gap-3 sm:grid-cols-3 text-xs border-t border-border/50 pt-4">
            <div className="rounded-2xl bg-surface-secondary/45 p-3">
              <span className="text-text-muted block">Consumo no Lead Time (CMM × TR)</span>
              <strong className="text-lg font-mono text-text-primary">{res.consumoNoLeadTime} un</strong>
            </div>
            <div className="rounded-2xl bg-surface-secondary/45 p-3">
              <span className="text-text-muted block">Ponto de Pedido (PP)</span>
              <strong data-testid="dem-u4-pp" className="text-lg font-mono text-[#d28546]">{res.pontoPedido} un</strong>
            </div>
            <div className="rounded-2xl bg-surface-secondary/45 p-3">
              <span className="text-text-muted block">Saldo na chegada do caminhão</span>
              <strong className={'text-lg font-mono ' + (res.houveRuptura ? 'text-rose-600 dark:text-rose-300' : 'text-[#278d77] dark:text-[#94dfc8]')}>
                {res.saldoNaChegada} un
              </strong>
            </div>
          </div>
        </div>

        <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 flex flex-col justify-between gap-4 text-xs">
          <div className="space-y-3">
            <label className="block space-y-1">
              <div className="flex justify-between font-medium"><span>Consumo diário (CMM)</span><span className="font-mono font-bold">{consumo} un/dia</span></div>
              <input type="range" min={10} max={40} step={2} value={consumo} onChange={(e) => setConsumo(Number(e.target.value))} className="w-full accent-[#2a6f97]" />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between font-medium"><span>Tempo de Reposição (TR)</span><span className="font-mono font-bold">{tr} dias</span></div>
              <input type="range" min={2} max={8} step={1} value={tr} onChange={(e) => setTr(Number(e.target.value))} className="w-full accent-[#d28546]" />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between font-medium"><span>Estoque Mínimo (Segurança)</span><span className="font-mono font-bold">{emin} un</span></div>
              <input type="range" min={0} max={80} step={5} value={emin} onChange={(e) => setEmin(Number(e.target.value))} className="w-full accent-[#278d77]" />
            </label>

            <div className="border-t border-border/50 pt-3 space-y-2">
              <span className="font-semibold text-text-primary block">Teste de estresse real: atraso do fornecedor</span>
              <div className="grid grid-cols-3 gap-1.5">
                {[0, 1, 2].map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={atraso === d}
                    onClick={() => setAtraso(d)}
                    className={
                      'rounded-xl border py-1.5 font-semibold transition-colors ' +
                      (atraso === d ? 'border-[#143f37] bg-[#143f37] text-white' : 'border-border bg-surface text-text-secondary')
                    }
                  >
                    {d === 0 ? 'No prazo' : `+${d} dia${d > 1 ? 's' : ''}`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => { setConsumo(20); setTr(5); setEmin(30); setAtraso(0); }}
            className="rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-semibold"
          >
            Exemplo da aula (PP = 130 un)
          </button>
        </aside>
      </div>
    </section>
  );
}

/* ============================================================================
 * DEM U6 (dem-mod-6): PEPS vs. Custo Médio vs. UEPS na Prateleira + Lucro/Fisco
 * ============================================================================ */
export function DemU6PepsUepsLab() {
  const [method, setMethod] = useState<StockValuationMethod>('media');
  const [soldQty, setSoldQty] = useState(140);
  const salePrice = 35;

  const peps = calculateStockValuation(100, 20, 120, 22, soldQty, salePrice, 'peps');
  const media = calculateStockValuation(100, 20, 120, 22, soldQty, salePrice, 'media');
  const ueps = calculateStockValuation(100, 20, 120, 22, soldQty, salePrice, 'ueps');
  const active = method === 'peps' ? peps : method === 'ueps' ? ueps : media;

  return (
    <section
      aria-label="Laboratório interativo de PEPS, UEPS e Custo Médio Ponderado (Unidade VI)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade VI · Avaliação de Estoques (PEPS · Custo Médio · UEPS)
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            Veja qual lote sai da prateleira e como isso muda seu Lucro e Imposto
          </h3>
        </div>
        <span
          data-testid="dem-u6-fiscal-badge"
          className={
            'rounded-full px-3.5 py-1.5 text-xs font-semibold ' +
            (active.fiscalAllowedBrazil
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/15 text-rose-700 dark:text-rose-300')
          }
        >
          {active.fiscalAllowedBrazil
            ? 'Aceito pela Receita Federal no Brasil ✓'
            : 'NÃO aceito para IRPJ no Brasil (UEPS)'}
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
        <div className="min-w-0 p-4 sm:p-6 space-y-5">
          {/* Prateleira Visual dos 2 Lotes do PDF (100 un a R$ 20 + 120 un a R$ 22) */}
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { title: 'Lote 1 (03/12 · Mais antigo)', total: 100, price: 20, taken: active.fromLot1, color: '#278d77' },
              { title: 'Lote 2 (10/12 · Mais recente)', total: 120, price: 22, taken: active.fromLot2, color: '#d28546' },
            ].map((lot) => {
              const remain = Math.max(0, lot.total - lot.taken);
              const takenPct = Math.round((lot.taken / lot.total) * 100);
              return (
                <div key={lot.title} className="rounded-2xl bg-surface-secondary/45 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <strong className="text-text-primary">{lot.title}</strong>
                    <span className="font-mono font-bold" style={{ color: lot.color }}>
                      R$ {lot.price},00/un
                    </span>
                  </div>
                  <div className="h-5 w-full overflow-hidden rounded-full bg-surface border border-border/60 flex">
                    <motion.div
                      initial={false}
                      animate={{ width: `${takenPct}%` }}
                      style={{ backgroundColor: lot.color }}
                      className="h-full"
                    />
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 text-[11px] font-mono text-text-secondary">
                    <span>Saiu: <strong>{lot.taken} un</strong></span>
                    <span>Restou: <strong>{remain} un</strong></span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Comparativo imediato dos 3 métodos lado a lado */}
          <div className="overflow-x-auto border-t border-border/50 pt-4">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-border/60 text-text-muted">
                  <th className="py-2 pr-2">Método</th>
                  <th className="py-2 px-2 text-right">CMV (Custo)</th>
                  <th className="py-2 px-2 text-right">Estoque Final</th>
                  <th className="py-2 pl-2 text-right">Lucro Bruto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {[
                  { id: 'peps', label: 'PEPS (FIFO)', d: peps },
                  { id: 'media', label: `Custo Médio (R$ ${media.avgUnitCost.toFixed(2)})`, d: media },
                  { id: 'ueps', label: 'UEPS (LIFO)', d: ueps },
                ].map((row) => (
                  <tr
                    key={row.id}
                    className={method === row.id ? 'bg-[#278d77]/12 font-bold text-text-primary' : 'text-text-secondary'}
                  >
                    <td className="py-2.5 pr-2">{row.label}</td>
                    <td className="py-2.5 px-2 text-right">{fmtBRL(row.d.cmv)}</td>
                    <td className="py-2.5 px-2 text-right">{fmtBRL(row.d.endingStockValue)}</td>
                    <td className="py-2.5 pl-2 text-right text-[#278d77] dark:text-[#94dfc8]">{fmtBRL(row.d.grossProfit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 flex flex-col justify-between gap-4 text-xs">
          <div className="space-y-3.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
              Escolha o critério de baixa
            </div>
            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Critério de avaliação de estoques">
              {([
                { id: 'peps', label: 'PEPS' },
                { id: 'media', label: 'Custo Médio' },
                { id: 'ueps', label: 'UEPS' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={method === opt.id}
                  onClick={() => setMethod(opt.id)}
                  className={
                    'rounded-xl border py-2 font-semibold transition-colors ' +
                    (method === opt.id
                      ? 'border-[#143f37] bg-[#143f37] text-white'
                      : 'border-border bg-surface text-text-secondary hover:text-text-primary')
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <label className="block space-y-1.5">
              <div className="flex justify-between font-medium">
                <span>Quantidade vendida (a R$ 35/un)</span>
                <span className="font-mono font-bold">{soldQty} un</span>
              </div>
              <input type="range" min={20} max={200} step={10} value={soldQty} onChange={(e) => setSoldQty(Number(e.target.value))} className="w-full accent-[#278d77]" />
            </label>

            <p className="border-l-2 border-[#278d77] pl-3 leading-relaxed text-text-secondary">
              {method === 'peps'
                ? 'PEPS baixa primeiro o Lote 1 (R$ 20). Em inflação, gera o menor CMV e o maior Lucro Bruto.'
                : method === 'media'
                  ? `Custo Médio pondera R$ 4.640 ÷ 220 un = R$ ${media.avgUnitCost.toFixed(2)}/un — método mais usado no Brasil.`
                  : 'UEPS baixa primeiro o Lote 2 (R$ 22), elevando o CMV e reduzindo o lucro tributável — por isso é vedado pelo Fisco no Brasil.'}
            </p>
          </div>

          <div className="rounded-xl bg-surface p-3 font-mono border border-border/60 flex justify-between">
            <span>Lucro Bruto ({method === 'media' ? 'Custo Médio' : method.toUpperCase()})</span>
            <strong data-testid="dem-u6-profit" className="text-[#278d77] dark:text-[#94dfc8]">
              {fmtBRL(active.grossProfit)}
            </strong>
          </div>
        </aside>
      </div>
    </section>
  );
}
