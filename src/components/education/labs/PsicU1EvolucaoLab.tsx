'use client';

import dynamic from 'next/dynamic';
import React, { useState } from 'react';
import { evaluatePsicWorkModel, type PsicPhaseId } from './faculdadeHojeModel';
import type { HawthorneFocusId } from './PsicHawthorneViewer';

const PsicHawthorneViewer = dynamic(() => import('./PsicHawthorneViewer'), {
  ssr: false,
  loading: () => <div className="aspect-[1400/720] min-h-[220px] w-full rounded-2xl bg-[#1d2428]" />,
});

const FOCUS_META: Record<HawthorneFocusId, { label: string; caption: string }> = {
  overview: {
    label: 'Visão geral',
    caption: 'Sala de Montagem de Relés (Western Electric, Hawthorne, 1927): arraste para olhar ao redor ou clique nos objetos.',
  },
  lamps: {
    label: 'Luminárias',
    caption: 'Luminárias industriais pendentes: diminua o slider abaixo de 25% e veja a luz real da sala cair enquanto o desempenho continua alto com escuta ativa.',
  },
  bench: {
    label: 'Bancada & Relés',
    caption: 'Postos de montagem de relés eletromecânicos: o ritmo do grupo informal protegeu e elevou a produção mais que só o fator físico.',
  },
  board: {
    label: 'Quadro 1927',
    caption: 'Registro do grupo experimental: a partir de Hawthorne (Elton Mayo) nasceu a Escola de Relações Humanas.',
  },
  observer: {
    label: 'Prancheta Mayo',
    caption: 'Mesa do pesquisador: o simples fato de ouvir e observar com respeito mudou o clima e o engajamento da equipe.',
  },
};

const PSIC_PHASES: Record<
  PsicPhaseId,
  {
    title: string;
    period: string;
    pioneers: string;
    workerView: string;
    keyMilestone: string;
    practiceImpact: string;
  }
> = {
  industrial: {
    title: '1. Psicologia Industrial',
    period: 'Início séc. XX · 1927–1932',
    pioneers: 'Hugo Münsterberg · Elton Mayo (Hawthorne)',
    workerView: 'Foco na tarefa, seleção por testes psicométricos e produtividade individual (visão mecanicista).',
    keyMilestone: 'A Experiência de Hawthorne revelou que grupos informais e fatores psicológicos moldam a produção mais que só a iluminação.',
    practiceImpact: 'Mostrou o limite do mecanicismo ("Tempos Modernos") e abriu caminho para a Escola de Relações Humanas.',
  },
  organizacional: {
    title: '2. Psicologia Organizacional',
    period: 'Anos 1950–1970',
    pioneers: 'Eric Trist · Instituto Tavistock (Minas de Haighmoore)',
    workerView: 'Empresa como sistema sociotécnico: o ser humano não é extensão da máquina — a máquina serve ao trabalhador.',
    keyMilestone: 'Equipes autônomas e diversidade de funções elevaram desempenho e engajamento frente à linha rígida.',
    practiceImpact: 'Passou a analisar estrutura, liderança, cultura e integração entre tecnologia e relações humanas.',
  },
  trabalho: {
    title: '3. Psicologia do Trabalho',
    period: 'Contemporânea',
    pioneers: 'Conceito ampliado de saúde (OMS)',
    workerView: 'Trabalhador como sujeito integral: saúde física/mental, sentido do trabalho e equilíbrio com a vida pessoal.',
    keyMilestone: 'Foco em impactos de globalização, downsizing, reestruturações e prevenção de adoecimento psíquico.',
    practiceImpact: 'Alinha produtividade sustentável com bem-estar, autonomia e direitos do trabalhador.',
  },
};

