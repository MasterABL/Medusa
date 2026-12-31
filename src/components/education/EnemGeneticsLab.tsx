'use client';

import { useState } from 'react';
import PeaAlleleScene, { peaStages } from './PeaAlleleScene';

const genotypes = ['AA', 'Aa', 'aa'] as const;
type Genotype = typeof genotypes[number];

function offspring(first: string, second: string): Genotype {
  if (first !== second) return 'Aa';
  return first === 'A' ? 'AA' : 'aa';
}

export default function EnemGeneticsLab() {
  const [stage, setStage] = useState(0);
  const [first, setFirst] = useState<Genotype>('Aa');
  const [second, setSecond] = useState<Genotype>('Aa');
  const [highlight, setHighlight] = useState<Genotype>('aa');
  const [firstA, firstB] = first.split("");
  const [secondA, secondB] = second.split("");
  const combinations = [
    [offspring(firstA, secondA), offspring(firstA, secondB)],
    [offspring(firstB, secondA), offspring(firstB, secondB)],
  ];
  const results = combinations.flat();
  const yellow = results.filter((value) => value !== 'aa').length;
  const colors = {
    AA: 'bg-amber-100 text-amber-950',
    Aa: 'bg-yellow-100 text-yellow-950',
    aa: 'bg-emerald-100 text-emerald-950',
  };

  return (
    <section className="grid gap-6 rounded-2xl border border-emerald-800/20 bg-[#f1f6e9] p-4 text-[#152f22] dark:bg-[#192b23] dark:text-[#edf7e8] sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(225px,300px)]" aria-labelledby="enem-genetics-title">
      <div className="min-w-0 lg:col-span-2">
        <h2 id="enem-genetics-title" className="text-xl font-semibold">Da combinação de alelos à cor da ervilha</h2>
        <p className="mt-2 text-sm">Um alelo é uma versão de um gene. Em um esquema de genética, as letras A e a representam essas versões. Compare os trechos de DNA na última etapa.</p>
        <div role="group" aria-label="Níveis de ampliação" className="my-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {peaStages.map((item, index) => <button key={item.label} type="button" aria-pressed={index === stage} onClick={() => setStage(index)} className="rounded-lg border border-emerald-700/30 px-3 py-2 text-sm font-medium aria-pressed:bg-emerald-800 aria-pressed:text-white">{item.label}</button>)}
        </div>
        <PeaAlleleScene stage={stage} genotype={highlight} />
        <div className="mt-3" aria-live="polite">
          <h3 className="font-semibold">{peaStages[stage].title}</h3>
          <p className="mt-1 text-sm">{peaStages[stage].detail}</p>
        </div>
      </div>
      <div className="min-w-0 border-t border-emerald-700/20 pt-4">
        <h3 className="font-semibold">Como os alelos chegam à semente?</h3>
        <p className="mt-1 text-sm">Cada gameta carrega um alelo. Juntos, os dois gametas formam AA, Aa ou aa. Neste exemplo, AA e Aa resultam em sementes amarelas, e aa em sementes verdes. Mude o genótipo destacado para inspecioná-lo no modelo.</p>
        <table className="mt-4 w-full table-fixed border-separate border-spacing-1 text-center sm:border-spacing-2">
          <caption className="mb-2 text-left text-sm">Quadro de Punnett · gametas equiprováveis de cada parental</caption>
          <thead>
            <tr>
              <th scope="col" className="text-xs font-medium">Gametas</th>
              {[secondA, secondB].map((allele, column) => <th scope="col" key={column}>{allele}</th>)}
            </tr>
          </thead>
          <tbody>
            {combinations.map((row, index) => (
              <tr key={index}>
                <th scope="row">{index === 0 ? firstA : firstB}</th>
                {row.map((genotype, column) => (
                  <td key={column} className={`rounded-lg border-2 p-2 sm:p-4 ${colors[genotype]} ${highlight === genotype ? 'border-current' : 'border-transparent'}`}>
                    <span className="block text-lg font-bold">{genotype}</span>
                    <span className="text-xs">{genotype === 'aa' ? 'Verde' : 'Amarela'}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid content-start gap-4 text-sm">
        <label className="grid gap-1">
          Genótipo do parental 1
          <select className="rounded-lg border border-current bg-transparent p-2 dark:bg-[#192b23]" value={first} onChange={(event) => setFirst(event.target.value as Genotype)}>
            {genotypes.map((genotype) => <option key={genotype}>{genotype}</option>)}
          </select>
        </label>
        <label className="grid gap-1">
          Genótipo do parental 2
          <select className="rounded-lg border border-current bg-transparent p-2 dark:bg-[#192b23]" value={second} onChange={(event) => setSecond(event.target.value as Genotype)}>
            {genotypes.map((genotype) => <option key={genotype}>{genotype}</option>)}
          </select>
        </label>
        <label className="grid gap-1">
          Destacar genótipo
          <select className="rounded-lg border border-current bg-transparent p-2 dark:bg-[#192b23]" value={highlight} onChange={(event) => setHighlight(event.target.value as Genotype)}>
            {genotypes.map((genotype) => <option key={genotype}>{genotype}</option>)}
          </select>
        </label>
        <dl className="grid grid-cols-2 gap-2 border-t border-current pt-3" aria-live="polite">
          <dt>Fenótipo amarelo</dt><dd>{yellow * 25}%</dd>
          <dt>Fenótipo verde</dt><dd>{(4 - yellow) * 25}%</dd>
          <dt>Genótipo {highlight}</dt><dd>{results.filter((value) => value === highlight).length * 25}%</dd>
        </dl>
        <p>As proporções são probabilidades para cada descendente. Uma vagem com quatro sementes pode ter outra distribuição.</p>
      </div>
    </section>
  );
}
