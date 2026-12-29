'use client';

import dynamic from 'next/dynamic';
import React, { useState } from 'react';
import { TrackDefinition, TrackModuleItem } from './types';
import { TrackModuleList } from './TrackModuleList';
import { EnemCronogramaView } from './EnemCronogramaView';
import { CompletedActivityList } from './CompletedActivityList';
import { FsrsReviewDeck } from './FsrsReviewDeck';
import { EnemAdaptivePractice } from './EnemAdaptivePractice';
import { EnemRealPracticePanel } from './EnemRealPracticePanel';
import { useEducationPanel } from '@/context/EducationPanelContext';
import { useAgenda } from '@/context/AgendaContext';
import { useShell } from '@/context/ShellContext';
import { intervalosOcupados } from '@/lib/agendaBusy';
import { CronogramaOnboarding } from './CronogramaOnboarding';
import { gerarBlocosAgendaSemana } from './cronogramaPlanner';
import { getTrackAccent } from './trackAccent';
import { computeSafeStudyDate, getStudyPaceConfig, loadStudyPaceMode } from './studyDeadlines';
import { playFeedback } from '@/lib/audioFeedback';
import { resolveEnemTopic } from '@/lib/education/learningV2';

interface EnemSubjectTop5 {
  id: string;
  subject: string;
  area: string;
  icon: string;
  moduleId: string;
  source: string;
  top5: string[];
}

const ENEM_SUBJECTS_TOP5: EnemSubjectTop5[] = [
  {
    id: 'mat',
    subject: 'Matemática',
    area: 'Matemática',
    icon: 'calculate',
    moduleId: 'enem-mod-1',
    source: 'Matriz Inep',
    top5: [
      'Proporcionalidade, Regra de Três e Escalas',
      'Estatística: Média, Mediana, Moda e Gráficos',
      'Geometria Plana: Áreas e Semelhança',
      'Geometria Espacial: Prismas, Cilindros e Volumes',
      'Funções de 1º e 2º grau',
    ],
  },
  {
    id: 'bio',
    subject: 'Biologia',
    area: 'Natureza',
    icon: 'eco',
    moduleId: 'enem-mod-5',
    source: 'Matriz Inep',
    top5: [
      'Ecologia: Cadeias, Eutrofização e Impactos',
      'Fisiologia Humana e Sistemas do Corpo',
      'Genética, DNA e herança',
      'Citologia: Organelas e Transporte de Membrana',
      'Programas de Saúde, Vacinas e Imunologia',
    ],
  },
  {
    id: 'fis',
    subject: 'Física',
    area: 'Natureza',
    icon: 'bolt',
    moduleId: 'enem-mod-5',
    source: 'Matriz Inep',
    top5: [
      'Eletrodinâmica: Potência, Circuitos e kWh',
      'Mecânica: Cinemática, Leis de Newton e Energia',
      'Ondulatória: v = λ·f, Refração e Acústica',
      'Termologia e Calorimetria (Trocas de Calor)',
      'Óptica geométrica e hidrostática',
    ],
  },
  {
    id: 'qui',
    subject: 'Química',
    area: 'Natureza',
    icon: 'science',
    moduleId: 'enem-mod-5',
    source: 'Matriz Inep',
    top5: [
      'Funções orgânicas e esterificação',
      'Estequiometria e Cálculos Químicos',
      'Soluções, Concentração e pH (Ácidos/Bases)',
      'Termoquímica e Eletroquímica (Pilhas)',
      'Forças Intermoleculares e Separação de Misturas',
    ],
  },
  {
    id: 'ling',
    subject: 'Linguagens',
    area: 'Linguagens',
    icon: 'menu_book',
    moduleId: 'enem-mod-3',
    source: 'Matriz Inep C1/C6/C8',
    top5: [
      'Competência Leitora e Interpretação',
      'Funções da Linguagem (Jakobson) e Gêneros Textuais',
      'Variação Linguística e Adequação Situacional',
      'Modernismo, Realismo e Arte Contemporânea',
      'Inglês Instrumental: Leitura e Inferência',
    ],
  },
  {
    id: 'hist',
    subject: 'História',
    area: 'Humanas',
    icon: 'history_edu',
    moduleId: 'enem-mod-4',
    source: 'Matriz Inep',
    top5: [
      'Era Vargas e Estado Novo',
      'Brasil Colonial: Escravidão, Açúcar e Mineração',
      'Segundo Reinado, Abolição e Proclamação da República',
      'Regime Militar (1964–1985) e Redemocratização',
      'Revolução Industrial, Antiguidade Clássica e Guerras',
    ],
  },
  {
    id: 'geo',
    subject: 'Geografia',
    area: 'Humanas',
    icon: 'public',
    moduleId: 'enem-mod-4',
    source: 'Matriz Inep',
    top5: [
      'Urbanização brasileira e segregação',
      'Geografia Agrária, Agronegócio e Conflitos no Campo',
      'Meio Ambiente, Biomas Brasileiros e Clima',
      'Globalização, Blocos Econômicos e Geopolítica',
      'Fontes de Energia e Cartografia/Escalas',
    ],
  },
  {
    id: 'fil',
    subject: 'Filosofia & Sociologia',
    area: 'Humanas',
    icon: 'gavel',
    moduleId: 'enem-mod-4',
    source: 'Matriz Inep C3/C5',
    top5: [
      'Contratualismo: Hobbes, Locke e Rousseau (aula integrada de Humanas)',
      'Ética, Cidadania, Direitos Humanos e Democracia',
      'Filosofia Antiga: Sócrates, Platão e Aristóteles',
      'Trabalho, Indústria Cultural e Desigualdade Social',
      'Movimentos Sociais, Cultura e Identidade',
    ],
  },
  {
    id: 'red',
    subject: 'Redação',
    area: 'Redação',
    icon: 'draw',
    moduleId: 'enem-mod-6',
    source: 'Cartilha Inep/MEC',
    top5: [
      'C1: Norma culta',
      'C2: Tema completo + Repertório produtivo',
      'C3: Seleção e organização dos argumentos',
      'C4: Conectivos inter e intraparágrafos',
      'C5: Proposta de intervenção detalhada e articulada',
    ],
  },
];

