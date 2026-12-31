'use client';

import dynamic from 'next/dynamic';
import React, { useState } from 'react';
import { TrackDefinition, TrackModuleItem } from './types';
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
import { enemLessonReadiness } from './labs/enemLabPolicy';
import { resolveEnemTopic } from '@/lib/education/learningV2';

interface EnemSubjectTop5 {
  id: string;
  subject: string;
  area: string;
  icon: string;
  source: string;
  top5: string[];
}

const ENEM_SUBJECTS_TOP5: EnemSubjectTop5[] = [
  {
    id: 'mat',
    subject: 'Matemática',
    area: 'Matemática',
    icon: 'calculate',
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
    source: 'Matriz Inep C3/C5',
    top5: [
      'Contratualismo: Hobbes, Locke e Rousseau',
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

const EnemStrategyHub = dynamic(() => import('./EnemStrategyHub').then(m => m.EnemStrategyHub), { ssr: false });
const ENEM_TABS = [
  { id: 'visao-geral', label: 'Aulas', icon: 'menu_book' },
  { id: 'cronograma', label: 'Cronograma', icon: 'calendar_month' },
  { id: 'pratica', label: 'Prática adaptativa', icon: 'quiz' },
  { id: 'questoes', label: 'Questões ENEM', icon: 'fact_check' },
  { id: 'redacao', label: 'Redação', icon: 'edit_note' },
  { id: 'revisoes', label: 'Revisões', icon: 'psychology' },
  { id: 'estrategia', label: 'Estratégia', icon: 'flag' },
] as const;
type EnemTab = typeof ENEM_TABS[number]['id'];

export function EnemHub({ trackDef, trackItems, onStartStudy, onStartModule }: EnemHubProps) {
  const accent = getTrackAccent(trackDef.id);
  const {
    enemView: view,
    setEnemView: setView,
    isCronogramaConfigured,
    cronogramaPlan,
    setCronogramaPlan,
    markCronogramaOnboardingSeen,
  } = useEducationPanel();
  const { reconcileEducationBlocks, addExternalItem, items: agendaItems } = useAgenda();
  const { triggerIslandNotification } = useShell();
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('mat');
  const cronograma = trackDef.cronograma ?? [];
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

  const [section, setSection] = useState<Exclude<EnemTab, 'cronograma'>>('visao-geral');
  const [visited, setVisited] = useState<EnemTab[]>(['visao-geral']);
  const tab: EnemTab = view === 'cronograma' ? 'cronograma' : section;
  const selectTab = (next: EnemTab) => {
    setVisited(prev => prev.includes(next) ? prev : [...prev, next]);
    if (next === 'cronograma') setView('cronograma');
    else { setSection(next); setView('visao-geral'); }
  };
  return (
    <div className="flex flex-col gap-6">
      <div id="enem-subnav" role="tablist" aria-label="Navegação do ENEM"
        className="flex flex-wrap gap-1 p-1 bg-surface-secondary/70 border border-border/60 rounded-xl w-full min-w-0"
        onKeyDown={e => {
          const index = ENEM_TABS.findIndex(t => t.id === tab);
          const next = e.key === 'ArrowRight' ? (index + 1) % ENEM_TABS.length : e.key === 'ArrowLeft' ? (index + ENEM_TABS.length - 1) % ENEM_TABS.length : e.key === 'Home' ? 0 : e.key === 'End' ? ENEM_TABS.length - 1 : -1;
          if (next < 0) return;
          e.preventDefault();
          selectTab(ENEM_TABS[next].id);
          document.getElementById('enem-tab-' + ENEM_TABS[next].id)?.focus();
        }}>
        {ENEM_TABS.map(t => <button key={t.id} type="button" id={'enem-tab-' + t.id} role="tab"
          aria-selected={tab === t.id} aria-controls={'enem-panel-' + t.id} tabIndex={tab === t.id ? 0 : -1}
          onClick={() => selectTab(t.id)}
          className={`min-w-0 flex gap-1.5 items-center rounded-lg px-3 py-2 text-[12px] font-medium transition-colors ${tab === t.id ? 'bg-surface text-text-primary shadow-subtle font-semibold' : 'text-text-secondary hover:text-text-primary'}`}>
          <span className="material-symbols-outlined text-[15px] shrink-0" aria-hidden="true">{t.icon}</span>{t.label}
        </button>)}
      </div>

      <div className="min-w-0">
        <div id="enem-panel-visao-geral" role="tabpanel" aria-labelledby="enem-tab-visao-geral" hidden={tab !== 'visao-geral'}>
            <div className="flex flex-col gap-4">
            {/* ================= MAPA POR MATÉRIA: TOP 5 TÓPICOS QUE MAIS CAEM ================= */}
            <section aria-label="Aulas por matéria" className="rounded-2xl border border-border/70 bg-surface p-4 sm:p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="space-y-0.5">
                  <h3 className="text-[15px] font-bold text-text-primary">
                    Aulas por matéria
                  </h3>
                </div>
                <span className="text-[10.5px] font-mono text-text-muted">{activeSubject.source}</span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {ENEM_SUBJECTS_TOP5.filter(s => s.id !== 'red').map((s) => (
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
                  const readiness = moduleId && trackItems.some(m => m.id === moduleId)
                    ? enemLessonReadiness(moduleId)
                    : 'pending';
                  const available = readiness !== 'pending';
                  return (
                  <div
                    key={topic}
                    className="p-3 rounded-xl bg-surface-secondary/45 border border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-[13px] font-medium text-text-primary">{topic}</span>
                      {readiness === 'needs-improvement' && <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-text-secondary">Precisa de melhoria</span>}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={!available}
                        onClick={() => { if (moduleId && available) handleScheduleSubjectTopic(activeSubject, topic, moduleId); }}
                        className="px-2.5 py-1 rounded-full bg-surface border border-border/70 text-[11px] text-text-secondary hover:text-text-primary whitespace-nowrap disabled:opacity-40"
                      >
                        + Agenda
                      </button>
                      <button
                        type="button"
                        disabled={!available}
                        onClick={() => { if (moduleId && available) onStartModule?.(moduleId); }}
                        className="px-3 py-1 rounded-full bg-medusa-primary text-[#1C2420] text-[11px] font-semibold hover:opacity-95 whitespace-nowrap disabled:bg-surface-secondary disabled:text-text-muted disabled:cursor-not-allowed"
                      >
                        {available ? "Abrir aula" : "Pendente"}
                      </button>
                    </div>
                  </div>
                ); })}
              </div>
            </section>

            </div>
        </div>
        <div id="enem-panel-pratica" role="tabpanel" aria-labelledby="enem-tab-pratica" hidden={tab !== 'pratica'}>
          {visited.includes('pratica') && <EnemAdaptivePractice />}
        </div>
        {/* Keep user answers and essay draft mounted when switching activity tabs. */}
        <div id="enem-panel-questoes" role="tabpanel" aria-labelledby="enem-tab-questoes" hidden={tab !== 'questoes'}>
          {visited.includes('questoes') && <EnemRealPracticePanel mode="questoes" />}
        </div>
        <div id="enem-panel-redacao" role="tabpanel" aria-labelledby="enem-tab-redacao" hidden={tab !== 'redacao'}>
          {visited.includes('redacao') && <div className="flex flex-col gap-4">
            <p className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-text-secondary">Aula de estrutura e argumentação · Pendente</p>
            <EnemRealPracticePanel mode="redacao" />
          </div>}
        </div>
        <div id="enem-panel-revisoes" role="tabpanel" aria-labelledby="enem-tab-revisoes" hidden={tab !== 'revisoes'}>
          {visited.includes('revisoes') && <div className="flex flex-col gap-5">
            {/* Revisões disponíveis em todas as 5 áreas do ENEM */}
            <section className="rounded-2xl border border-border/70 bg-surface p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="text-[14.5px] font-bold text-text-primary">Mapa de Lacunas por Área</h3>
                <span className="text-[11px] font-mono text-text-muted">
                  Baseado no seu desempenho real ({completedModules.length}/{trackItems.length} aulas concluídas)
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                {(['Matemática', 'Natureza', 'Humanas', 'Linguagens', 'Redação'] as const).map((areaName) => {
                  const areaSubjects = ENEM_SUBJECTS_TOP5.filter((s) => s.area === areaName);
                  const firstSubj = areaSubjects[0];
                  const mappedModuleId = firstSubj ? resolveEnemTopic(firstSubj.id, 0) : null;
                  const firstModuleId = mappedModuleId && enemLessonReadiness(mappedModuleId) !== 'pending' && trackItems.some(m => m.id === mappedModuleId) ? mappedModuleId : null;
                  const areaDone = completedModules.filter((m) =>
                    areaSubjects.some((s) => m.title.toLowerCase().includes(s.subject.toLowerCase().slice(0, 4))),
                  ).length;
                  return (
                    <div
                      key={areaName}
                      className="p-3 rounded-xl bg-surface-secondary/45 border border-border/60 flex flex-col justify-between gap-2"
                    >
                      <div className="space-y-0.5">
                        <span className="text-[12.5px] font-semibold text-text-primary block">{areaName}</span>
                        <span className="text-[11px] font-mono text-text-muted">
                          {areaDone > 0 ? `${areaDone} revisada(s)` : 'Sem domínio comprovado'}
                        </span>
                      </div>
                      {firstModuleId && (
                        <button
                          type="button"
                          onClick={() => onStartModule?.(firstModuleId)}
                          className="self-start px-2.5 py-1 rounded-full bg-surface border border-border/70 hover:border-[#94DFC8] text-[11px] font-semibold text-text-primary"
                        >
                          Revisar área
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <FsrsReviewDeck domain="enem" defaultSubject={activeSubject.subject} />

            {/* Linha do Tempo Real (separada do Mapa de Lacunas) */}
            <CompletedActivityList
              sectionId="enem-completed-activities"
              title="Linha do tempo real de estudos"
              accent={accent}
              items={completedModules.map((m) => ({
                id: m.id,
                title: m.title,
                subtitle: m.code,
                completedAt: m.date,
                durationMinutes: undefined,
              }))}
            />
          </div>}
        </div>
        <div id="enem-panel-estrategia" role="tabpanel" aria-labelledby="enem-tab-estrategia" hidden={tab !== 'estrategia'}>
          {visited.includes('estrategia') && <EnemStrategyHub onStartStudy={() => onStartStudy?.(false)} />}
        </div>
        <div id="enem-panel-cronograma" role="tabpanel" aria-labelledby="enem-tab-cronograma" hidden={tab !== 'cronograma'}>
        {tab === 'cronograma' && (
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
    </div>
  );
}
