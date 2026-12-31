'use client';

import { useState } from 'react';

export default function EnemCircuitLab() {
  const [voltage, setVoltage] = useState(12);
  const [secondResistance, setSecondResistance] = useState(6);
  const [parallel, setParallel] = useState(false);
  const [closed, setClosed] = useState(true);
  const [branchClosed, setBranchClosed] = useState(true);
  const resistance = parallel ? (branchClosed ? 6 * secondResistance / (6 + secondResistance) : 6) : 6 + secondResistance;
  const current = closed ? voltage / resistance : 0;
  const firstCurrent = parallel && closed ? voltage / 6 : current;
  const secondCurrent = parallel ? (closed && branchClosed ? voltage / secondResistance : 0) : current;
  const power = voltage * current;
  const format = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const wire = '#7188a9';
  const flow = (path: string, amps: number) => amps > 0 && (
    <path d={path} fill="none" stroke="#8ff5ca" strokeWidth={Math.min(5, 2 + amps / 2)} strokeDasharray="3 12" strokeLinecap="round"
      className="animate-[enem-current-flow_1.2s_linear_infinite] motion-reduce:animate-none" />
  );

  return (
    <section className="grid gap-6 rounded-2xl bg-[#121a2d] p-4 text-white sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(220px,300px)]" aria-labelledby="enem-circuit-title">
      <div className="min-w-0">
        <h2 id="enem-circuit-title" className="text-xl font-semibold">Bancada de circuitos</h2>
        <p className="mt-2 text-sm text-slate-200">A bateria mantém uma diferença de tensão entre seus terminais. Quando há um caminho fechado, essa diferença impulsiona a corrente. Veja por quais fios ela passa ao abrir e fechar as chaves.</p>
        <style>{'@keyframes enem-current-flow { to { stroke-dashoffset: -30; } }'}</style>
        <svg viewBox="0 0 420 250" className="mt-3 w-full" role="img" aria-label={`Circuito ${closed ? 'fechado' : 'aberto'} em ${parallel ? 'paralelo' : 'série'}. Corrente total ${format(current)} ampères.`}>
          <g fill="none" stroke={wire} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M45 112 V50 H112 M155 50 H195 M320 50 H375 V218 H45 V138" />
            <path d={closed ? 'M112 50 H155' : 'M112 50 L151 28'} />
            <path d="M28 112 H62 M35 138 H55" />
            {parallel && <path d={branchClosed ? "M195 50 V155 H227 M290 155 H320 V50 M195 50 H227 M290 50 H320" : "M195 50 V155 H207 L222 140 M290 155 H320 V50 M195 50 H227 M290 50 H320"} />}
            {parallel ? (
              <>
                <path d="M227 50 l7 -9 9 18 9 -18 9 18 9 -18 9 18 11 -9" />
                <path d="M227 155 l7 -9 9 18 9 -18 9 18 9 -18 9 18 11 -9" />
              </>
            ) : (
              <path d="M195 50 l7 -9 9 18 9 -18 9 18 9 -9 H268 l7 -9 9 18 9 -18 9 18 9 -18 9 9" />
            )}
          </g>
          {flow('M45 112 V50 H195', current)}
          {flow('M320 50 H375 V218 H45 V138', current)}
          {flow(parallel ? 'M195 50 H227 l7 -9 9 18 9 -18 9 18 9 -18 9 18 11 -9 H320' : 'M195 50 l7 -9 9 18 9 -18 9 18 9 -9 H268 l7 -9 9 18 9 -18 9 18 9 -18 9 9', firstCurrent)}
          {parallel && flow('M195 50 V155 H227 l7 -9 9 18 9 -18 9 18 9 -18 9 18 11 -9 H320 V50', secondCurrent)}
          <g fill="#b6c8e0">
            <circle cx="112" cy="50" r="4" /><circle cx="155" cy="50" r="4" />
            {parallel && <><circle cx="207" cy="155" r="3" /><circle cx="227" cy="155" r="3" /></>}
          </g>
          {current > 0 && <path d="M74 44L83 50L74 56Z M250 212L241 218L250 224Z" fill="#8ff5ca" />}
          <g fill="#fff" fontSize="16" textAnchor="middle">
            <text x="70" y="132" textAnchor="start">{voltage} V</text>
            <text x={parallel ? 258 : 218} y="88">6 Ω</text>
            <text x={parallel ? 258 : 296} y={parallel ? 192 : 88}>{secondResistance} Ω</text>
            <text x="220" y="244">{format(current)} A na fonte</text>
          </g>
        </svg>
        <p className="text-sm text-slate-200">Os traços mostram o sentido convencional da corrente, do polo positivo ao negativo pelo circuito externo.</p>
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
          Chave geral fechada
        </label>
        {parallel && <label className="flex items-center gap-2">
          <input type="checkbox" checked={branchClosed} onChange={(event) => setBranchClosed(event.target.checked)} />
          Chave do segundo ramo fechada
        </label>}
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-500 pt-3">
          <dt>Resistência equivalente da carga</dt><dd>{format(resistance)} Ω</dd>
          <dt>Corrente em R₁</dt><dd>{format(firstCurrent)} A</dd>
          <dt>Corrente em R₂</dt><dd>{format(secondCurrent)} A</dd>
          <dt>Potência da fonte</dt><dd>{format(power)} W</dd>
          <dt>Energia em 1 h</dt><dd>{(power / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 4 })} kWh</dd>
        </dl>
        <p className="text-slate-200">{!closed ? 'A chave geral abriu o caminho de volta à bateria. Toda corrente parou.' : parallel && !branchClosed ? 'O segundo ramo abriu. O primeiro ainda tem um caminho fechado e sua corrente continua.' : parallel ? 'Cada ramo recebe a tensão da fonte. As correntes dos ramos se somam na volta à bateria.' : 'Há um só caminho. A mesma corrente atravessa os dois resistores, e abrir a chave interrompe ambos.'}</p>
      </div>
    </section>
  );
}