export function PsicU1EvolucaoLab() {
  const [phase, setPhase] = useState<PsicPhaseId>('industrial');
  const [lightPct, setLightPct] = useState(70);
  const [attention, setAttention] = useState<'alta' | 'baixa'>('alta');
  const [autonomy, setAutonomy] = useState(false);
  const [focus, setFocus] = useState<HawthorneFocusId>('overview');
  const [focusVersion, setFocusVersion] = useState(0);

  const selectFocus = (next: HawthorneFocusId) => {
    setFocus(next);
    setFocusVersion((v) => v + 1);
  };

  const info = PSIC_PHASES[phase];
  const sim = evaluatePsicWorkModel({
    lightPct,
    socialAttention: attention,
    sociotechnicalAutonomy: autonomy,
  });

  return (
    <section
      aria-label="Laboratório interativo das 3 Fases da Psicologia do Trabalho e Hawthorne"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface p-4 sm:p-6 space-y-5"
    >
      <div className="border-b border-border/50 pb-3">
        <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
          Unidade I · Sala de Hawthorne (1927) em 3D Realista &amp; 3 Fases Históricas
        </span>
        <h3 className="mt-0.5 text-lg font-bold text-text-primary">
          Entre na Sala de Montagem de Relés (1927) e teste o Efeito Hawthorne ao vivo
        </h3>
      </div>

      {/* 1. Cena 3D imersiva realista de dentro da Sala de Hawthorne 1927 */}
      <div className="space-y-2.5">
        <PsicHawthorneViewer
          lightPct={lightPct}
          focus={focus}
          focusVersion={focusVersion}
          onSelectFocus={selectFocus}
        />
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Foco na sala de Hawthorne">
          {(Object.keys(FOCUS_META) as HawthorneFocusId[]).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={focus === id}
              onClick={() => selectFocus(id)}
              className={
                'rounded-full border px-3 py-1 text-xs font-medium transition-colors ' +
                (focus === id
                  ? 'border-[#143f37] bg-[#143f37] text-white'
                  : 'border-border bg-surface text-text-secondary hover:text-text-primary')
              }
            >
              {FOCUS_META[id].label}
            </button>
          ))}
        </div>
        <p aria-live="polite" className="text-xs text-text-secondary">
          {FOCUS_META[focus].caption}
        </p>
      </div>

      {/* 2. Simulador Hawthorne (controla a luz física 3D acima!) + Enfoque Sociotécnico */}
      <div className="space-y-3 border-t border-border/50 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-text-primary">
              Controle a Iluminação Real da Sala e o Ganho Sociotécnico
            </h4>
            <p className="text-xs text-text-secondary">
              Abaixe a luz abaixo de 25% mantendo Atenção Social ALTA: observe as luminárias 3D escurecerem enquanto a equipe mantém alto desempenho.
            </p>
          </div>
          {sim.hawthorneObserved && (
            <span
              data-testid="psic-u1-hawthorne-badge"
              className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
            >
              Efeito Hawthorne observado ✓
            </span>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-surface-secondary/60 p-3.5">
            <div className="text-[11px] text-text-muted">Iluminação da Sala</div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-text-primary">{lightPct}%</div>
          </div>
          <div className="rounded-2xl bg-surface-secondary/60 p-3.5">
            <div className="text-[11px] text-text-muted">Desempenho (ilustrativo)</div>
            <div data-testid="psic-u1-prod" className="mt-1 text-xl font-bold font-mono tabular-nums text-text-primary">
              {sim.productivityIndex}%
            </div>
          </div>
          <div className="rounded-2xl bg-surface-secondary/60 p-3.5">
            <div className="text-[11px] text-text-muted">Bem-estar &amp; Autonomia</div>
            <div data-testid="psic-u1-wellbeing" className="mt-1 text-xl font-bold font-mono tabular-nums text-text-primary">
              {sim.wellbeingIndex}%
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 text-xs">
          <label className="rounded-xl border border-border/60 bg-surface-secondary/30 p-3">
            <div className="flex justify-between font-medium"><span>Intensidade da Luz (3D)</span><span className="font-mono">{lightPct}%</span></div>
            <input type="range" min={10} max={100} step={5} value={lightPct} onChange={(e) => setLightPct(Number(e.target.value))} className="mt-2 w-full accent-[#d28546]" />
          </label>
          <div className="rounded-xl border border-border/60 bg-surface-secondary/30 p-3 space-y-1.5">
            <span className="font-medium text-text-primary block">Escuta &amp; Grupo (Hawthorne)</span>
            <div className="grid grid-cols-2 gap-1.5">
              {(['alta', 'baixa'] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={attention === a}
                  onClick={() => setAttention(a)}
                  className={
                    'rounded-lg border py-1.5 text-[11px] font-semibold ' +
                    (attention === a
                      ? 'border-[#143f37] bg-[#143f37] text-white'
                      : 'border-border bg-surface text-text-secondary')
                  }
                >
                  {a === 'alta' ? 'Alta' : 'Baixa'}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-border/60 bg-surface-secondary/30 p-3 space-y-1.5">
            <span className="font-medium text-text-primary block">Sistema Sociotécnico (Eric Trist)</span>
            <button
              type="button"
              aria-pressed={autonomy}
              onClick={() => setAutonomy((v) => !v)}
              className={
                'w-full rounded-lg border py-1.5 text-[11px] font-semibold ' +
                (autonomy
                  ? 'border-[#143f37] bg-[#143f37] text-white'
                  : 'border-border bg-surface text-text-secondary')
              }
            >
              {autonomy ? 'Autonomia de equipe ligada ✓' : 'Ativar autonomia (Tavistock)'}
            </button>
          </div>
        </div>
      </div>

      {/* 3. Linha do tempo das 3 fases */}
      <div className="space-y-3 border-t border-border/50 pt-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Fases da Psicologia do Trabalho">
          {(Object.keys(PSIC_PHASES) as PsicPhaseId[]).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={phase === id}
              onClick={() => {
                setPhase(id);
                if (id === 'industrial') setAutonomy(false);
                if (id !== 'industrial') setAutonomy(true);
              }}
              className={
                'rounded-full px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ' +
                (phase === id
                  ? 'bg-[#143f37] text-white'
                  : 'border border-border bg-surface-secondary/50 text-text-secondary hover:text-text-primary')
              }
            >
              {PSIC_PHASES[id].title}
            </button>
          ))}
        </div>

        <div aria-live="polite" className="grid gap-3 rounded-2xl bg-surface-secondary/50 p-4 sm:grid-cols-2">
          <div>
            <span className="text-[11px] font-mono text-text-muted">{info.period} · {info.pioneers}</span>
            <h4 className="mt-0.5 text-base font-bold text-text-primary">{info.title}</h4>
            <p className="mt-1 text-xs leading-relaxed text-text-secondary">{info.workerView}</p>
          </div>
          <div className="border-t border-border/50 pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0 text-xs space-y-1.5">
            <p className="text-text-primary"><strong>Marco de prova:</strong> {info.keyMilestone}</p>
            <p className="text-text-secondary"><strong>Na prática:</strong> {info.practiceImpact}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
