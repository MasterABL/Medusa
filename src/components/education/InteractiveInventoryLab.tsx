'use client';

import React, { useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';

/**
 * Simulador Visual 60fps — Gestão da Demanda e dos Estoques (Cruzeiro do Sul Virtual)
 * Aba 1: Gráfico Dente de Serra (Ponto de Pedido, Estoque Mínimo e Ruptura ao vivo)
 * Aba 2: Avaliação de Estoques PEPS vs. UEPS vs. Custo Médio com lotes animados
 */
export function InteractiveInventoryLab({ initialTab = 'sawtooth' }: { initialTab?: 'sawtooth' | 'peps' }) {
  const [tab, setTab] = useState<'sawtooth' | 'peps'>(initialTab);

  // --- Estado Dente de Serra ---
  const [dailyDemand, setDailyDemand] = useState(12); // un/dia
  const [leadTime, setLeadTime] = useState(5); // dias de entrega
  const [safetyStock, setSafetyStock] = useState(30); // Estoque mínimo (segurança)
  const orderLot = 120; // Lote de reposição
  const [supplierDelay, setSupplierDelay] = useState(0); // atraso extra em dias

  const reorderPoint = dailyDemand * leadTime + safetyStock; // PP = (C × TR) + Emín
  const maxStock = safetyStock + orderLot;
  const consumedDuringWait = dailyDemand * (leadTime + supplierDelay);
  const stockAtArrival = reorderPoint - consumedDuringWait;
  const hasRupture = stockAtArrival < 0;

  // Coordenadas SVG do gráfico dente de serra (2 ciclos completos)
  const chartMaxY = Math.max(220, maxStock + 20);
  const yFor = (val: number) => {
    const clamped = Math.max(-20, Math.min(chartMaxY, val));
    return 175 - ((clamped + 20) / (chartMaxY + 20)) * 150;
  };
  const yZero = yFor(0);
  const ySafety = yFor(safetyStock);
  const yPP = yFor(reorderPoint);
  const yMax = yFor(maxStock);
  const yArrival = yFor(stockAtArrival);

  // --- Estado PEPS / UEPS / Custo Médio ---
  const lots = [
    { id: 1, label: 'Lote 1 (Jan)', qty: 30, unitCost: 10 },
    { id: 2, label: 'Lote 2 (Fev)', qty: 30, unitCost: 15 },
    { id: 3, label: 'Lote 3 (Mar)', qty: 30, unitCost: 22 },
  ];
  const [soldQty, setSoldQty] = useState(45);
  const salePrice = 30;
  const totalQty = 90;
  const totalCostAll = lots.reduce((s, l) => s + l.qty * l.unitCost, 0); // 300 + 450 + 660 = 1410
  const revenue = soldQty * salePrice;

  // Cálculo PEPS (First In First Out)
  let remPeps = soldQty;
  let cmvPeps = 0;
  const pepsUsed = lots.map((l) => {
    const take = Math.min(l.qty, remPeps);
    remPeps -= take;
    cmvPeps += take * l.unitCost;
    return take;
  });

  // Cálculo UEPS (Last In First Out)
  let remUeps = soldQty;
  let cmvUeps = 0;
  const uepsUsedRev = [...lots].reverse().map((l) => {
    const take = Math.min(l.qty, remUeps);
    remUeps -= take;
    cmvUeps += take * l.unitCost;
    return take;
  });
  const uepsUsed = [...uepsUsedRev].reverse();

  // Cálculo Custo Médio Ponderado
  const avgUnitCost = totalCostAll / totalQty;
  const cmvMedia = Math.round(soldQty * avgUnitCost);

  const profitPeps = revenue - cmvPeps;
  const profitMedia = revenue - cmvMedia;
  const profitUeps = revenue - cmvUeps;

  return (
    <div
      id="inventory-visual-lab"
      className="p-5 sm:p-6 rounded-2xl bg-[#0E1513] border border-medusa-primary/30 text-white shadow-calm flex flex-col gap-5 overflow-hidden"
    >
      <div className="flex items-start justify-between gap-3 flex-wrap border-b border-white/10 pb-3.5">
        <div className="space-y-0.5">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-medusa-primary block">
            Simulador Visual · Gestão da Demanda e Estoques
          </span>
          <h3 className="text-[16px] sm:text-[17px] font-bold text-white">
            {tab === 'sawtooth'
              ? 'Gráfico Dente de Serra: Ponto de Pedido (PP) & Ruptura'
              : 'Avaliação de Estoques: PEPS vs. Custo Médio vs. UEPS'}
          </h3>
        </div>

        <div className="flex items-center p-0.5 rounded-xl bg-white/[0.06] border border-white/10">
          <button
            type="button"
            onClick={() => {
              setTab('sawtooth');
              playFeedback('toggle');
            }}
            className={`px-3 py-1 rounded-lg text-[11px] font-mono font-semibold transition-colors ${
              tab === 'sawtooth' ? 'bg-medusa-primary text-[#1C2420]' : 'text-white/70 hover:text-white'
            }`}
          >
            Dente de Serra (PP)
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('peps');
              playFeedback('toggle');
            }}
            className={`px-3 py-1 rounded-lg text-[11px] font-mono font-semibold transition-colors ${
              tab === 'peps' ? 'bg-medusa-primary text-[#1C2420]' : 'text-white/70 hover:text-white'
            }`}
          >
            PEPS vs. UEPS
          </button>
        </div>
      </div>

      {tab === 'sawtooth' ? (
        <>
          {/* Gráfico Dente de Serra SVG */}
          <div className="w-full rounded-xl bg-[#09100E] border border-white/10 p-3">
            <svg viewBox="0 0 700 205" className="w-full h-auto block" role="img" aria-label="Gráfico dente de serra de estoque">
              {/* Zona de Ruptura abaixo de zero */}
              <rect x="45" y={yZero} width="630" height={195 - yZero} fill="#F43F5E" opacity="0.16" />

              {/* Linha Zero */}
              <line x1="45" y1={yZero} x2="675" y2={yZero} stroke="#F43F5E" strokeWidth="1.2" opacity="0.7" />
              <text x="10" y={yZero + 4} fill="#FDA4AF" fontSize="10" fontFamily="monospace">
                0 un
              </text>

              {/* Estoque Mínimo (Segurança) */}
              <line x1="45" y1={ySafety} x2="675" y2={ySafety} stroke="#FBBF24" strokeWidth="1.4" strokeDasharray="5 5" />
              <text x="672" y={ySafety - 5} textAnchor="end" fill="#FBBF24" fontSize="10" fontFamily="monospace">
                Est. Mínimo ({safetyStock} un)
              </text>

              {/* Ponto de Pedido (PP) */}
              <line x1="45" y1={yPP} x2="675" y2={yPP} stroke="#38BDF8" strokeWidth="1.4" strokeDasharray="6 4" />
              <text x="672" y={yPP - 5} textAnchor="end" fill="#7DD3FC" fontSize="10" fontFamily="monospace">
                Ponto de Pedido PP ({reorderPoint} un)
              </text>

              {/* Traço Dente de Serra — Ciclo 1 normal + Ciclo 2 com possível atraso do fornecedor */}
              <polyline
                fill="none"
                stroke={hasRupture ? '#FB7185' : '#71DBD2'}
                strokeWidth="3"
                strokeLinejoin="round"
                points={`50,${yMax} 230,${yPP} 320,${ySafety} 320,${yMax} 500,${yPP} 620,${yArrival} 620,${Math.min(yMax, yFor(Math.max(0, stockAtArrival) + orderLot))}`}
              />

              {/* Bolinhas marcando o momento de disparar o pedido */}
              <circle cx="230" cy={yPP} r="5.5" fill="#38BDF8" stroke="#09100E" strokeWidth="2" />
              <circle cx="500" cy={yPP} r="5.5" fill="#38BDF8" stroke="#09100E" strokeWidth="2" />
              <circle cx="620" cy={yArrival} r="6" fill={hasRupture ? '#F43F5E' : '#34D399'} stroke="#09100E" strokeWidth="2" />

              <text x="230" y={yPP - 10} textAnchor="middle" fill="#7DD3FC" fontSize="9.5" fontFamily="monospace">
                Dispara pedido!
              </text>
              <text x="580" y="20" textAnchor="end" fill={hasRupture ? '#FDA4AF' : '#A7F3D0'} fontSize="11" fontFamily="monospace" fontWeight="bold">
                {hasRupture
                  ? `⚠ RUPTURA! Faltaram ${Math.abs(stockAtArrival)} un no atraso`
                  : `✓ Chegou com ${stockAtArrival} un de folga (sem ruptura)`}
              </text>
            </svg>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
              <span className="text-[10px] font-mono uppercase text-white/55 block">Ponto de Pedido</span>
              <span className="text-lg font-bold font-mono text-sky-300 tabular-nums">{reorderPoint} un</span>
              <span className="text-[10px] text-white/50 block">C×TR + Emín</span>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
              <span className="text-[10px] font-mono uppercase text-white/55 block">Estoque Máximo</span>
              <span className="text-lg font-bold font-mono text-white tabular-nums">{maxStock} un</span>
              <span className="text-[10px] text-white/50 block">Emín + Lote</span>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
              <span className="text-[10px] font-mono uppercase text-white/55 block">Consumo na Espera</span>
              <span className="text-lg font-bold font-mono text-amber-300 tabular-nums">{consumedDuringWait} un</span>
              <span className="text-[10px] text-white/50 block">{leadTime + supplierDelay} dias totais</span>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
              <span className="text-[10px] font-mono uppercase text-white/55 block">Saldo na Chegada</span>
              <span className={`text-lg font-bold font-mono tabular-nums ${hasRupture ? 'text-rose-400' : 'text-emerald-300'}`}>
                {stockAtArrival} un
              </span>
              <span className="text-[10px] text-white/50 block">{hasRupture ? 'Falta de produto!' : 'Protegido'}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
            <label className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
              <div className="flex justify-between">
                <span className="text-white/75">Demanda diária (C)</span>
                <span className="font-mono font-semibold">{dailyDemand} un/dia</span>
              </div>
              <input type="range" min={5} max={25} value={dailyDemand} onChange={(e) => setDailyDemand(Number(e.target.value))} className="w-full accent-[#71DBD2] cursor-pointer" />
            </label>
            <label className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
              <div className="flex justify-between">
                <span className="text-white/75">Lead Time fornecedor (TR)</span>
                <span className="font-mono font-semibold">{leadTime} dias</span>
              </div>
              <input type="range" min={2} max={10} value={leadTime} onChange={(e) => setLeadTime(Number(e.target.value))} className="w-full accent-[#71DBD2] cursor-pointer" />
            </label>
            <label className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
              <div className="flex justify-between">
                <span className="text-white/75">Estoque Mínimo (Segurança)</span>
                <span className="font-mono font-semibold">{safetyStock} un</span>
              </div>
              <input type="range" min={0} max={80} step={5} value={safetyStock} onChange={(e) => setSafetyStock(Number(e.target.value))} className="w-full accent-[#FBBF24] cursor-pointer" />
            </label>
            <label className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
              <div className="flex justify-between">
                <span className="text-white/75">Simular atraso do fornecedor!</span>
                <span className={`font-mono font-semibold ${supplierDelay > 0 ? 'text-rose-300' : 'text-white'}`}>+{supplierDelay} dias</span>
              </div>
              <input type="range" min={0} max={6} value={supplierDelay} onChange={(e) => setSupplierDelay(Number(e.target.value))} className="w-full accent-[#FB7185] cursor-pointer" />
            </label>
          </div>
        </>
      ) : (
        <>
          {/* Simulador Visual PEPS vs UEPS vs Custo Médio */}
          <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-2">
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="font-semibold text-white">Quantas unidades você vendeu a R$ {salePrice},00 cada?</span>
              <span className="font-mono font-bold text-medusa-primary">
                {soldQty} un · Receita R$ {revenue.toLocaleString('pt-BR')}
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={85}
              step={5}
              value={soldQty}
              onChange={(e) => setSoldQty(Number(e.target.value))}
              className="w-full accent-[#71DBD2] cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* PEPS */}
            <div className="p-4 rounded-xl bg-[#09100E] border border-emerald-500/35 flex flex-col gap-3">
              <div>
                <span className="text-[10px] font-mono uppercase text-emerald-300 font-bold">PEPS (FIFO) · Aceito no BR</span>
                <p className="text-[11px] text-white/60">Saem primeiro os lotes mais antigos (mais baratos na inflação).</p>
              </div>
              <div className="flex flex-col gap-1.5">
                {lots.map((l, idx) => (
                  <div key={l.id} className="text-[11px] font-mono flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/10">
                    <span>{l.label} (R${l.unitCost})</span>
                    <span className={pepsUsed[idx] > 0 ? 'text-emerald-300 font-bold' : 'text-white/40'}>
                      -{pepsUsed[idx]} / {l.qty} un
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-white/10 text-[12px] space-y-1 font-mono">
                <div className="flex justify-between"><span className="text-white/60">CMV:</span><span>R$ {cmvPeps}</span></div>
                <div className="flex justify-between"><span className="text-white/60">Estoque Final:</span><span>R$ {totalCostAll - cmvPeps}</span></div>
                <div className="flex justify-between font-bold text-emerald-300"><span>Lucro Bruto:</span><span>R$ {profitPeps}</span></div>
              </div>
            </div>

            {/* Custo Médio */}
            <div className="p-4 rounded-xl bg-[#09100E] border border-medusa-primary/35 flex flex-col gap-3">
              <div>
                <span className="text-[10px] font-mono uppercase text-medusa-primary font-bold">Custo Médio · Aceito no BR</span>
                <p className="text-[11px] text-white/60">Mistura todos os lotes num preço médio (R$ {avgUnitCost.toFixed(2)}/un).</p>
              </div>
              <div className="flex-1 flex items-center justify-center p-3 rounded-lg bg-medusa-primary/10 border border-medusa-primary/25 text-center">
                <div>
                  <span className="text-[10px] font-mono uppercase text-white/60 block">Custo Unitário Médio</span>
                  <span className="text-xl font-bold font-mono text-medusa-primary">R$ {avgUnitCost.toFixed(2)}</span>
                </div>
              </div>
              <div className="pt-2 border-t border-white/10 text-[12px] space-y-1 font-mono">
                <div className="flex justify-between"><span className="text-white/60">CMV:</span><span>R$ {cmvMedia}</span></div>
                <div className="flex justify-between"><span className="text-white/60">Estoque Final:</span><span>R$ {totalCostAll - cmvMedia}</span></div>
                <div className="flex justify-between font-bold text-medusa-primary"><span>Lucro Bruto:</span><span>R$ {profitMedia}</span></div>
              </div>
            </div>

            {/* UEPS */}
            <div className="p-4 rounded-xl bg-[#09100E] border border-amber-500/35 flex flex-col gap-3">
              <div>
                <span className="text-[10px] font-mono uppercase text-amber-300 font-bold">UEPS (LIFO) · Proibido IR BR</span>
                <p className="text-[11px] text-white/60">Saem primeiro os lotes mais novos (mais caros → lucro menor).</p>
              </div>
              <div className="flex flex-col gap-1.5">
                {lots.map((l, idx) => (
                  <div key={l.id} className="text-[11px] font-mono flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/10">
                    <span>{l.label} (R${l.unitCost})</span>
                    <span className={uepsUsed[idx] > 0 ? 'text-amber-300 font-bold' : 'text-white/40'}>
                      -{uepsUsed[idx]} / {l.qty} un
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-white/10 text-[12px] space-y-1 font-mono">
                <div className="flex justify-between"><span className="text-white/60">CMV:</span><span>R$ {cmvUeps}</span></div>
                <div className="flex justify-between"><span className="text-white/60">Estoque Final:</span><span>R$ {totalCostAll - cmvUeps}</span></div>
                <div className="flex justify-between font-bold text-amber-300"><span>Lucro Bruto:</span><span>R$ {profitUeps}</span></div>
              </div>
            </div>
          </div>

          <p className="text-[11.5px] text-white/75 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3.5 py-2">
            <strong>Por que a Receita Federal proíbe UEPS no Brasil?</strong> Veja acima: na inflação, o UEPS gera CMV maior (R$ {cmvUeps}) e Lucro Bruto menor (R$ {profitUeps} vs. R$ {profitPeps} no PEPS), reduzindo o Imposto de Renda a pagar!
          </p>
        </>
      )}
    </div>
  );
}
