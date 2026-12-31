'use client';

import { useState } from 'react';

export default function EnemCircuitLab() {
  const [voltage, setVoltage] = useState(12);
  const [secondResistance, setSecondResistance] = useState(12);
  const [parallel, setParallel] = useState(false);
  const [closed, setClosed] = useState(true);
  const resistance = parallel ? 6 * secondResistance / (6 + secondResistance) : 6 + secondResistance;
  const current = closed ? voltage / resistance : 0;
  const firstCurrent = parallel && closed ? voltage / 6 : current;
  const secondCurrent = parallel && closed ? voltage / secondResistance : current;
  const power = voltage * current;
  const format = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const wire = closed ? '#63dbc5' : '#a9b6cf';

  return (
    <section className="grid gap-6 rounded-2xl bg-[#121a2d] p-4 text-white sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(220px,300px)]" aria-labelledby="enem-circuit-title">
      <div className="min-w-0">
        <h2 id="enem-circuit-title" className="text-xl font-semibold">Bancada de circuitos</h2>
        <p className="mt-2 text-sm text-slate-200">Compare a corrente de dois resistores em série e em paralelo usando uma fonte ideal.</p>
        <svg viewBox="0 0 420 250" className="mt-3 w-full" role="img" aria-label={`Circuito ${closed ? 'fechado' : 'aberto'} em ${parallel ? 'paralelo' : 'série'}. Corrente total ${format(current)} ampères.`}>
          <g fill="none" stroke={wire} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M45 112 V50 H112 M155 50 H195 M45 138 V218 H375 V50 H320" />
            <path d={closed ? 'M112 50 H155' : 'M112 50 L151 28'} />
            <path d="M28 112 H62 M35 138 H55" />
            {parallel && <path d="M195 50 V155 H227 M290 155 H320 V50 M195 50 H227 M290 50 H320" />}
            {parallel ? (
              <>
                <path d="M227 50 l7 -9 9 18 9 -18 9 18 9 -18 9 18 11 -9" />
                <path d="M227 155 l7 -9 9 18 9 -18 9 18 9 -18 9 18 11 -9" />
              </>
            ) : (
              <path d="M195 50 l7 -9 9 18 9 -18 9 18 9 -9 H268 l7 -9 9 18 9 -18 9 18 9 -18 9 9" />
            )}
          </g>
          <g fill="#fff" fontSize="16" textAnchor="middle">
            <text x="70" y="132" textAnchor="start">{voltage} V</text>
            <text x={parallel ? 258 : 218} y="88">6 Ω</text>
            <text x={parallel ? 258 : 296} y={parallel ? 192 : 88}>{secondResistance} Ω</text>
            <text x="220" y="244">{format(current)} A na fonte</text>
          </g>
        </svg>
      </div>
      <div className="grid content-start gap-4 text-sm">
        <label className="grid gap-2">
          Associação
          <select value={parallel ? 'parallel' : 'series'} onChange={(event) => setParallel(event.target.value === 'parallel')} className="rounded-lg bg-slate-700 p-2">
            <option value="series">Série</option>
            <option value="parallel">Paralelo</option>
          </select>
        </label>
        <label className="grid gap-1">
          Tensão da fonte · {voltage} V
          <input type="range" min="6" max="24" value={voltage} onChange={(event) => setVoltage(Number(event.target.value))} />
        </label>
        <label className="grid gap-1">
          Segundo resistor · {secondResistance} Ω
          <input type="range" min="3" max="24" value={secondResistance} onChange={(event) => setSecondResistance(Number(event.target.value))} />
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={closed} onChange={(event) => setClosed(event.target.checked)} />
          Chave fechada
        </label>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-500 pt-3">
          <dt>Resistência equivalente</dt><dd>{format(resistance)} Ω</dd>
          <dt>Corrente em R₁</dt><dd>{format(firstCurrent)} A</dd>
          <dt>Corrente em R₂</dt><dd>{format(secondCurrent)} A</dd>
          <dt>Potência da fonte</dt><dd>{format(power)} W</dd>
          <dt>Energia em 1 h</dt><dd>{(power / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 4 })} kWh</dd>
        </dl>
        <p className="text-slate-200">{parallel ? 'Cada ramo recebe a tensão da fonte. As correntes dos ramos somam a corrente total.' : 'A corrente é igual nos dois resistores. As quedas de tensão somam a tensão da fonte.'}</p>
      </div>
    </section>
  );
}
