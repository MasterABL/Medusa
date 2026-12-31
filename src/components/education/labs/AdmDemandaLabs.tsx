'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { playFeedback } from '@/lib/audioFeedback';
import { LabStageFrame } from './LabStageFrame';
import { InteractiveInventoryLab } from '../InteractiveInventoryLab';
import WarehouseVisualLesson from '../WarehouseVisualLesson';

/* ============================================================================
 * UNIDADE I (dem-mod-1): Giro de Estoque & Cobertura em Dias
 * ============================================================================ */
function GiroEstoqueLab() {
  const [cmvAnual, setCmvAnual] = useState(600); // R$ mil
  const [estoqueMedio, setEstoqueMedio] = useState(100); // R$ mil

  const giro = estoqueMedio > 0 ? cmvAnual / estoqueMedio : 0;
  const coberturaDias = giro > 0 ? Math.round(360 / giro) : 0;
  const spinSeconds = Math.max(1.2, Math.min(10, 12 / Math.max(1, giro)));

  return (
    <LabStageFrame
      badge="Unidade I · Giro de Estoque & Cobertura"
      title="Velocímetro do Capital Parado: CMV ÷ Estoque Médio"
      subtitle="Quanto maior o Giro, menos dias seu dinheiro fica parado na prateleira. Mexa no CMV e no Estoque Médio e veja a engrenagem acelerar."
      mission="Ajuste os controles para atingir um Giro de Estoque de pelo menos 8× ao ano (cobertura ≤ 45 dias)."
      missionDone={giro >= 8}
      accentHex="#71DBD2"
    >
      <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-5 items-center">
        <div className="rounded-2xl bg-[#080E0C] border border-white/10 p-4 flex flex-col items-center justify-center gap-2">
          <svg viewBox="0 0 140 140" className="w-32 h-32">
            <motion.g
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, ease: 'linear', duration: spinSeconds }}
              style={{ transformOrigin: '70px 70px' }}
            >
              <circle cx="70" cy="70" r="52" fill="none" stroke="#71DBD2" strokeWidth="6" strokeDasharray="18 14" opacity="0.85" />
            </motion.g>
            <circle cx="70" cy="70" r="36" fill="#0E1714" stroke="#71DBD2" strokeOpacity="0.4" />
            <text x="70" y="68" textAnchor="middle" fill="#71DBD2" fontSize="20" fontWeight="bold" fontFamily="monospace">
              {giro.toFixed(1)}×
            </text>
            <text x="70" y="84" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
              giros/ano
            </text>
          </svg>
          <span className="text-[11px] font-mono text-amber-300">Cobertura: {coberturaDias} dias</span>
        </div>

        <div className="flex flex-col gap-3 text-[12px]">
          <label className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col gap-1.5">
            <div className="flex justify-between">
              <span className="text-white/80">CMV Anual (Custo das vendas)</span>
              <span className="font-mono font-bold text-medusa-primary">R$ {cmvAnual} mil</span>
            </div>
            <input type="range" min={200} max={1200} step={50} value={cmvAnual} onChange={(e) => setCmvAnual(Number(e.target.value))} className="w-full accent-[#71DBD2] cursor-pointer" />
          </label>
          <label className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col gap-1.5">
            <div className="flex justify-between">
              <span className="text-white/80">Estoque Médio na prateleira</span>
              <span className="font-mono font-bold text-amber-300">R$ {estoqueMedio} mil</span>
            </div>
            <input type="range" min={40} max={300} step={10} value={estoqueMedio} onChange={(e) => setEstoqueMedio(Number(e.target.value))} className="w-full accent-[#FBBF24] cursor-pointer" />
          </label>
          <p className="text-[12px] text-white/75 px-1">
            {coberturaDias <= 45
              ? 'Estoque saudável e ágil: o dinheiro gira rápido e não fica empatado.'
              : 'Alerta de capital empatado: seu estoque está durando muitos dias parado no depósito!'}
          </p>
        </div>
      </div>
    </LabStageFrame>
  );
}

