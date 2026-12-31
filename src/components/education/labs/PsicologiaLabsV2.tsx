'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  evaluateAdamsEquity,
  evaluateHerzberg,
  evaluateLeadershipGrid,
  evaluateWorkStrain,
} from './psicologiaTransversaisModel';

/* ============================================================================
 * PSIC U2 (psic-mod-2): Ciclo Motivacional (Kurt Lewin) & Barreira/Frustração
 * ============================================================================ */
export function PsicU2CicloMotivacionalLab() {
  const [outcome, setOutcome] = useState<'satisfacao' | 'compensacao' | 'frustracao'>('satisfacao');

  const steps = [
    { num: '1', label: 'Equilíbrio', desc: 'Organismo em homeostase' },
    { num: '2', label: 'Estímulo', desc: 'Gatilho interno ou externo' },
    { num: '3', label: 'Necessidade', desc: 'Falta percebida' },
    { num: '4', label: 'Tensão', desc: 'Energia para agir' },
    { num: '5', label: 'Ação', desc: 'Busca da meta' },
  ];

  const meta = {
    satisfacao: {
      badge: '6. Satisfação ✓ · Volta ao Equilíbrio',
      color: '#278d77',
      tension: 12,
      caseText: 'O colaborador estuda, entrega o projeto, recebe a promoção esperada e a tensão inicial se dissolve em satisfação.',
    },
    compensacao: {
      badge: '6. Compensação ⇄ · Via Alternativa',
      color: '#d28546',
      tension: 34,
      caseText: 'A vaga de promoção fechou (barreira), mas ele assume um projeto estratégico com bônus e reconhecimento, aliviando a tensão de modo construtivo.',
    },
    frustracao: {
      badge: '6. Frustração ⚠ · Tensão Acumulada',
      color: '#e11d48',
      tension: 88,
      caseText: 'Barreira bloqueia a meta sem saída alternativa: a tensão represada vira apatia, agressividade, absenteísmo ou adoecimento.',
    },
  }[outcome];

  return (
    <section
      aria-label="Laboratório interativo do Ciclo Motivacional de Kurt Lewin (Unidade II)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade II · Ciclo Motivacional (Kurt Lewin) &amp; Barreiras
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            O que acontece quando surge uma barreira no meio do caminho da motivação
          </h3>
        </div>
        <span
          className="rounded-full px-3.5 py-1.5 text-xs font-semibold"
          style={{ backgroundColor: `${meta.color}20`, color: meta.color }}
        >
          {meta.badge}
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
        <div className="min-w-0 p-4 sm:p-6 space-y-5">
          {/* Diagrama em 5 etapas + bifurcação do desfecho */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {steps.map((s) => (
              <div key={s.num} className="rounded-2xl border border-border/60 bg-surface-secondary/45 p-3 space-y-1">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#7c6fd6]/15 font-mono text-xs font-bold text-[#7c6fd6]">
                  {s.num}
                </span>
                <div className="text-xs font-bold text-text-primary">{s.label}</div>
                <div className="text-[11px] text-text-muted leading-snug">{s.desc}</div>
              </div>
            ))}
          </div>

          {/* Barra de Tensão Residual + Desfecho */}
          <div className="rounded-2xl border border-border/60 bg-surface-secondary/45 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <strong style={{ color: meta.color }}>{meta.badge}</strong>
              <span className="font-mono font-bold text-text-primary">Tensão residual: {meta.tension}%</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-border/50">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: meta.color }}
                initial={false}
                animate={{ width: `${meta.tension}%` }}
                transition={{ type: 'spring', stiffness: 180, damping: 22 }}
              />
            </div>
            <p className="text-xs leading-relaxed text-text-secondary">{meta.caseText}</p>
          </div>
        </div>

        <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 flex flex-col justify-between gap-4 text-xs">
          <div className="space-y-2.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
              Simule o desfecho após a etapa 5
            </div>
            {(
              [
                { id: 'satisfacao', label: 'Sem barreira → Satisfação' },
                { id: 'compensacao', label: 'Barreira → Compensação' },
                { id: 'frustracao', label: 'Barreira → Frustração' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={outcome === opt.id}
                onClick={() => setOutcome(opt.id)}
                className={
                  'w-full rounded-xl border px-3.5 py-2.5 text-left font-semibold transition-colors ' +
                  (outcome === opt.id
                    ? 'border-[#143f37] bg-[#143f37] text-white'
                    : 'border-border bg-surface text-text-secondary hover:text-text-primary')
                }
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="border-l-2 border-[#7c6fd6] pl-3 text-[11.5px] leading-relaxed text-text-secondary">
            Dica de prova: na <strong>Compensação</strong>, outra necessidade substitui a original e reduz a tensão; na <strong>Frustração</strong>, a tensão fica presa.
          </p>
        </aside>
      </div>
    </section>
  );
}

/* ============================================================================
 * PSIC U3 (psic-mod-3): Pirâmide de Maslow + Herzberg (2 Fatores) + Equidade
 * ============================================================================ */
export function PsicU3TeoriasMotivacaoLab() {
  const [tab, setTab] = useState<'maslow' | 'herzberg' | 'equidade'>('maslow');
  const [tierId, setTierId] = useState(3);
  const [hygiene, setHygiene] = useState(75);
  const [motivators, setMotivators] = useState(25);
  const [myReward, setMyReward] = useState(60);
  const [myEffort, setMyEffort] = useState(80);

  const tiers = [
    { id: 5, name: '5. Autorrealização', color: '#278d77', w: 150, y: 12, work: 'Autonomia criativa, propósito e projetos desafiadores.' },
    { id: 4, name: '4. Estima', color: '#2a6f97', w: 220, y: 48, work: 'Reconhecimento do líder, status, feedback e promoção.' },
    { id: 3, name: '3. Sociais', color: '#7c6fd6', w: 290, y: 84, work: 'Pertencimento ao time, amizade e bom clima.' },
    { id: 2, name: '2. Segurança', color: '#d28546', w: 360, y: 120, work: 'CLT, estabilidade, plano de saúde, EPIs e regras claras.' },
    { id: 1, name: '1. Fisiológicas', color: '#d96b78', w: 430, y: 156, work: 'Salário base para alimentação/moradia, pausas e descanso.' },
  ];
  const activeTier = tiers.find((t) => t.id === tierId) ?? tiers[2];
  const herz = evaluateHerzberg(hygiene, motivators);
  const eq = evaluateAdamsEquity(myReward, myEffort, 70, 70);

  return (
    <section
      aria-label="Laboratório interativo de Maslow, Herzberg e Teoria da Equidade (Unidade III)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade III · Teorias da Motivação (Maslow · Herzberg · Adams)
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            Compare o que apenas evita reclamação vs. o que realmente motiva a equipe
          </h3>
        </div>
        <div className="flex flex-wrap gap-1.5" role="tablist">
          {(
            [
              { id: 'maslow', label: '1. Maslow' },
              { id: 'herzberg', label: '2. Herzberg' },
              { id: 'equidade', label: '3. Equidade' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={
                'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ' +
                (tab === t.id ? 'bg-[#143f37] text-white' : 'border border-border bg-surface-secondary/50 text-text-secondary')
              }
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {tab === 'maslow' && (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
          <div className="min-w-0 p-4 sm:p-6">
            <svg viewBox="0 0 480 200" className="w-full max-w-[560px] mx-auto" role="img" aria-label="Pirâmide de Maslow clicável">
              {tiers.map((t) => {
                const active = t.id === tierId;
                const x = (480 - t.w) / 2;
                return (
                  <g key={t.id} className="cursor-pointer" onClick={() => setTierId(t.id)}>
                    <rect
                      x={x}
                      y={t.y}
                      width={t.w}
                      height="32"
                      rx="8"
                      fill={t.color}
                      fillOpacity={active ? 0.92 : 0.2}
                      stroke={t.color}
                      strokeWidth={active ? 2 : 1.2}
                    />
                    <text
                      x="240"
                      y={t.y + 20}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="700"
                      fill={active ? '#ffffff' : 'currentColor'}
                    >
                      {t.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 flex flex-col justify-between gap-4 text-xs">
            <div className="space-y-3">
              <span className="inline-block rounded-full px-3 py-1 font-bold text-white" style={{ backgroundColor: activeTier.color }}>
                {activeTier.name}
              </span>
              <p className="text-sm leading-relaxed text-text-primary">{activeTier.work}</p>
              <p className="border-l-2 border-[#7c6fd6] pl-3 text-text-secondary">
                Clique nos degraus da pirâmide: segundo Maslow, necessidades de base insatisfeitas dominam o comportamento antes das do topo.
              </p>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setTierId(n)}
                  className={'rounded-lg border py-1.5 font-mono font-bold ' + (tierId === n ? 'bg-[#143f37] text-white border-[#143f37]' : 'bg-surface border-border text-text-secondary')}
                >
                  N{n}
                </button>
              ))}
            </div>
          </aside>
        </div>
      )}

      {tab === 'herzberg' && (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
          <div className="min-w-0 p-4 sm:p-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-border/60 bg-surface-secondary/45 p-4 space-y-2.5">
              <span className="text-xs font-mono uppercase text-text-muted">Fatores Higiênicos (Contexto)</span>
              <div className="text-base font-bold text-[#d28546]">{herz.dissatisfaction}</div>
              <div className="h-3 rounded-full bg-border/50 overflow-hidden">
                <motion.div className="h-full bg-[#d28546]" initial={false} animate={{ width: `${hygiene}%` }} />
              </div>
              <p className="text-xs text-text-secondary">Salário, ar-condicionado e supervisão evitam insatisfação, mas sozinhos deixam a pessoa apenas neutra.</p>
            </div>
            <div className="rounded-2xl border border-border/60 bg-surface-secondary/45 p-4 space-y-2.5">
              <span className="text-xs font-mono uppercase text-text-muted">Fatores Motivacionais (Conteúdo)</span>
              <div className="text-base font-bold text-[#278d77]">{herz.motivation}</div>
              <div className="h-3 rounded-full bg-border/50 overflow-hidden">
                <motion.div className="h-full bg-[#278d77]" initial={false} animate={{ width: `${motivators}%` }} />
              </div>
              <p className="text-xs text-text-secondary">Autonomia, reconhecimento e crescimento real criam motivação duradoura.</p>
            </div>
          </div>
          <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 space-y-3 text-xs">
            <label className="block space-y-1">
              <div className="flex justify-between"><span>Higiênicos (Salário/Ambiente)</span><span className="font-mono font-bold">{hygiene}%</span></div>
              <input type="range" min={0} max={100} step={5} value={hygiene} onChange={(e) => setHygiene(Number(e.target.value))} className="w-full accent-[#d28546]" />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between"><span>Motivacionais (Autonomia/Desafio)</span><span className="font-mono font-bold">{motivators}%</span></div>
              <input type="range" min={0} max={100} step={5} value={motivators} onChange={(e) => setMotivators(Number(e.target.value))} className="w-full accent-[#278d77]" />
            </label>
          </aside>
        </div>
      )}

      {tab === 'equidade' && (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
          <div className="min-w-0 p-4 sm:p-6 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-2xl bg-surface-secondary/45 p-4">
                <span className="text-text-muted block">Sua razão (Recompensa ÷ Esforço)</span>
                <strong className="text-2xl font-mono text-[#2a6f97]">{eq.myRatio.toFixed(2)}</strong>
              </div>
              <div className="rounded-2xl bg-surface-secondary/45 p-4">
                <span className="text-text-muted block">Razão do Colega Referência (70 ÷ 70)</span>
                <strong className="text-2xl font-mono text-[#278d77]">{eq.peerRatio.toFixed(2)}</strong>
              </div>
            </div>
            <div className="rounded-2xl border border-border/60 bg-surface-secondary/45 p-4 text-sm font-semibold text-text-primary">
              Diagnóstico de Adams: <span className={eq.status === 'equidade' ? 'text-[#278d77]' : 'text-[#d28546]'}>{eq.label}</span>
            </div>
          </div>
          <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 space-y-3 text-xs">
            <label className="block space-y-1">
              <div className="flex justify-between"><span>Sua recompensa percebida</span><span className="font-mono font-bold">{myReward}</span></div>
              <input type="range" min={30} max={100} step={5} value={myReward} onChange={(e) => setMyReward(Number(e.target.value))} className="w-full accent-[#278d77]" />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between"><span>Seu esforço / entregas</span><span className="font-mono font-bold">{myEffort}</span></div>
              <input type="range" min={30} max={100} step={5} value={myEffort} onChange={(e) => setMyEffort(Number(e.target.value))} className="w-full accent-[#2a6f97]" />
            </label>
          </aside>
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * PSIC U4 (psic-mod-4): Grid Gerencial 9×9 (Blake & Mouton) + Situacional
 * ============================================================================ */
export function PsicU4LiderancaGridLab() {
  const [prodFocus, setProdFocus] = useState(9);
  const [peopleFocus, setPeopleFocus] = useState(9);
  const diag = evaluateLeadershipGrid(prodFocus, peopleFocus);

  const px = 44 + ((prodFocus - 1) / 8) * 240;
  const py = 212 - ((peopleFocus - 1) / 8) * 184;

  return (
    <section
      aria-label="Laboratório interativo de Grid Gerencial 9x9 e Liderança Situacional (Unidade IV)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade IV · Liderança &amp; Grid Gerencial 9×9 (Blake &amp; Mouton)
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            Mova o líder no plano 9×9: Foco em Tarefas vs. Foco em Pessoas
          </h3>
        </div>
        <span className="rounded-full bg-[#278d77]/15 px-3.5 py-1.5 text-xs font-semibold text-[#1d6f5d] dark:text-[#94dfc8]">
          {diag.code} · {diag.title}
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
        <div className="min-w-0 p-4 sm:p-6 grid gap-5 md:grid-cols-[330px_1fr] items-center">
          <svg viewBox="0 0 320 248" className="w-full max-w-[330px] mx-auto" role="img" aria-label="Plano cartesiano 9 por 9 do Grid Gerencial de Blake e Mouton">
            <rect x="44" y="28" width="240" height="184" rx="10" fill="currentColor" fillOpacity="0.04" stroke="currentColor" strokeOpacity="0.2" />
            <line x1="164" y1="28" x2="164" y2="212" stroke="currentColor" strokeOpacity="0.14" strokeDasharray="4 4" />
            <line x1="44" y1="120" x2="284" y2="120" stroke="currentColor" strokeOpacity="0.14" strokeDasharray="4 4" />

            <text x="50" y="44" fontSize="10" fontWeight="700" fill="#7c6fd6">(1,9) Clube</text>
            <text x="278" y="44" textAnchor="end" fontSize="10" fontWeight="700" fill="#278d77">(9,9) Equipe</text>
            <text x="50" y="204" fontSize="10" fontWeight="700" fill="#94a3b8">(1,1) Empobrecido</text>
            <text x="278" y="204" textAnchor="end" fontSize="10" fontWeight="700" fill="#e11d48">(9,1) Autoridade</text>

            <motion.circle
              initial={false}
              animate={{ cx: px, cy: py }}
              transition={{ type: 'spring', stiffness: 200, damping: 20 }}
              r="9"
              fill="#278d77"
              stroke="#ffffff"
              strokeWidth="2.5"
            />
            <text x="164" y="236" textAnchor="middle" fontSize="11" fill="currentColor" opacity="0.75">
              Preocupação com Produção / Metas (1 → 9)
            </text>
            <text x="18" y="120" textAnchor="middle" fontSize="11" fill="currentColor" opacity="0.75" transform="rotate(-90 18 120)">
              Preocupação com Pessoas (1 → 9)
            </text>
          </svg>

          <div className="space-y-3 text-xs">
            <div className="rounded-2xl bg-surface-secondary/45 p-4 space-y-1.5">
              <div className="font-mono text-sm font-bold text-[#278d77] dark:text-[#94dfc8]">{diag.code} · {diag.title}</div>
              <p className="leading-relaxed text-text-secondary">{diag.desc}</p>
            </div>
            <div className="rounded-2xl border border-border/60 p-3.5 text-text-secondary">
              <strong>Liderança Situacional (Hersey &amp; Blanchard):</strong> não existe 1 estilo único — novatos precisam de mais <em>Direção</em>, enquanto seniores prosperam com <em>Delegação</em>.
            </div>
          </div>
        </div>

        <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 flex flex-col justify-between gap-4 text-xs">
          <div className="space-y-3.5">
            <label className="block space-y-1">
              <div className="flex justify-between font-medium"><span>Foco em Produção (X)</span><span className="font-mono font-bold">{prodFocus}/9</span></div>
              <input type="range" min={1} max={9} step={1} value={prodFocus} onChange={(e) => setProdFocus(Number(e.target.value))} className="w-full accent-[#e11d48]" />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between font-medium"><span>Foco em Pessoas (Y)</span><span className="font-mono font-bold">{peopleFocus}/9</span></div>
              <input type="range" min={1} max={9} step={1} value={peopleFocus} onChange={(e) => setPeopleFocus(Number(e.target.value))} className="w-full accent-[#278d77]" />
            </label>
            <div className="grid grid-cols-2 gap-1.5 pt-2">
              {[
                { lbl: '(9,1) Chefe rígido', x: 9, y: 1 },
                { lbl: '(1,9) Clube', x: 1, y: 9 },
                { lbl: '(5,5) Meio-termo', x: 5, y: 5 },
                { lbl: '(9,9) Equipe Ideal', x: 9, y: 9 },
              ].map((p) => (
                <button
                  key={p.lbl}
                  type="button"
                  onClick={() => { setProdFocus(p.x); setPeopleFocus(p.y); }}
                  className="rounded-xl border border-border bg-surface px-2.5 py-2 font-semibold hover:bg-surface-secondary transition-colors"
                >
                  {p.lbl}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}

/* ============================================================================
 * PSIC U5 (psic-mod-5): Psicodinâmica (Dejours) & Medidor de Estresse/Burnout
 * ============================================================================ */
export function PsicU5PsicodinamicaLab() {
  const [pressure, setPressure] = useState(75);
  const [autonomy, setAutonomy] = useState(30);
  const [recognition, setRecognition] = useState(35);

  const res = evaluateWorkStrain(pressure, autonomy, recognition);
  const color = res.zone === 'prazer' ? '#278d77' : res.zone === 'alarme' ? '#d28546' : '#e11d48';

  return (
    <section
      aria-label="Laboratório interativo de Psicodinâmica do Trabalho e Estresse (Unidade V)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade V · Psicodinâmica (Christophe Dejours) &amp; Síndrome de Burnout
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            Do Prazer ao Burnout: como Autonomia e Reconhecimento protegem a saúde mental
          </h3>
        </div>
        <span className="rounded-full px-3.5 py-1.5 text-xs font-semibold" style={{ backgroundColor: `${color}20`, color }}>
          {res.strainPct}% carga · {res.title}
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
        <div className="min-w-0 p-4 sm:p-6 space-y-5">
          <div className="rounded-2xl border border-border/60 bg-surface-secondary/45 p-5 space-y-3">
            <div className="flex justify-between items-baseline">
              <strong className="text-base" style={{ color }}>{res.title}</strong>
              <span className="font-mono text-2xl font-extrabold text-text-primary">{res.strainPct}%</span>
            </div>
            <div className="h-4 w-full overflow-hidden rounded-full bg-border/50">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: color }}
                initial={false}
                animate={{ width: `${res.strainPct}%` }}
                transition={{ type: 'spring', stiffness: 180, damping: 22 }}
              />
            </div>
            <p className="text-sm leading-relaxed text-text-secondary">{res.desc}</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            <div className="rounded-2xl bg-surface-secondary/45 p-3">
              <span className="text-text-muted block">Trabalho Prescrito vs. Real</span>
              <strong className="text-text-primary">Autonomia ({autonomy}%) fecha a lacuna</strong>
            </div>
            <div className="rounded-2xl bg-surface-secondary/45 p-3">
              <span className="text-text-muted block">Sofrimento Criativo</span>
              <strong className="text-text-primary">Reconhecimento ({recognition}%) transforma esforço em sentido</strong>
            </div>
            <div className="rounded-2xl bg-surface-secondary/45 p-3">
              <span className="text-text-muted block">Pressão / Sobrecarga</span>
              <strong className="text-text-primary">{pressure}% de exigência rígida</strong>
            </div>
          </div>
        </div>

        <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 flex flex-col justify-between gap-4 text-xs">
          <div className="space-y-3">
            <label className="block space-y-1">
              <div className="flex justify-between font-medium"><span>Pressão / Metas rígidas</span><span className="font-mono font-bold">{pressure}%</span></div>
              <input type="range" min={10} max={100} step={5} value={pressure} onChange={(e) => setPressure(Number(e.target.value))} className="w-full accent-[#e11d48]" />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between font-medium"><span>Autonomia para decidir</span><span className="font-mono font-bold">{autonomy}%</span></div>
              <input type="range" min={0} max={100} step={5} value={autonomy} onChange={(e) => setAutonomy(Number(e.target.value))} className="w-full accent-[#278d77]" />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between font-medium"><span>Reconhecimento simbólico</span><span className="font-mono font-bold">{recognition}%</span></div>
              <input type="range" min={0} max={100} step={5} value={recognition} onChange={(e) => setRecognition(Number(e.target.value))} className="w-full accent-[#7c6fd6]" />
            </label>
          </div>
          <button
            type="button"
            onClick={() => { setPressure(60); setAutonomy(80); setRecognition(80); }}
            className="rounded-full bg-[#143f37] px-4 py-2 text-xs font-semibold text-white"
          >
            Reequilibrar setor (Zona de Prazer)
          </button>
        </aside>
      </div>
    </section>
  );
}

/* ============================================================================
 * PSIC U6 (psic-mod-6): Iceberg da Cultura Organizacional (Edgar Schein) + Clima
 * ============================================================================ */
export function PsicU6CulturaIcebergLab() {
  const [layer, setLayer] = useState<'artefatos' | 'valores' | 'pressupostos'>('artefatos');
  const layers = {
    artefatos: {
      title: '1. Artefatos Visíveis (Acima da água · 15%)',
      color: '#2a6f97',
      desc: 'O que você enxerga no primeiro dia: uniforme/dress code, layout do escritório, logotipo, rituais e crachá. Fácil de ver, difícil de interpretar sozinho.',
    },
    valores: {
      title: '2. Valores Declarados (Linha d’água · 30%)',
      color: '#278d77',
      desc: 'O que a empresa anuncia em quadros, treinamentos e endomarketing: "foco no cliente", "ética", "inovação".',
    },
    pressupostos: {
      title: '3. Pressupostos Básicos (Submerso · 55%)',
      color: '#7c6fd6',
      desc: 'As regras não-ditas que REALMENTE mandam na prática (ex.: "aqui quem discorda do chefe não cresce"). É a camada mais profunda e difícil de mudar.',
    },
  };
  const cur = layers[layer];

  return (
    <section
      aria-label="Laboratório interativo do Iceberg da Cultura e Clima Organizacional (Unidade VI)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade VI · Iceberg da Cultura Organizacional (Edgar Schein) &amp; Clima
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            O que a empresa mostra na parede vs. o que realmente manda por baixo
          </h3>
        </div>
        <span className="rounded-full px-3.5 py-1.5 text-xs font-semibold" style={{ backgroundColor: `${cur.color}20`, color: cur.color }}>
          Camada ativa: {layer.toUpperCase()}
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
        <div className="min-w-0 p-4 sm:p-6 grid gap-5 md:grid-cols-[260px_1fr] items-center">
          <svg viewBox="0 0 240 196" className="w-full max-w-[260px] mx-auto" role="img" aria-label="Iceberg de 3 camadas da cultura organizacional">
            <rect x="0" y="66" width="240" height="130" rx="12" fill="#2a6f97" fillOpacity="0.12" />
            <line x1="0" y1="66" x2="240" y2="66" stroke="#2a6f97" strokeWidth="1.6" strokeDasharray="5 4" />

            <polygon
              points="120,10 164,66 76,66"
              fill="#2a6f97"
              fillOpacity={layer === 'artefatos' ? 0.92 : 0.28}
              className="cursor-pointer"
              onClick={() => setLayer('artefatos')}
            />
            <text x="120" y="53" textAnchor="middle" fontSize="10" fontWeight="700" fill={layer === 'artefatos' ? '#ffffff' : 'currentColor'}>
              Artefatos
            </text>

            <polygon
              points="74,70 166,70 186,118 54,118"
              fill="#278d77"
              fillOpacity={layer === 'valores' ? 0.92 : 0.26}
              className="cursor-pointer"
              onClick={() => setLayer('valores')}
            />
            <text x="120" y="99" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={layer === 'valores' ? '#ffffff' : 'currentColor'}>
              Valores
            </text>

            <polygon
              points="52,122 188,122 160,184 80,184"
              fill="#7c6fd6"
              fillOpacity={layer === 'pressupostos' ? 0.92 : 0.25}
              className="cursor-pointer"
              onClick={() => setLayer('pressupostos')}
            />
            <text x="120" y="158" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={layer === 'pressupostos' ? '#ffffff' : 'currentColor'}>
              Pressupostos
            </text>
          </svg>

          <div className="space-y-3">
            <div className="rounded-2xl bg-surface-secondary/45 p-4 space-y-2">
              <h4 className="text-sm font-bold" style={{ color: cur.color }}>{cur.title}</h4>
              <p className="text-xs leading-relaxed text-text-secondary">{cur.desc}</p>
            </div>
            <div className="rounded-2xl border border-border/60 p-3.5 text-xs text-text-secondary">
              <strong>Cultura vs. Clima:</strong> Cultura é o jeito profundo e duradouro da empresa; Clima é a &ldquo;temperatura&rdquo; do humor hoje (medida pela Pesquisa de Clima).
            </div>
          </div>
        </div>

        <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 space-y-2.5 text-xs">
          <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
            Mergulhe nas camadas de Schein
          </div>
          {(
            [
              { id: 'artefatos', label: '1. Artefatos Visíveis (15%)' },
              { id: 'valores', label: '2. Valores Declarados (30%)' },
              { id: 'pressupostos', label: '3. Pressupostos Básicos (55%)' },
            ] as const
          ).map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={layer === l.id}
              onClick={() => setLayer(l.id)}
              className={
                'w-full rounded-xl border px-3.5 py-2.5 text-left font-semibold transition-colors ' +
                (layer === l.id ? 'border-[#143f37] bg-[#143f37] text-white' : 'border-border bg-surface text-text-secondary')
              }
            >
              {l.label}
            </button>
          ))}
        </aside>
      </div>
    </section>
  );
}
