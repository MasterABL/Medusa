'use client';

import React, { useState } from 'react';

/**
 * Simulador Interativo de Capacidade Produtiva, Gargalo e Takt Time
 * (Administração da Produção e Operações — Cruzeiro do Sul Virtual)
 */
export function InteractiveOperationsLab() {
  const [availableMinutes, setAvailableMinutes] = useState(420); // 7h úteis por turno
  const [dailyDemand, setDailyDemand] = useState(70); // unidades/dia
  const [stationA, setStationA] = useState(4.5); // Separação / Preparação (min/un)
  const [stationB, setStationB] = useState(6.5); // Montagem / Processamento (min/un)
  const [stationC, setStationC] = useState(4.0); // Conferência / Expedição (min/un)

  const taktTime = dailyDemand > 0 ? availableMinutes / dailyDemand : 0;
  const stations = [
    { id: 'A', name: '1. Separação', cycle: stationA, set: setStationA },
    { id: 'B', name: '2. Processamento', cycle: stationB, set: setStationB },
    { id: 'C', name: '3. Expedição', cycle: stationC, set: setStationC },
  ];

  const bottleneck = stations.reduce((max, s) => (s.cycle > max.cycle ? s : max), stations[0]);
  const maxCapacity = bottleneck.cycle > 0 ? Math.floor(availableMinutes / bottleneck.cycle) : 0;
  const totalWorkContent = stationA + stationB + stationC;
  const lineEfficiency = bottleneck.cycle > 0 ? Math.min(100, Math.round((totalWorkContent / (3 * bottleneck.cycle)) * 100)) : 0;
  const meetsDemand = maxCapacity >= dailyDemand;

  return (
    <div className="p-5 rounded-2xl bg-surface-secondary/50 border border-border/70 flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-medusa-primary">
            Laboratório Prático · PCP &amp; Gargalos
          </span>
          <h3 className="text-[15px] font-bold text-text-primary mt-0.5">
            Simulador de Takt Time e Gargalo de Produção
          </h3>
          <p className="text-[12px] text-text-secondary mt-0.5">
            Ajuste a demanda e o tempo de ciclo de cada etapa para ver o gargalo ditar a capacidade real da operação.
          </p>
        </div>
        <span
          className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold border ${
            meetsDemand
              ? 'bg-medusa-support/15 text-[#1B502C] dark:text-medusa-support border-medusa-support/40'
              : 'bg-rose-500/15 text-rose-500 border-rose-500/40'
          }`}
        >
          {meetsDemand ? 'Atende a demanda' : `Déficit de ${dailyDemand - maxCapacity} un/dia`}
        </span>
      </div>

      {/* KPIs ao vivo */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-3 rounded-xl bg-surface border border-border/60">
          <span className="text-[10px] font-mono uppercase text-text-muted block">Takt Time</span>
          <span className="text-lg font-bold font-mono text-medusa-primary tabular-nums">
            {taktTime.toFixed(1)} min
          </span>
          <span className="text-[10px] text-text-muted block">ritmo exigido/un</span>
        </div>
        <div className="p-3 rounded-xl bg-surface border border-border/60">
          <span className="text-[10px] font-mono uppercase text-text-muted block">Gargalo</span>
          <span className="text-lg font-bold text-rose-400 truncate block">{bottleneck.name.split('. ')[1]}</span>
          <span className="text-[10px] font-mono text-text-muted block">{bottleneck.cycle.toFixed(1)} min/un</span>
        </div>
        <div className="p-3 rounded-xl bg-surface border border-border/60">
          <span className="text-[10px] font-mono uppercase text-text-muted block">Capacidade Real</span>
          <span className="text-lg font-bold font-mono text-text-primary tabular-nums">{maxCapacity} un</span>
          <span className="text-[10px] text-text-muted block">meta: {dailyDemand} un/dia</span>
        </div>
        <div className="p-3 rounded-xl bg-surface border border-border/60">
          <span className="text-[10px] font-mono uppercase text-text-muted block">Eficiência Linha</span>
          <span className="text-lg font-bold font-mono text-text-primary tabular-nums">{lineEfficiency}%</span>
          <span className="text-[10px] text-text-muted block">balanceamento</span>
        </div>
      </div>

      {/* Gráfico de barras das estações vs linha de Takt Time */}
      <div className="space-y-2.5 p-3.5 rounded-xl bg-surface border border-border/60">
        <div className="flex items-center justify-between text-[11px] font-mono text-text-muted">
          <span>Tempo de ciclo por etapa vs. Takt Time ({taktTime.toFixed(1)} min)</span>
          <span>Máx: 12 min</span>
        </div>
        {stations.map((s) => {
          const isBottleneck = s.id === bottleneck.id;
          const overTakt = s.cycle > taktTime;
          const widthPct = Math.min(100, (s.cycle / 12) * 100);
          const taktPct = Math.min(100, (taktTime / 12) * 100);
          return (
            <div key={s.id} className="space-y-1">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-medium text-text-primary flex items-center gap-1.5">
                  <span>{s.name}</span>
                  {isBottleneck && (
                    <span className="text-[9.5px] font-mono uppercase px-1.5 py-0.2 rounded bg-rose-500/15 text-rose-400 border border-rose-500/35">
                      Gargalo
                    </span>
                  )}
                </span>
                <span className="font-mono text-[11.5px] text-text-secondary tabular-nums">
                  {s.cycle.toFixed(1)} min/un
                </span>
              </div>
              <div className="relative h-3 rounded-full bg-surface-secondary overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    overTakt ? 'bg-rose-500/80' : 'bg-medusa-primary'
                  }`}
                  style={{ width: `${widthPct}%` }}
                />
                <div
                  title={`Takt Time: ${taktTime.toFixed(1)} min`}
                  style={{ left: `${taktPct}%` }}
                  className="absolute top-0 bottom-0 w-0.5 bg-amber-400"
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
                className="w-full accent-medusa-primary h-1"
              />
            </div>
          );
        })}
      </div>

      {/* Controles de Turno e Demanda */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
        <label className="p-3 rounded-xl bg-surface border border-border/60 flex flex-col gap-1.5">
          <div className="flex justify-between">
            <span className="text-text-secondary">Tempo disponível/dia</span>
            <span className="font-mono font-semibold text-text-primary">{availableMinutes} min</span>
          </div>
          <input
            type="range"
            min={180}
            max={600}
            step={30}
            value={availableMinutes}
            onChange={(e) => setAvailableMinutes(Number(e.target.value))}
            className="w-full accent-medusa-primary"
          />
        </label>
        <label className="p-3 rounded-xl bg-surface border border-border/60 flex flex-col gap-1.5">
          <div className="flex justify-between">
            <span className="text-text-secondary">Demanda diária</span>
            <span className="font-mono font-semibold text-text-primary">{dailyDemand} un</span>
          </div>
          <input
            type="range"
            min={20}
            max={140}
            step={5}
            value={dailyDemand}
            onChange={(e) => setDailyDemand(Number(e.target.value))}
            className="w-full accent-medusa-primary"
          />
        </label>
      </div>
    </div>
  );
}