/* ============================================================================
 * UNIDADE II (dem-mod-2): Curvas de Custo de Pedido vs. Carregamento & LEC
 * ============================================================================ */
function CustoTotalLecLab() {
  const [lotSize, setLotSize] = useState(200);
  // Demanda D = 2400 un/ano, Custo pedido Cp = R$ 150, Custo carregamento Cc = R$ 9/un/ano
  // LEC exato = sqrt(2 * 2400 * 150 / 9) = sqrt(80000) ≈ 283 un
  const D = 2400;
  const Cp = 150;
  const Cc = 9;
  const lec = Math.round(Math.sqrt((2 * D * Cp) / Cc));

  const pedidoCost = Math.round((D / lotSize) * Cp);
  const carryCost = Math.round((lotSize / 2) * Cc);
  const totalCost = pedidoCost + carryCost;

  // Gera pontos das 3 curvas para o SVG (Q de 80 a 600)
  const samples = [80, 120, 160, 200, 240, 283, 340, 400, 480, 560, 600];
  const xFor = (q: number) => 45 + ((q - 80) / 520) * 600;
  const yFor = (cost: number) => Math.max(18, Math.min(175, 180 - (cost / 6000) * 155));

  const linePedido = samples.map((q) => `${xFor(q).toFixed(0)},${yFor((D / q) * Cp).toFixed(0)}`).join(' ');
  const lineCarry = samples.map((q) => `${xFor(q).toFixed(0)},${yFor((q / 2) * Cc).toFixed(0)}`).join(' ');
  const lineTotal = samples.map((q) => `${xFor(q).toFixed(0)},${yFor((D / q) * Cp + (q / 2) * Cc).toFixed(0)}`).join(' ');
  const nearLec = Math.abs(lotSize - lec) <= 25;

  return (
    <LabStageFrame
      badge="Unidade II · Curva de Custo Total & Lote Econômico (LEC)"
      title="O trade-off entre Comprar Pouco Toda Hora vs. Estocar Demais"
      subtitle="Arraste o tamanho do Lote de Compra (Q) e encontre o fundo do vale da curva de Custo Total — exatamente onde Pedido e Carregamento se cruzam."
      mission={`Encontre o Lote Econômico de Compra (LEC ≈ ${lec} un) levando o Custo Total ao ponto mínimo!`}
      missionDone={nearLec}
      accentHex="#38BDF8"
    >
      <div className="rounded-2xl bg-[#080E0C] border border-white/10 p-3">
        <svg viewBox="0 0 680 195" className="w-full h-auto block" role="img" aria-label="Gráfico de custos de estoque e LEC">
          <polyline fill="none" stroke="#38BDF8" strokeWidth="2" strokeDasharray="5 4" points={linePedido} />
          <polyline fill="none" stroke="#FBBF24" strokeWidth="2" strokeDasharray="5 4" points={lineCarry} />
          <polyline fill="none" stroke="#71DBD2" strokeWidth="3.2" points={lineTotal} />

          {/* Marcador do Lote atual */}
          <line x1={xFor(lotSize)} y1="16" x2={xFor(lotSize)} y2="180" stroke="#FFFFFF" strokeOpacity="0.28" strokeDasharray="3 3" />
          <circle cx={xFor(lotSize)} cy={yFor(totalCost)} r="6.5" fill={nearLec ? '#34D399' : '#71DBD2'} stroke="#080E0C" strokeWidth="2" />

          <text x="640" y="34" textAnchor="end" fill="#71DBD2" fontSize="10.5" fontFamily="monospace" fontWeight="bold">Custo Total: R$ {totalCost}</text>
          <text x="640" y="50" textAnchor="end" fill="#38BDF8" fontSize="10" fontFamily="monospace">Custo Pedidos: R$ {pedidoCost}</text>
          <text x="640" y="65" textAnchor="end" fill="#FBBF24" fontSize="10" fontFamily="monospace">Carregamento: R$ {carryCost}</text>
        </svg>
      </div>

      <label className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col gap-1.5 text-[12px]">
        <div className="flex justify-between">
          <span>Tamanho do Lote de Compra (Q)</span>
          <span className="font-mono font-bold text-medusa-primary">{lotSize} un {nearLec ? '· Ponto Ótimo LEC!' : ''}</span>
        </div>
        <input type="range" min={80} max={600} step={10} value={lotSize} onChange={(e) => setLotSize(Number(e.target.value))} className="w-full accent-[#71DBD2] cursor-pointer" />
      </label>
    </LabStageFrame>
  );
}

