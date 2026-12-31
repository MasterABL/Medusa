'use client';

import { useState } from 'react';

export default function EnemGeometryLab() {
  const [base, setBase] = useState(6);
  const [height, setHeight] = useState(4);
  const [scale, setScale] = useState(2);
  const [triangle, setTriangle] = useState(false);
  const diagonal = Math.hypot(base, height);
  const area = base * height / (triangle ? 2 : 1);
  const perimeter = triangle ? base + height + diagonal : 2 * (base + height);
  const format = (number: number) => number.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const svgUnit = 6;
  const originalWidth = base * svgUnit;
  const originalHeight = height * svgUnit;
  const scaledWidth = originalWidth * scale;
  const scaledHeight = originalHeight * scale;

  return (
    <section className="grid gap-6 rounded-2xl border border-emerald-700/30 bg-[#edf8f0] p-4 text-[#18352b] dark:bg-[#142820] dark:text-[#effaf3] sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(225px,300px)]" aria-labelledby="enem-geometry-title">
      <div className="min-w-0">
        <h2 id="enem-geometry-title" className="text-xl font-semibold">O que muda quando a figura cresce?</h2>
        <p className="mt-2 text-sm">Compare duas plantas na mesma malha. Cada quadrícula representa 1 m².</p>
        <svg viewBox="0 0 360 225" className="mt-4 w-full text-emerald-800 dark:text-emerald-200" role="img" aria-label={`${triangle ? 'Triângulo retângulo' : 'Retângulo'} de ${base} por ${height} metros e ampliação de fator ${scale}.`}>
          <defs>
            <pattern id="enem-geometry-grid" width={svgUnit} height={svgUnit} patternUnits="userSpaceOnUse">
              <path d={`M${svgUnit} 0H0V${svgUnit}`} fill="none" stroke="currentColor" strokeOpacity=".18" strokeWidth=".65" />
            </pattern>
          </defs>
          <rect x="12" y="30" width="336" height="174" rx="4" fill="url(#enem-geometry-grid)" />
          <g stroke="currentColor" strokeWidth="2" fillOpacity=".24">
            <path fill="#10b981" d={`M24 192h${originalWidth}${triangle ? '' : `v-${originalHeight}h-${originalWidth}`} L24 ${192 - originalHeight}Z`} />
            <path fill="#0ea5e9" d={`M132 192h${scaledWidth}${triangle ? '' : `v-${scaledHeight}h-${scaledWidth}`} L132 ${192 - scaledHeight}Z`} />
          </g>
          <g fill="currentColor" fontSize="13">
            <text x="24" y="22">Original</text>
            <text x="132" y="22">Ampliação</text>
            <text x="24" y="220">{base} m × {height} m</text>
            <text x="132" y="220">{base * scale} m × {height * scale} m</text>
          </g>
        </svg>
      </div>
      <div className="grid content-start gap-4 text-sm">
        <label className="grid gap-1">
          Figura
          <select value={triangle ? 'triangle' : 'rectangle'} onChange={(event) => setTriangle(event.target.value === 'triangle')} className="rounded-lg border border-current bg-transparent p-2 dark:bg-[#142820]">
            <option value="rectangle">Retângulo</option>
            <option value="triangle">Triângulo retângulo</option>
          </select>
        </label>
        <label className="grid gap-1">
          Base · {base} m
          <input type="range" min="2" max="10" value={base} onChange={(event) => setBase(Number(event.target.value))} />
        </label>
        <label className="grid gap-1">
          Altura perpendicular · {height} m
          <input type="range" min="2" max="8" value={height} onChange={(event) => setHeight(Number(event.target.value))} />
        </label>
        <label className="grid gap-1">
          Fator de ampliação · {scale}×
          <input type="range" min="1" max="3" value={scale} onChange={(event) => setScale(Number(event.target.value))} />
        </label>
        <dl className="grid grid-cols-[1fr_auto] gap-2 border-t border-current pt-3">
          <dt>Perímetro</dt><dd>{format(perimeter)} → {format(perimeter * scale)} m</dd>
          <dt>Área</dt><dd>{format(area)} → {format(area * scale ** 2)} m²</dd>
        </dl>
        <p>As medidas dos lados mudam por um fator de {scale}. A área muda por {scale} × {scale} = {scale ** 2}.</p>
      </div>
    </section>
  );
}