interface EnemHubProps {
  trackDef: TrackDefinition;
  trackItems: TrackModuleItem[];
  onStartStudy?: (simulateError?: boolean) => void;
  onStartModule?: (moduleId: string) => void;
}

const SIMULADO_STATUS_STYLE: Record<string, string> = {
  planejado: 'bg-surface-secondary text-text-muted border-border/60',
  concluido: 'bg-[#94DFC8]/18 text-[#2E7D6A] dark:text-[#94DFC8] border-[#94DFC8]/35',
  atrasado: 'bg-[#F0A8B0]/20 text-[#B95C68] dark:text-[#F0A8B0] border-[#F0A8B0]/45',
};
const SIMULADO_STATUS_LABEL: Record<string, string> = {
  planejado: 'Programado',
  concluido: 'Realizado',
  atrasado: 'Atrasado',
};

/**
 * Hub do ENEM — trilha orientada a PLANEJAMENTO. "Visão Geral" mostra os conteúdos por
 * habilidade, os simulados (como atividade real e visível, não escondida dentro do Cronograma)
 * e o que já foi concluído; "Cronograma" é a subexperiência própria de planejamento temporal.
 */
const Explore = dynamic(() => import('./labs/Explore'));

export function EnemHub({ trackDef, trackItems, onStartStudy, onStartModule }: EnemHubProps) {
  const accent = getTrackAccent(trackDef.id);
  const {
    enemView: view,
    setEnemView: setView,
    isCronogramaConfigured,
    cronogramaPlan,
    setCronogramaPlan,
    markCronogramaOnboardingSeen,
    openReviewModal,
  } = useEducationPanel();
  const { reconcileEducationBlocks, addExternalItem, items: agendaItems } = useAgenda();
  const { triggerIslandNotification } = useShell();
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('mat');
  const cronograma = trackDef.cronograma ?? [];
  const simulados = cronograma.filter((b) => b.activityType === 'simulado');
  const completedModules = trackItems.filter((m) => m.status === 'completed');
  const activeSubject = ENEM_SUBJECTS_TOP5.find((s) => s.id === selectedSubjectId) ?? ENEM_SUBJECTS_TOP5[0];

  const handleScheduleSubjectTopic = (subj: EnemSubjectTop5, topicText: string, moduleId: string) => {
    const pace = loadStudyPaceMode();
    const cfg = getStudyPaceConfig(pace);
    const duration = cfg.agendaDurationMinutes > 0 ? cfg.agendaDurationMinutes : 25;
    const isoDate = computeSafeStudyDate(1, cfg.skipHolidays);
    addExternalItem({
      id: `enem-subj-${subj.id}-${isoDate}-${topicText.slice(0, 14).toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
      title: `ENEM ${subj.subject}: ${topicText.split('(')[0].trim()}`,
      kind: 'time_block',
      domain: 'education',
      categoryId: 'cat-education',
      colorId: 'amber',
      date: isoDate,
      startTime: cfg.defaultStartTime,
      endTime: cfg.defaultEndTime,
      durationMinutes: duration,
      source: { sourceType: 'education_session', sourceId: moduleId, sourceLabel: `ENEM · ${subj.subject}` },
      status: 'scheduled',
      description: `Tópico de estudo (${subj.source}). Bloco de ${duration} min no ritmo ${cfg.label}.`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    playFeedback('success');
    const [, mm, dd] = isoDate.split('-');
    triggerIslandNotification({
      title: `${subj.subject} na Agenda (${dd}/${mm})`,
      desc: `${topicText.split('(')[0].trim()} · ${duration} min`,
      badge: 'Agenda ',
      state: 'success',
      durationMs: 3600,
    });
  };

  const [explore,setExplore] = useState(false);
  return (
    <div className="flex flex-col gap-6">
      <div
        id="enem-subnav"
        role="tablist"
        aria-label="Navegação do ENEM"
        className="flex items-center gap-1 p-1 bg-surface-secondary/70 border border-border/60 rounded-xl w-fit"
      >
        <button
          type="button"
          id="enem-tab-visao-geral"
          role="tab"
          aria-selected={view === 'visao-geral'}
          onClick={() => setView('visao-geral')}
          className={`px-3.5 py-1.5 rounded-lg text-[12px] font-medium transition-all flex items-center gap-1.5 ${
            view === 'visao-geral'
              ? 'bg-surface text-text-primary shadow-subtle font-semibold'
              : 'text-text-muted hover:text-text-primary'
          }`}
        >
          <span className="material-symbols-outlined text-[15px]">dashboard</span>
          Visão Geral
        </button>
        <button
          type="button"
          id="enem-tab-cronograma"
          role="tab"
          aria-selected={view === 'cronograma'}
          onClick={() => setView('cronograma')}
          className={`px-3.5 py-1.5 rounded-lg text-[12px] font-medium transition-all flex items-center gap-1.5 ${
            view === 'cronograma'
              ? 'bg-surface text-text-primary shadow-subtle font-semibold'
              : 'text-text-muted hover:text-text-primary'
          }`}
        >
          <span className="material-symbols-outlined text-[15px]">calendar_month</span>
          Cronograma
        </button>
      </div>

      <div key={view} className="study-stage-enter flex flex-col gap-6">
        {view === 'visao-geral' && (
          <>
            <details onToggle={e=>setExplore(e.currentTarget.open)}>
              <summary className="cursor-pointer text-sm font-semibold py-3">Laboratório de exatas · Molas e parábolas</summary>
              {explore && <Explore />}
            </details>
            {simulados.length > 0 && (
              <section id="enem-simulados" aria-label="Simulados" className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-mono font-medium uppercase tracking-widest text-text-muted">
                      Simulados
                    </span>
                    <div className="h-px bg-border/60 w-16" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setView('cronograma')}
                    className={`text-[11px] font-mono ${accent.text} hover:opacity-80 flex items-center gap-1`}
                  >
                    Ver no Cronograma
                    <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {simulados.map((s) => (
                    <div
                      key={s.id}
                      className="p-3.5 rounded-xl border border-border/60 bg-surface/70 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className={`material-symbols-outlined text-[18px] ${accent.text} flex-shrink-0`}>
                          quiz
                        </span>
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono text-text-muted">{s.date} · {s.weekday}</div>
                          <div className="text-[13px] font-semibold text-text-primary truncate">{s.topic}</div>
                        </div>
                      </div>
                      <span
                        className={`flex-shrink-0 text-[9px] font-mono font-semibold uppercase px-2 py-0.5 rounded border ${SIMULADO_STATUS_STYLE[s.status]}`}
                      >
                        {SIMULADO_STATUS_LABEL[s.status]}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-secondary/50 border border-border/60 text-[11.5px] text-text-secondary">
              <span className="material-symbols-outlined text-[16px] text-medusa-primary shrink-0">verified</span>
              <span>
                Seleção de estudo baseada no escopo da Matriz/Cartilha Inep. Aulas pendentes não abrem conteúdo de outra matéria.
              </span>
            </div>

            {/* ================= MAPA POR MATÉRIA: TOP 5 TÓPICOS QUE MAIS CAEM ================= */}
            <section aria-label="Top 5 Tópicos por Matéria no ENEM" className="rounded-2xl border border-border/70 bg-surface p-4 sm:p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-medusa-primary font-bold">
                    Tópicos de preparação
                  </span>
                  <h3 className="text-[15px] font-bold text-text-primary">
                    Mapa de conteúdos por matéria
                  </h3>
                </div>
                <span className="text-[10.5px] font-mono text-text-muted">{activeSubject.source}</span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {ENEM_SUBJECTS_TOP5.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedSubjectId(s.id);
                      playFeedback('navigation');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-[11.5px] font-medium border transition-colors flex items-center gap-1.5 ${
                      selectedSubjectId === s.id
                        ? 'bg-medusa-primary text-[#1C2420] border-medusa-primary font-semibold'
                        : 'bg-surface-secondary/60 text-text-secondary border-border/60 hover:text-text-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]">{s.icon}</span>
                    <span>{s.subject}</span>
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-2">
                {activeSubject.top5.map((topic, idx) => {
                  const moduleId = resolveEnemTopic(activeSubject.id, idx);
                  const available = !!moduleId && trackItems.some(m => m.id === moduleId);
                  return (
                  <div
                    key={topic}
                    className="p-3 rounded-xl bg-surface-secondary/45 border border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-medusa-primary/15 border border-medusa-primary/35 text-medusa-primary font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-[13px] font-medium text-text-primary">{topic}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={!available}
                        onClick={() => { if (moduleId && available) handleScheduleSubjectTopic(activeSubject, topic, moduleId); }}
                        className="px-2.5 py-1 rounded-full bg-surface border border-border/70 text-[11px] text-text-secondary hover:text-text-primary whitespace-nowrap"
                      >
                        + Agenda
                      </button>
                      <button
                        type="button"
                        disabled={!available}
                        onClick={() => { if (moduleId && available) onStartModule?.(moduleId); }}
                        className="px-3 py-1 rounded-full bg-medusa-primary text-[#1C2420] text-[11px] font-semibold hover:opacity-95 whitespace-nowrap"
                      >
                        {available ? "Abrir aula" : "Aula pendente"}
                      </button>
                    </div>
                  </div>
                ); })}
              </div>
            </section>

            <EnemAdaptivePractice />
            <EnemRealPracticePanel />

            <FsrsReviewDeck domain="enem" defaultSubject={activeSubject.subject} />

            <TrackModuleList
              title={`Trilha de Alta Incidência · ${trackDef.name}`}
              domainLabel={trackDef.domainLabel}
              items={trackItems}
              accent={accent}
              onSelectModule={(item) => onStartModule?.(item.id)}
              onReviewModule={(item) =>
                openReviewModal({
                  id: item.id,
                  title: item.title,
                  subtitle: item.code,
                  completedAt: item.date,
                })
              }
            />

            <CompletedActivityList
              sectionId="enem-completed-activities"
              title={`Aulas Concluídas · ${trackDef.name}`}
              accent={accent}
              items={completedModules.map((m) => ({
                id: m.id,
                title: m.title,
                subtitle: m.code,
                completedAt: m.date,
                durationMinutes: undefined,
              }))}
            />
          </>
        )}
        {view === 'cronograma' && (
          !isCronogramaConfigured ? (
            <CronogramaOnboarding
              onFinish={(newPlan, diasReais) => {
                setCronogramaPlan(newPlan);
                markCronogramaOnboardingSeen();
                if (diasReais && diasReais.length > 0) {
                  const blocos = gerarBlocosAgendaSemana(newPlan, diasReais, new Date(), intervalosOcupados(agendaItems, new Date(), 8, (it) => it.source?.sourceType === 'education_session'));
                  reconcileEducationBlocks(blocos);
                }
              }}
            />
          ) : (
            <EnemCronogramaView blocks={cronograma} onStartStudy={onStartStudy} plan={cronogramaPlan} />
          )
        )}
      </div>
    </div>
  );
}