/* ============================================================================
 * UNIDADE III (dem-mod-3): Previsão de Demanda & Suavização Exponencial (α)
 * ============================================================================ */
function SuavizacaoDemandaLab() {
  const [alpha, setAlpha] = useState(0.3);
  const actual = [100, 108, 104, 130, 142, 138, 155];
  const forecast: number[] = [100];
  for (let i = 1; i < actual.length; i++) {
    forecast.push(Math.round(forecast[i - 1] + alpha * (actual[i - 1] - forecast[i - 1])));
  }
  const mad = Math.round(
    actual.reduce((sum, v, i) => sum + Math.abs(v - forecast[i]), 0) / actual.length,
  );

  const xAt = (i: number) => 55 + i * 95;
  const yAt = (v: number) => 170 - ((v - 80) / 90) * 140;

  return (
    <LabStageFrame
      badge="Unidade III · Previsão & Suavização Exponencial"
      title="Controle o peso Alfa (α) e veja a previsão reagir às vendas reais"
      subtitle="Alfa baixo (0.1) deixa a curva calma e ignora ruído; Alfa alto (0.8) corre atrás do último mês muito rápido."
      mission="Ajuste Alfa (α) para deixar o Erro Médio Absoluto (MAD) abaixo de 11 unidades!"
      missionDone={mad <= 11}
      accentHex="#A78BFA"
    >
      <div className="rounded-2xl bg-[#080E0C] border border-white/10 p-3">
        <svg viewBox="0 0 680 190" className="w-full h-auto block" role="img" aria-label="Gráfico demanda real vs suavização exponencial">
          <polyline
            fill="none"
            stroke="#94A3B8"
            strokeWidth="2.5"
            points={actual.map((v, i) => `${xAt(i)},${yAt(v)}`).join(' ')}
          />
          <polyline
            fill="none"
            stroke="#A78BFA"
            strokeWidth="3.2"
            points={forecast.map((v, i) => `${xAt(i)},${yAt(v)}`).join(' ')}
          />
          {actual.map((v, i) => (
            <g key={i}>
              <circle cx={xAt(i)} cy={yAt(v)} r="4" fill="#E2E8F0" />
              <circle cx={xAt(i)} cy={yAt(forecast[i])} r="4.5" fill="#A78BFA" />
              <text x={xAt(i)} y="184" textAnchor="middle" fill="#64748B" fontSize="10" fontFamily="monospace">Mês {i + 1}</text>
            </g>
          ))}
          <text x="645" y="24" textAnchor="end" fill="#E2E8F0" fontSize="10.5" fontFamily="monospace">● Demanda Real</text>
          <text x="645" y="40" textAnchor="end" fill="#C4B5FD" fontSize="10.5" fontFamily="monospace">● Previsão (α={alpha.toFixed(1)}) · MAD: {mad} un</text>
        </svg>
      </div>

      <label className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col gap-1.5 text-[12px]">
        <div className="flex justify-between">
          <span>Constante de Suavização Alfa (α)</span>
          <span className="font-mono font-bold text-violet-300">α = {alpha.toFixed(1)} · Erro MAD: {mad} un</span>
        </div>
        <input type="range" min={0.1} max={0.9} step={0.1} value={alpha} onChange={(e) => setAlpha(Number(e.target.value))} className="w-full accent-[#A78BFA] cursor-pointer" />
      </label>
    </LabStageFrame>
  );
}

