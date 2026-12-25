'use client';

import React, { useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';

/**
 * Simulador Visual 60fps — Administração da Produção e Operações (Cruzeiro do Sul Virtual)
 * Linha de montagem SVG animada com peças em movimento, acúmulo visual no gargalo,
 * chave Push (Empurrada / MRP) vs. Pull (Puxada / Kanban-JIT) e Takt Time ao vivo.
 */
export function InteractiveOperationsLab() {
  const [availableMinutes, setAvailableMinutes] = useState(420); // 7h úteis por turno
  const [dailyDemand, setDailyDemand] = useState(70); // unidades/dia
  const [stationA, setStationA] = useState(4.0); // Separação (min/un)
  const [stationB, setStationB] = useState(7.0); // Processamento (min/un)
  const [stationC, setStationC] = useState(4.5); // Expedição (min/un)
  const [systemMode, setSystemMode] = useState<'push' | 'pull'>('push');

  const taktTime = dailyDemand > 0 ? availableMinutes / dailyDemand : 0;
  const stations = [
    { id: 'A', short: 'Separação', name: '1. Separação', cycle: stationA, set: setStationA, x: 110 },
    { id: 'B', short: 'Montagem', name: '2. Montagem', cycle: stationB, set: setStationB, x: 340 },
    { id: 'C', short: 'Expedição', name: '3. Expedição', cycle: stationC, set: setStationC, x: 570 },
  ];

  const bottleneck = stations.reduce((max, s) => (s.cycle > max.cycle ? s : max), stations[0]);
  const maxCapacity = bottleneck.cycle > 0 ? Math.floor(availableMinutes / bottleneck.cycle) : 0;
  const totalWorkContent = stationA + stationB + stationC;
  const lineEfficiency =
    bottleneck.cycle > 0 ? Math.min(100, Math.round((totalWorkContent / (3 * bottleneck.cycle)) * 100)) : 0;
  const meetsDemand = maxCapacity >= dailyDemand;

  // Calcula fila visual (WIP) antes das estações B e C no modo Push vs. controlada no modo Pull
  const wipBeforeB =
    systemMode === 'pull'
      ? Math.min(1, stationB > stationA ? 1 : 0)
      : Math.max(0, Math.min(6, Math.round((stationB - stationA) * 1.4)));
  const wipBeforeC =
    systemMode === 'pull'
      ? Math.min(1, stationC > stationB ? 1 : 0)
      : Math.max(0, Math.min(6, Math.round((stationC - stationB) * 1.4)));

  // Duração da animação das peças na esteira proporcional ao tempo de ciclo
  const beltDurSec = Math.max(1.8, Math.min(6.5, bottleneck.cycle * 0.55));

  return (
    <div
      id="operations-visual-lab"
      className="p-5 sm:p-6 rounded-2xl bg-[#0E1513] border border-medusa-primary/30 text-white shadow-calm flex flex-col gap-5 overflow-hidden"
    >
      {/* CSS keyframes leves a 60fps para esteira e peças */}
      <style>{`
        @keyframes medusaConveyorMove {
          0% { stroke-dashoffset: 24; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes medusaPartFlow {
          0% { transform: translateX(0px); opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { transform: translateX(610px); opacity: 0; }
        }
        .medusa-belt {
          animation: medusaConveyorMove 1.1s linear infinite;
        }
      `}</style>

      {/* Cabeçalho + Seletor Push vs. Pull */}
      <div className="flex items-start justify-between gap-3 flex-wrap border-b border-white/10 pb-3.5">
        <div className="space-y-0.5">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-medusa-primary block">
            Simulador Animado 60fps · Administração da Produção
          </span>
          <h3 className="text-[16px] sm:text-[17px] font-bold text-white">
            Linha de Produção, Gargalo, Takt Time &amp; Push vs. Pull
          </h3>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center p-0.5 rounded-xl bg-white/[0.06] border border-white/10">
            <button
              type="button"
              onClick={() => {
                setSystemMode('push');
                playFeedback('toggle');
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold transition-colors ${
                systemMode === 'push' ? 'bg-amber-400 text-[#1C2420]' : 'text-white/70 hover:text-white'
              }`}
            >
              Empurrada (Push)
            </button>
            <button
              type="button"
              onClick={() => {
                setSystemMode('pull');
                playFeedback('toggle');
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold transition-colors ${
                systemMode === 'pull' ? 'bg-medusa-primary text-[#1C2420]' : 'text-white/70 hover:text-white'
              }`}
            >
              Puxada (Kanban)
            </button>
          </div>

          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold border whitespace-nowrap ${
              meetsDemand
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : 'bg-rose-500/15 text-rose-300 border-rose-500/40'
            }`}
          >
            {meetsDemand ? 'Atende a demanda ✓' : `Déficit: −${dailyDemand - maxCapacity} un/dia`}
          </span>
        </div>
      </div>

      {/* Linha de Montagem SVG Animada */}
      <div className="w-full rounded-xl bg-[#09100E] border border-white/10 overflow-hidden p-2">
        <svg viewBox="0 0 720 170" className="w-full h-auto block" role="img" aria-label="Linha de produção animada com gargalo e estoque em processo">
          {/* Esteira animada */}
          <line x1="35" y1="108" x2="685" y2="108" stroke="#1E2B26" strokeWidth="10" strokeLinecap="round" />
          <line
            x1="35"
            y1="108"
            x2="685"
            y2="108"
            stroke="#71DBD2"
            strokeWidth="2.5"
            strokeDasharray="8 16"
            className="medusa-belt"
            opacity="0.7"
          />

          {/* Peças fluindo ao longo da esteira */}
          {[0, 1, 2, 3].map((idx) => (
            <g
              key={idx}
              style={{
                animation: `medusaPartFlow ${beltDurSec}s linear infinite`,
                animationDelay: `${(idx * beltDurSec) / 4}s`,
              }}
            >
              <rect x="40" y="92" width="18" height="14" rx="3" fill="#71DBD2" stroke="#0E1513" strokeWidth="1.5" />
            </g>
          ))}

          {/* Fila visual de Estoque em Processo (WIP) antes de B */}
          {wipBeforeB > 0 && (
            <g>
              {Array.from({ length: wipBeforeB }).map((_, i) => (
                <rect
                  key={`wipB-${i}`}
                  x={226 + (i % 3) * 20}
                  y={86 - Math.floor(i / 3) * 16}
                  width="16"
                  height="13"
                  rx="2.5"
                  fill="#F59E0B"
                  stroke="#0E1513"
                  strokeWidth="1.2"
                />
              ))}
              <text x="255" y="54" textAnchor="middle" fill="#FBBF24" fontSize="10" fontFamily="monospace" fontWeight="bold">
                FILA WIP ({wipBeforeB})
              </text>
            </g>
          )}

          {/* Fila visual de Estoque em Processo (WIP) antes de C */}
          {wipBeforeC > 0 && (
            <g>
              {Array.from({ length: wipBeforeC }).map((_, i) => (
                <rect
                  key={`wipC-${i}`}
                  x={456 + (i % 3) * 20}
                  y={86 - Math.floor(i / 3) * 16}
                  width="16"
                  height="13"
                  rx="2.5"
                  fill="#F59E0B"
                  stroke="#0E1513"
                  strokeWidth="1.2"
                />
              ))}
              <text x="485" y="54" textAnchor="middle" fill="#FBBF24" fontSize="10" fontFamily="monospace" fontWeight="bold">
                FILA WIP ({wipBeforeC})
              </text>
            </g>
          )}

          {/* As 3 Estações de Trabalho */}
          {stations.map((s) => {
            const isBnk = s.id === bottleneck.id;
            const overTakt = s.cycle > taktTime;
            return (
              <g key={s.id}>
                <rect
                  x={s.x - 52}
                  y="62"
                  width="104"
                  height="68"
                  rx="12"
                  fill={isBnk ? '#2A141A' : '#14211D'}
                  stroke={isBnk ? '#FB7185' : overTakt ? '#FBBF24' : '#71DBD2'}
                  strokeWidth={isBnk ? '2.2' : '1.4'}
                />
                <text x={s.x} y="84" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="bold">
                  {s.short}
                </text>
                <text x={s.x} y="102" textAnchor="middle" fill={isBnk ? '#FDA4AF' : '#71DBD2'} fontSize="12" fontFamily="monospace" fontWeight="bold">
                  {s.cycle.toFixed(1)} min/un
                </text>
                <text x={s.x} y="120" textAnchor="middle" fill={isBnk ? '#FB7185' : '#94A3B8'} fontSize="9.5" fontFamily="monospace">
                  {isBnk ? '⚠ GARGALO' : overTakt ? 'Acima Takt' : 'Ritmo OK'}
                </text>
              </g>
            );
          })}

          {/* Etiqueta de Entrada e Saída */}
          <text x="35" y="148" fill="#94A3B8" fontSize="10" fontFamily="monospace">
            INSUMOS →
          </text>
          <text x="685" y="148" textAnchor="end" fill="#71DBD2" fontSize="10.5" fontFamily="monospace" fontWeight="bold">
            SAÍDA REAL: {maxCapacity} un/dia
          </text>
        </svg>
        <p className="text-[11px] text-white/65 px-2 pb-1">
          {systemMode === 'push'
            ? 'No modo Empurrado (Push), estações rápidas antes do gargalo continuam produzindo e geram filas de estoque intermediário (WIP em amarelo).'
            : 'No modo Puxado (Kanban/JIT), o cartão de reposição limita o ritmo ao gargalo — eliminando pilhas de estoque parado.'}
        </p>
      </div>

      {/* KPIs ao vivo */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
          <span className="text-[10px] font-mono uppercase text-white/55 block">Takt Time</span>
          <span className="text-lg font-bold font-mono text-medusa-primary tabular-nums">{taktTime.toFixed(1)} min</span>
          <span className="text-[10px] text-white/50 block">ritmo exigido/un</span>
        </div>
        <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
          <span className="text-[10px] font-mono uppercase text-white/55 block">Gargalo</span>
          <span className="text-lg font-bold text-rose-400 truncate block">{bottleneck.short}</span>
          <span className="text-[10px] font-mono text-white/50 block">{bottleneck.cycle.toFixed(1)} min/un</span>
        </div>
        <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
          <span className="text-[10px] font-mono uppercase text-white/55 block">Capacidade Real</span>
          <span className="text-lg font-bold font-mono text-white tabular-nums">{maxCapacity} un</span>
          <span className="text-[10px] text-white/50 block">meta: {dailyDemand} un/dia</span>
        </div>
        <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
          <span className="text-[10px] font-mono uppercase text-white/55 block">Eficiência Linha</span>
          <span className="text-lg font-bold font-mono text-white tabular-nums">{lineEfficiency}%</span>
          <span className="text-[10px] text-white/50 block">balanceamento</span>
        </div>
      </div>

      {/* Sliders das 3 estações + barra vs Takt Time */}
      <div className="space-y-3 p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
        {stations.map((s) => {
          const isBnk = s.id === bottleneck.id;
          const overTakt = s.cycle > taktTime;
          const widthPct = Math.min(100, (s.cycle / 12) * 100);
          const taktPct = Math.min(100, (taktTime / 12) * 100);
          return (
            <div key={s.id} className="space-y-1">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-medium text-white flex items-center gap-1.5">
                  <span>{s.name}</span>
                  {isBnk && (
                    <span className="text-[9.5px] font-mono uppercase px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
                      Gargalo
                    </span>
                  )}
                </span>
                <span className="font-mono text-[11.5px] text-white/80 tabular-nums">{s.cycle.toFixed(1)} min/un</span>
              </div>
              <div className="relative h-2.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    overTakt ? 'bg-rose-400' : 'bg-medusa-primary'
                  }`}
                  style={{ width: `${widthPct}%` }}
                />
                <div
                  title={`Takt Time: ${taktTime.toFixed(1)} min`}
                  style={{ left: `${taktPct}%` }}
                  className="absolute top-0 bottom-0 w-0.5 bg-amber-300"
                />
              </div>
              <input
                type="range"
                min={1}
                max={12}
                step={0.5}
                value={s.cycle}
                onChange={(e) => s.set(Number(e.target.value))}
                aria-label={`Tempo de ciclo ${s.name}`}
                className="w-full accent-[#71DBD2] h-1 cursor-pointer"
              />
            </div>
          );
        })}
      </div>

      {/* Turno e Demanda */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
        <label className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1.5">
          <div className="flex justify-between">
            <span className="text-white/75">Tempo disponível/dia</span>
            <span className="font-mono font-semibold text-white">{availableMinutes} min</span>
          </div>
          <input
            type="range"
            min={180}
            max={600}
            step={30}
            value={availableMinutes}
            onChange={(e) => setAvailableMinutes(Number(e.target.value))}
            className="w-full accent-[#71DBD2] cursor-pointer"
          />
        </label>
        <label className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1.5">
          <div className="flex justify-between">
            <span className="text-white/75">Demanda diária</span>
            <span className="font-mono font-semibold text-white">{dailyDemand} un</span>
          </div>
          <input
            type="range"
            min={20}
            max={140}
            step={5}
            value={dailyDemand}
            onChange={(e) => setDailyDemand(Number(e.target.value))}
            className="w-full accent-[#71DBD2] cursor-pointer"
          />
        </label>
      </div>
    </div>
  );
}