/* ============================================================================
 * UNIDADE V (dem-mod-5): Curva ABC & Acuracidade de Inventário Rotativo
 * ============================================================================ */
function CurvaAbcAcuracidadeLab() {
  const [checkedItems, setCheckedItems] = useState<string[]>([]);
  const skus = [
    { id: 'sku-a1', name: 'Bobina Filme Premium (Classe A)', sys: 120, phys: 118, cls: 'A', freq: 'Contagem Semanal' },
    { id: 'sku-a2', name: 'Tinta Especial UV (Classe A)', sys: 85, phys: 85, cls: 'A', freq: 'Contagem Semanal' },
    { id: 'sku-b1', name: 'Caixa Papelão 40cm (Classe B)', sys: 500, phys: 492, cls: 'B', freq: 'Contagem Mensal' },
    { id: 'sku-c1', name: 'Fita Adesiva Comum (Classe C)', sys: 1200, phys: 1200, cls: 'C', freq: 'Contagem Trimestral' },
  ];

  const accuracy = Math.round(((2 + checkedItems.length) / skus.length) * 100);
  const toggleFix = (id: string) => {
    playFeedback('success');
    setCheckedItems((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  return (
    <LabStageFrame
      badge="Unidade V · Inventário Rotativo & Curva ABC"
      title="Audite a Acuracidade do Estoque (Físico × Sistema)"
      subtitle="No Inventário Rotativo você não fecha a fábrica: conta itens Classe A toda semana e corrige divergências antes que virem furo de produção."
      mission="Corrija as 2 divergências (SKU A1 e SKU B1) para levar a Acuracidade do estoque a 100%!"
      missionDone={accuracy === 100}
      accentHex="#34D399"
    >
      <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#080E0C] border border-white/10">
        <span className="text-[12.5px] font-semibold">Índice de Acuracidade do Almoxarifado</span>
        <span className={`text-xl font-mono font-extrabold ${accuracy >= 95 ? 'text-emerald-300' : 'text-amber-300'}`}>
          {accuracy}%
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {skus.map((s) => {
          const isDivergent = s.sys !== s.phys && !checkedItems.includes(s.id);
          return (
            <div key={s.id} className={`p-3.5 rounded-2xl border flex flex-col gap-2 ${isDivergent ? 'bg-rose-500/10 border-rose-500/40' : 'bg-white/[0.04] border-white/10'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-bold text-white">{s.name}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-white/80">{s.freq}</span>
              </div>
              <div className="text-[11.5px] font-mono text-white/75">
                Sistema: {isDivergent ? s.sys : s.phys} un · Físico: {s.phys} un
              </div>
              {isDivergent ? (
                <button
                  type="button"
                  onClick={() => toggleFix(s.id)}
                  className="self-start px-3 py-1 rounded-full bg-medusa-primary text-[#0D1311] text-[11px] font-bold hover:opacity-95"
                >
                  Ajustar divergência ({s.phys - s.sys} un)
                </button>
              ) : (
                <span className="text-[11px] font-mono text-emerald-300">Batido com o físico</span>
              )}
            </div>
          );
        })}
      </div>
    </LabStageFrame>
  );
}

export function AdmDemandaUnitLab({ moduleId }: { moduleId?: string | null }) {
  switch (moduleId) {
    case 'dem-mod-1':
      return <GiroEstoqueLab />;
    case 'dem-mod-2':
      return <CustoTotalLecLab />;
    case 'dem-mod-3':
      return <SuavizacaoDemandaLab />;
    case 'dem-mod-4':
      return <InteractiveInventoryLab initialTab="sawtooth" />;
    case 'dem-mod-5':
      return <WarehouseVisualLesson />;
    case 'dem-mod-6':
      return <InteractiveInventoryLab initialTab="peps" />;
    default:
      return <GiroEstoqueLab />;
  }
}
