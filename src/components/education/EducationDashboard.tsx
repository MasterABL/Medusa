'use client';

import React, { useEffect, useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { StudyTrack, LessonViewMode } from './types';
import { TRACK_DEFINITIONS } from './educationFixtures';
import { getRealModuleLesson } from './admRealLessons';
import { resolveTrackModuleId } from '@/lib/education/contextIsolation';
import {
  computeDeadlineMeta,
  computeSafeStudyDate,
  getStudyPaceConfig,
  loadStudyDeadlines,
  loadStudyPaceMode,
  markDeadlineDoneById,
  rescheduleDeadlineFromToday,
  saveStudyPaceMode,
  skipStudyDeadline,
  StudyDeadlineItem,
  StudyPaceMode,
} from './studyDeadlines';
import { FaculdadeHub } from './FaculdadeHub';
import { useEducationPanel } from '@/context/EducationPanelContext';
import { useShell } from '@/context/ShellContext';
import { useAgenda } from '@/context/AgendaContext';
import { getTrackAccent } from './trackAccent';
import { playFeedback } from '@/lib/audioFeedback';

// Lazy loading das abas secundárias e trilhas — reduz fortemente o First Load JS!
const EnglishHub = dynamic(() => import('./EnglishHub').then((m) => m.EnglishHub), { ssr: false });
const EnemHub = dynamic(() => import('./EnemHub').then((m) => m.EnemHub), { ssr: false });
const AacCalculatorView = dynamic(() => import('./AacCalculatorView').then((m) => m.AacCalculatorView), { ssr: false });
const BolsasEstagiosView = dynamic(() => import('./BolsasEstagiosView').then((m) => m.BolsasEstagiosView), { ssr: false });
const EducacaoFrentesPanel = dynamic(() => import('./EducacaoFrentesPanel').then((m) => m.EducacaoFrentesPanel), { ssr: false });
const UnifiedTrackScheduleView = dynamic(() => import('./UnifiedTrackScheduleView').then((m) => m.UnifiedTrackScheduleView), { ssr: false });

// Ordem espacial fixa das trilhas (DESIGN.md §5.1): ENEM(0) → Faculdade(1) → Inglês(2).
// Controla a DIREÇÃO do carrossel — não é o mesmo índice usado como StudyTrack.
const TRACK_SPATIAL_ORDER: Record<StudyTrack, number> = {
  vestibular: 0,
  faculdade: 1,
  ingles: 2,
};

const TRACK_EXIT_MS = 100;
const TRACK_ENTER_MS = 260;

interface EducationDashboardProps {
  currentTrack: StudyTrack;
  onSelectTrack: (track: StudyTrack) => void;
  onStartStudy: (simulateError?: boolean, moduleId?: string, preferredViewMode?: LessonViewMode) => void;
  onStartModule?: (moduleId: string, preferredViewMode?: LessonViewMode) => void;
  isSessionCompleted: boolean;
  completedScore?: number;
  interruptedSession?: {
    track: StudyTrack;
    moduleId?: string | null;
    currentTimeSeconds: number;
    viewMode: LessonViewMode;
  } | null;
  onResumeInterruptedSession?: () => void;
  onDiscardInterruptedSession?: () => void;
  completedModules?: string[];
  lastOpenedLesson?: {
    track: StudyTrack;
    moduleId: string;
    discipline: string;
    topic: string;
    viewMode: LessonViewMode;
  } | null;
  onResumeLastOpened?: () => void;
}

export function EducationDashboard({
  currentTrack,
  onSelectTrack,
  onStartStudy,
  onStartModule,
  isSessionCompleted,
  completedScore = 80,
  interruptedSession,
  onResumeInterruptedSession,
  onDiscardInterruptedSession,
  completedModules = [],
  lastOpenedLesson,
  onResumeLastOpened,
}: EducationDashboardProps) {
  const [eduSection, setEduSection] = useState<'trilhas' | 'cronograma_geral' | 'frentes' | 'aac' | 'bolsas'>('trilhas');
  const [qaSimulateFailure, setQaSimulateFailure] = useState(false);
  const [qaPanelOpen, setQaPanelOpen] = useState(false);
  const [deadlines, setDeadlines] = useState<StudyDeadlineItem[]>([]);
  const [paceMode, setPaceMode] = useState<StudyPaceMode>('ferias');
  const islandNotifiedRef = useRef(false);
  const { triggerIslandNotification } = useShell();
  const { addExternalItem } = useAgenda();
  const { faculdadeDisciplineCode, openReviewModal } = useEducationPanel();

  useEffect(() => {
    const sync = () => setDeadlines(loadStudyDeadlines());
    const syncPace = () => setPaceMode(loadStudyPaceMode());
    sync();
    syncPace();
    window.addEventListener('medusa:study-deadlines-updated', sync);
    window.addEventListener('medusa:study-pace-updated', syncPace);
    return () => {
      window.removeEventListener('medusa:study-deadlines-updated', sync);
      window.removeEventListener('medusa:study-pace-updated', syncPace);
    };
  }, []);

  // Em Modo Normal, sinaliza apenas prazos oficiais atrasados na Dynamic Island (sem cobrança punitiva em férias/pausa)
  useEffect(() => {
    if (islandNotifiedRef.current || deadlines.length === 0 || paceMode !== 'normal') return;
    const overdue = deadlines.find(
      (d) => !d.completedAt && !d.skippedAt && d.origin === 'prazo_oficial' && computeDeadlineMeta(d).status === 'atrasada',
    );
    if (overdue) {
      const meta = computeDeadlineMeta(overdue);
      islandNotifiedRef.current = true;
      triggerIslandNotification({
        title: `Prazo oficial pendente`,
        desc: `${overdue.discipline} · ${overdue.title}`,
        badge: `${meta.daysOverdue}d`,
        state: 'attention',
        durationMs: 6000,
        actionLabel: overdue.kind === 'revisao' ? 'Revisar' : 'Abrir',
        onAction: () => {
          if (overdue.kind === 'revisao') {
            openReviewModal({
              id: overdue.moduleId,
              title: overdue.title,
              subtitle: overdue.discipline,
              completedAt: meta.dueLabel,
            });
          } else {
            onStartModule?.(overdue.moduleId);
          }
        },
      });
    }
  }, [deadlines, paceMode, onStartModule, openReviewModal, triggerIslandNotification]);

  // Motion de travessia entre trilhas (carrossel direcional, ver DESIGN.md §5.1). Fica local a
  // este componente — não duplica nem substitui a máquina de estados de EducationContainer
  // (Island processing/currentTrack continuam no dono real do estado). O clique só é repassado
  // ao pai (`onSelectTrack`) depois da fase de saída, então o conteúdo visível nunca fica "preso"
  // mostrando a trilha nova com o conteúdo antigo.
  const [transitionPhase, setTransitionPhase] = useState<'idle' | 'exiting' | 'entering'>('idle');
  const [transitionDirection, setTransitionDirection] = useState<'forward' | 'backward'>('forward');
  const transitionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleTrackClick = (track: StudyTrack) => {
    if (eduSection !== 'trilhas') {
      setEduSection('trilhas');
    }
    if (track === currentTrack) return;
    if (transitionTimeoutRef.current) {
      clearTimeout(transitionTimeoutRef.current);
    }
    const direction: 'forward' | 'backward' =
      TRACK_SPATIAL_ORDER[track] > TRACK_SPATIAL_ORDER[currentTrack] ? 'forward' : 'backward';
    setTransitionDirection(direction);
    setTransitionPhase('exiting');
    transitionTimeoutRef.current = setTimeout(() => {
      onSelectTrack(track);
      setTransitionPhase('entering');
      transitionTimeoutRef.current = setTimeout(() => {
        setTransitionPhase('idle');
      }, TRACK_ENTER_MS);
    }, TRACK_EXIT_MS);
  };

  const trackContentMotionClass =
    transitionPhase === 'exiting'
      ? transitionDirection === 'forward'
        ? 'track-exit-left'
        : 'track-exit-right'
      : transitionPhase === 'entering'
        ? transitionDirection === 'forward'
          ? 'track-enter-from-right'
          : 'track-enter-from-left'
        : '';
  // O painel de QA/Dev nunca é renderizado para usuários finais — só existe quando a própria URL
  // carrega `?qa=1` (usado exclusivamente pelos scripts de QA para alcançar o Error State
  // mandatório sem expor um controle de teste na experiência real do produto).
  const [isQaModeEnabled, setIsQaModeEnabled] = useState(false);
  useEffect(() => {
    setIsQaModeEnabled(new URLSearchParams(window.location.search).get('qa') === '1');
  }, []);

  const trackDef = TRACK_DEFINITIONS[currentTrack];
  const { lesson, modules } = trackDef;
  const accent = getTrackAccent(currentTrack);

  // BUG REAL CORRIGIDO: o hero "Próxima Ação" mostrava sempre Física II (trackDef.lesson fixo),
  // mesmo quando o usuário tinha selecionado outra disciplina no seletor da Faculdade logo
  // abaixo — a mesma seleção que já controlava o Hub e o Context Panel. Visualmente isso parecia
  // uma dessincronização (área principal "presa" na disciplina anterior). Agora o hero também lê
  // a disciplina selecionada como fonte única, igual ao resto da tela.
  const faculdadeDisciplines = trackDef.disciplines ?? [];
  const selectedFaculdadeDiscipline =
    currentTrack === 'faculdade'
      ? faculdadeDisciplines.find((d) => d.code === faculdadeDisciplineCode) ?? faculdadeDisciplines.find((d) => d.isActive)
      : undefined;
  const selectedDisciplineFirstModuleId =
    selectedFaculdadeDiscipline?.content.find((m) => m.status === 'in_progress')?.id ??
    selectedFaculdadeDiscipline?.content[0]?.id;
  const recommendedModuleId =
    resolveTrackModuleId({
      track: currentTrack,
      activeModuleId: currentTrack === 'faculdade' ? selectedDisciplineFirstModuleId : null,
      faculdadeDisciplineCode,
    }) ?? undefined;
  const recommendedRealLesson = getRealModuleLesson(recommendedModuleId);

  const paceConfig = getStudyPaceConfig(paceMode);

  const activeDeadlines = React.useMemo(() => {
    const open = deadlines.filter((d) => !d.completedAt && !d.skippedAt);
    if (paceMode === 'normal') {
      return [...open].sort((a, b) => {
        const aOff = a.origin === 'prazo_oficial' ? 0 : 1;
        const bOff = b.origin === 'prazo_oficial' ? 0 : 1;
        if (aOff !== bOff) return aOff - bOff;
        return a.dueDate.localeCompare(b.dueDate);
      });
    }
    return open;
  }, [deadlines, paceMode]);

  const visibleDeadlines = activeDeadlines.slice(0, paceConfig.maxVisibleQueue);

  const handleChangePaceMode = (next: StudyPaceMode) => {
    const cfg = getStudyPaceConfig(next);
    setPaceMode(next);
    saveStudyPaceMode(next);
    playFeedback('navigation');
    triggerIslandNotification({
      title: `Ritmo: ${cfg.label}`,
      desc: cfg.summaryText,
      badge: next === 'pausa' ? 'Off' : `${cfg.agendaDurationMinutes}m`,
      state: 'idle',
      durationMs: 3600,
    });
  };

  const handleRescheduleGentle = (item: StudyDeadlineItem, daysAhead = 2) => {
    const isoDate = computeSafeStudyDate(daysAhead, paceConfig.skipHolidays);
    const duration = paceConfig.agendaDurationMinutes > 0 ? paceConfig.agendaDurationMinutes : 25;
    rescheduleDeadlineFromToday(item.id, daysAhead, paceConfig.skipHolidays);
    addExternalItem({
      id: `edu-plan-${item.id}-${isoDate}`,
      title: `${item.kind === 'revisao' ? 'Revisão' : 'Aula'}: ${item.title}`,
      kind: 'time_block',
      domain: 'education',
      categoryId: 'cat-education',
      colorId: 'violet',
      date: isoDate,
      startTime: paceConfig.defaultStartTime,
      endTime: paceConfig.defaultEndTime,
      durationMinutes: duration,
      source: { sourceType: 'review', sourceId: item.moduleId, sourceLabel: `Educação · ${paceConfig.label}` },
      status: 'scheduled',
      description: `Agendado no ritmo ${paceConfig.label} (${duration} min, sem acúmulo retroativo). ${item.consequence}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    playFeedback('success');
    const [, mm, dd] = isoDate.split('-');
    triggerIslandNotification({
      title: `Agendado para ${dd}/${mm} (${duration} min)`,
      desc: `${item.discipline} · sincronizado na Agenda`,
      badge: 'Agenda ',
      state: 'success',
      durationMs: 3800,
    });
  };

  const handleSkipDeadline = (item: StudyDeadlineItem) => {
    skipStudyDeadline(item.id);
    playFeedback('navigation');
  };

  const handleCompleteDeadline = (item: StudyDeadlineItem) => {
    markDeadlineDoneById(item.id);
    playFeedback('success');
  };

  const heroDiscipline = recommendedRealLesson?.discipline ?? selectedFaculdadeDiscipline?.title ?? lesson.discipline;
  const heroTopic = recommendedRealLesson?.topic ?? selectedFaculdadeDiscipline?.focusTopic ?? lesson.topic;
  const heroObjective = recommendedRealLesson?.sessionObjective ?? selectedFaculdadeDiscipline?.focusObjective ?? lesson.sessionObjective;
  const heroDuration = recommendedRealLesson?.estimatedDuration ?? selectedFaculdadeDiscipline?.focusDuration ?? lesson.estimatedDuration;
  const heroHeading = heroTopic.toLowerCase().includes(heroDiscipline.toLowerCase())
    ? heroTopic
    : `${heroDiscipline} · ${heroTopic}`;
  const LEGACY_AGGREGATED_ENEM_IDS = new Set(['enem-mod-4', 'enem-mod-5']);
  const trackLastOpened = lastOpenedLesson && lastOpenedLesson.track === currentTrack ? lastOpenedLesson : null;
  const isLastOpenedLegacyAggregated = Boolean(
    trackLastOpened && LEGACY_AGGREGATED_ENEM_IDS.has(trackLastOpened.moduleId),
  );
  const canResumeTrackLastOpened = Boolean(
    trackLastOpened && !isLastOpenedLegacyAggregated && onResumeLastOpened,
  );

  const trackItems = modules.map((item) => {
    if (completedModules.includes(item.id)) {
      return {
        ...item,
        status: 'completed' as const,
        score: item.score || 'Concluído',
        date: 'Salvo',
      };
    }
    if (item.status === 'in_progress' && isSessionCompleted) {
      return {
        ...item,
        status: 'completed' as const,
        score: `${completedScore}%`,
        date: 'Concluído hoje',
      };
    }
    if (item.status === 'locked' && isSessionCompleted && item.id === modules[modules.findIndex(m => m.status === 'in_progress') + 1]?.id) {
      return {
        ...item,
        status: 'in_progress' as const,
        score: 'Próxima',
        date: 'Disponível para estudo',
      };
    }
    return item;
  });

  const [shortSleepMin, setShortSleepMin] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    fetch('/api/android/health', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive || !d?.ok || !Array.isArray(d.snapshots) || d.snapshots.length === 0) return;
        const mins = Number(d.snapshots[0]?.sleep_minutes || 0);
        if (mins > 0 && mins < 360) setShortSleepMin(mins);
      })
      .catch(() => null);
    return () => {
      alive = false;
    };
  }, []);

  const completedSet = new Set(completedModules);
  const allFaculdadeModules =
    currentTrack === 'faculdade' && faculdadeDisciplines.length > 0
      ? faculdadeDisciplines.flatMap((d) => d.content)
      : trackItems;
  const totalModulesCount = allFaculdadeModules.length;
  const completedCount =
    currentTrack === 'faculdade' && faculdadeDisciplines.length > 0
      ? allFaculdadeModules.filter((m) => m.status === 'completed' || completedSet.has(m.id)).length
      : trackItems.filter((i) => i.status === 'completed').length;
  const progressPercent = totalModulesCount > 0 ? Math.round((completedCount / totalModulesCount) * 100) : 0;

  // Rótulo "ENEM" por instrução explícita de produto (ENEM/Inglês/Faculdade). O id interno
  // permanece `vestibular` (StudyTrack) para não exigir uma migração de tipo mais ampla nesta
  // rodada — é só o texto exibido que muda, não a chave de dados.
  const tracks: { id: StudyTrack; label: string; icon: string }[] = [
    { id: 'faculdade', label: 'Faculdade', icon: 'school' },
    { id: 'ingles', label: 'Inglês', icon: 'translate' },
    { id: 'vestibular', label: 'ENEM', icon: 'assignment' },
  ];

  return (
    <div
      id="education-dashboard"
      className="orbita-education-dashboard study-stage-enter w-full flex flex-col gap-5 max-w-[1360px] mx-auto pb-16"
    >
      {shortSleepMin !== null && (
        <div className="px-4 py-3 rounded-2xl bg-[#C6B7F5]/20 border border-[#9C88DB]/45 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="material-symbols-outlined text-[18px] text-[#7663B8] dark:text-[#C6B7F5]">bedtime</span>
            <p className="text-[12.5px] text-text-primary">
              <strong>Noite curta ({Math.floor(shortSleepMin / 60)}h{String(shortSleepMin % 60).padStart(2, '0')}m)</strong> — hoje vale priorizar uma revisão leve de 15–20 min sem pressão.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShortSleepMin(null)}
            className="text-[11px] text-text-muted hover:text-text-primary"
          >
            Entendi
          </button>
        </div>
      )}
      {/* ================= 1. CABEÇALHO DO LEARNING OS & SUB-NAVEGAÇÃO (4 PILARES) ================= */}
      <section aria-label="Visão Geral de Educação" className="flex flex-col gap-4">
        {/* Sub-navegação da Educação */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-surface-secondary/70 border border-border/70 rounded-2xl shadow-subtle">
            <button
              type="button"
              id="btn-tab-edu-trilhas"
              onClick={() => setEduSection('trilhas')}
              className={`px-3.5 py-1.5 rounded-xl text-[12px] font-medium transition-colors duration-150 flex items-center gap-1.5 focus:outline-none border ${
                eduSection === 'trilhas'
                  ? 'bg-surface text-text-primary shadow-subtle font-semibold border-border/60'
                  : 'border-transparent text-text-muted hover:text-text-primary'
              }`}
              aria-pressed={eduSection === 'trilhas'}
            >
              <span className="material-symbols-outlined text-[15px]">school</span>
              <span>Trilhas Acadêmicas</span>
            </button>
            <button
              type="button"
              id="btn-tab-edu-cronograma-geral"
              onClick={() => setEduSection('cronograma_geral')}
              className={`px-3.5 py-1.5 rounded-xl text-[12px] font-medium transition-colors duration-150 flex items-center gap-1.5 focus:outline-none border ${
                eduSection === 'cronograma_geral'
                  ? 'bg-surface text-text-primary shadow-subtle font-semibold border-border/60'
                  : 'border-transparent text-text-muted hover:text-text-primary'
              }`}
              aria-pressed={eduSection === 'cronograma_geral'}
            >
              <span className="material-symbols-outlined text-[15px]">calendar_month</span>
              <span>Cronograma Geral</span>
            </button>
            <button
              type="button"
              id="btn-tab-edu-frentes"
              onClick={() => setEduSection('frentes')}
              className={`px-3.5 py-1.5 rounded-xl text-[12px] font-medium transition-colors duration-150 flex items-center gap-1.5 focus:outline-none border ${
                eduSection === 'frentes'
                  ? 'bg-surface text-text-primary shadow-subtle font-semibold border-border/60'
                  : 'border-transparent text-text-muted hover:text-text-primary'
              }`}
              aria-pressed={eduSection === 'frentes'}
            >
              <span className="material-symbols-outlined text-[15px]">bolt</span>
              <span>Atualizações &amp; Férias</span>
            </button>
            <button
              type="button"
              id="btn-tab-edu-aac"
              onClick={() => setEduSection('aac')}
              className={`px-3.5 py-1.5 rounded-xl text-[12px] font-medium transition-colors duration-150 flex items-center gap-1.5 focus:outline-none border ${
                eduSection === 'aac'
                  ? 'bg-surface text-text-primary shadow-subtle font-semibold border-border/60'
                  : 'border-transparent text-text-muted hover:text-text-primary'
              }`}
              aria-pressed={eduSection === 'aac'}
            >
              <span className="material-symbols-outlined text-[15px]">workspace_premium</span>
              <span>Horas AAC (120h)</span>
            </button>
            <button
              type="button"
              id="btn-tab-edu-bolsas"
              onClick={() => setEduSection('bolsas')}
              className={`px-3.5 py-1.5 rounded-xl text-[12px] font-medium transition-colors duration-150 flex items-center gap-1.5 focus:outline-none border ${
                eduSection === 'bolsas'
                  ? 'bg-surface text-text-primary shadow-subtle font-semibold border-border/60'
                  : 'border-transparent text-text-muted hover:text-text-primary'
              }`}
              aria-pressed={eduSection === 'bolsas'}
            >
              <span className="material-symbols-outlined text-[15px]">account_balance</span>
              <span>Dossiê Bolsas &amp; Estágios</span>
            </button>
          </div>

          {/* Seletor de Ritmo (Zapia + ChatGPT Lote A): Férias leve / Normal / Pausa */}
          <div className="flex items-center gap-1 p-1 bg-surface-secondary/60 border border-border/60 rounded-xl">
            {(
              [
                { id: 'ferias', label: 'Férias · leve' },
                { id: 'normal', label: 'Normal' },
                { id: 'pausa', label: 'Pausa' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleChangePaceMode(opt.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  paceMode === opt.id
                    ? 'bg-surface text-text-primary shadow-subtle font-semibold'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 1A. CABEÇALHO DA TRILHA ATIVA (Apenas quando em Trilhas Acadêmicas) */}
        {eduSection === 'trilhas' && (
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 border-b border-border/70 pb-5">
            <div className="space-y-1">
              <span className="text-[10px] font-mono font-medium tracking-widest uppercase text-text-muted">
                {trackDef.domainLabel}
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
                {trackDef.name}
              </h1>
              <p className="text-[13px] text-text-secondary leading-relaxed max-w-2xl">
                {trackDef.tagline}
              </p>
            </div>

            {/* Seletor Discreto e Elegante de Trilhas com pill deslizante Framer Motion */}
            <div className="flex items-center gap-1 p-1 bg-surface-secondary/70 border border-border/70 rounded-2xl shadow-subtle flex-shrink-0">
              {tracks.map((t) => {
                const isSelected = currentTrack === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    id={`track-selector-${t.id}`}
                    onClick={() => handleTrackClick(t.id)}
                    className={`relative px-3.5 py-1.5 rounded-xl text-[12px] font-medium transition-colors flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none ${
                      isSelected ? 'text-text-primary font-semibold' : 'text-text-muted hover:text-text-primary'
                    }`}
                    aria-pressed={isSelected}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="edu-track-active-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-surface shadow-subtle border border-border/60"
                      />
                    )}
                    <span className="material-symbols-outlined text-[15px] relative z-10">{t.icon}</span>
                    <span className="relative z-10">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 1A-2. SEÇÃO ATUALIZAÇÕES FISCAIS, POWER QUERY & FÉRIAS */}
        {eduSection === 'frentes' && (
          <EducacaoFrentesPanel />
        )}

        {/* 1B. SEÇÃO HORAS AAC (120H) */}
        {eduSection === 'aac' && (
          <div className="study-stage-enter">
            <AacCalculatorView />
          </div>
        )}

        {/* 1C. SEÇÃO DOSSIÊ BOLSAS & ESTÁGIOS */}
        {eduSection === 'bolsas' && (
          <div className="study-stage-enter">
            <BolsasEstagiosView />
          </div>
        )}

        {/*
          Conteúdo dependente da trilha usa o carrossel direcional de travessia entre trilhas
          (ver DESIGN.md §5.1) — a troca de `key` só acontece depois da fase de saída
          (`handleTrackClick`), então o remount já nasce na fase "entering".
        */}
        <div
          key={currentTrack}
          className={`${trackContentMotionClass} flex flex-col gap-5 ${
            eduSection !== 'trilhas' ? 'hidden' : ''
          }`}
        >
        {/* ================= 2. CARTÃO DE PRÓXIMA AÇÃO OPERACIONAL (HERO DA TRILHA) ================= */}
        {/* ================= 2. CARTÃO DE PRÓXIMA AÇÃO OPERACIONAL (HERO DA TRILHA) ================= */}
        <div
          id="education-next-action-card"
          className={`bg-surface/80 backdrop-blur-xl rounded-2xl p-3 sm:p-3.5 border border-border/70 shadow-glass dark:shadow-glass-dark flex flex-col gap-2 transition-all duration-220 hover:-translate-y-0.5 hover:shadow-glass-hover dark:hover:shadow-glass-hover-dark ${accent.hoverBorder}`}
        >
          <div className="flex items-center justify-between border-b border-border/60 pb-1.5">
            <div className="flex items-center gap-2">
              <span className={`w-1.5 h-1.5 rounded-full ${accent.solidBg} living-pulse`} />
              <h3 className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
                {isSessionCompleted ? 'Próxima Ação Desbloqueada' : 'Próxima Ação Recomendada'}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-surface-secondary border border-border/60 text-text-muted">
                {trackDef.name}
              </span>
              <span className="text-[10px] font-mono text-text-muted uppercase tabular-nums">
                {isSessionCompleted ? 'Etapa Concluída' : 'Etapa Ativa'}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className={`w-8 h-8 rounded-xl ${accent.softBg} border ${accent.softBorder} flex items-center justify-center ${accent.text} flex-shrink-0 shadow-subtle`}>
                <span className={`material-symbols-outlined text-[18px] ${accent.text}`}>
                  {currentTrack === 'ingles' ? 'record_voice_over' : currentTrack === 'faculdade' ? 'precision_manufacturing' : 'waves'}
                </span>
              </div>
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-[9px] font-mono font-semibold uppercase tracking-wider ${accent.text} ${accent.softBg} px-1.5 py-0.2 rounded border ${accent.softBorder}`}>
                    {isSessionCompleted ? 'Próximo Bloco' : 'Sessão Pronta'}
                  </span>
                  <span className="text-[10.5px] font-mono text-text-muted">
                    {isSessionCompleted ? '50 min estimados' : heroDuration}
                  </span>
                  <span className="text-text-muted/40">•</span>
                  <span className="text-[10.5px] font-mono text-text-secondary truncate">
                    {heroDiscipline}
                  </span>
                </div>
                <h4 className="text-[14px] sm:text-[15px] font-semibold text-text-primary tracking-tight leading-snug line-clamp-2">
                  {isSessionCompleted ? lesson.nextTopic : heroHeading}
                </h4>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap flex-shrink-0 self-end sm:self-auto">
              {interruptedSession?.track === currentTrack ? (
                <>
                  <button
                    type="button"
                    id="btn-resume-interrupted-session"
                    onClick={onResumeInterruptedSession}
                    className="btn-interactive bg-medusa-accent hover:opacity-95 text-[#4A3B00] px-4 py-2 rounded-full text-[12px] font-semibold transition-all shadow-subtle flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[16px]">play_circle</span>
                    <span>Continuar aula</span>
                  </button>
                  {onDiscardInterruptedSession && (
                    <button
                      type="button"
                      onClick={onDiscardInterruptedSession}
                      className="px-3 py-2 rounded-full bg-surface-secondary border border-border/70 text-[11.5px] font-medium text-text-secondary hover:text-text-primary"
                    >
                      Encerrar
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    id="btn-post-work-quick-mode"
                    onClick={() => onStartStudy(false, recommendedModuleId, 'resumo')}
                    title="Sem peso de vídeo: abre direto Aula Escrita + Simulador + Flashcards + Checkpoint (10 min)"
                    className="btn-interactive bg-surface-secondary hover:bg-surface border border-border/70 hover:border-medusa-primary/50 text-text-primary px-3.5 py-2 rounded-full text-[11.5px] font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[15px] text-amber-400">bedtime</span>
                    <span>Modo Pós-Trabalho (10m)</span>
                  </button>
                  <button
                    type="button"
                    id="btn-start-study-session"
                    onClick={() =>
                      canResumeTrackLastOpened && onResumeLastOpened
                        ? onResumeLastOpened()
                        : onStartStudy(qaSimulateFailure, recommendedModuleId)
                    }
                    className={`btn-interactive ${accent.solidBg} hover:opacity-95 ${accent.solidText} px-4 py-2 rounded-full text-[12px] font-semibold transition-all shadow-subtle flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none whitespace-nowrap`}
                  >
                    <span className="material-symbols-outlined text-[16px]">play_circle</span>
                    <span>
                      {canResumeTrackLastOpened
                        ? 'Continuar de onde parei'
                        : isSessionCompleted
                          ? `Nova Sessão de ${trackDef.name}`
                          : 'Abrir Aula Agora'}
                    </span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Termômetro Semanal Gentil (Zapia — zero culpa) + Progresso Real */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-border/60">
            <div className="space-y-0.5">
              <span className="text-[9.5px] font-mono uppercase text-text-muted">
                Progresso Curricular
              </span>
              <div className="text-[13px] font-bold text-text-primary tabular-nums">
                {completedCount}/{totalModulesCount} módulos
              </div>
              <p className="text-[11px] text-[#1B502C] dark:text-medusa-support font-medium">
                {progressPercent}% completado
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-text-muted block">
                Termômetro Semanal ({paceMode === 'ferias' ? 'Meta leve: 3x' : 'Ritmo ativo'})
              </span>
              <div className="flex items-center gap-1.5">
                {[0, 1, 2].map((dot) => {
                  const filled = dot < Math.min(3, Math.max(isSessionCompleted ? 1 : 0, completedModules.length));
                  return (
                    <span
                      key={dot}
                      className={`w-3.5 h-3.5 rounded-full border transition-colors ${
                        filled
                          ? 'bg-medusa-primary border-medusa-primary'
                          : 'bg-surface-secondary border-border/70'
                      }`}
                    />
                  );
                })}
                <span className="text-[11px] font-mono text-text-secondary ml-1">
                  {Math.min(3, Math.max(isSessionCompleted ? 1 : 0, completedModules.length))}/3 sessões · sem cobrança
                </span>
              </div>
            </div>

            <div className="space-y-0.5 min-w-0">
              <span className="text-[10px] font-mono uppercase text-text-muted">
                Último Estudo
              </span>
              <div className="text-[13px] font-bold text-text-primary leading-snug line-clamp-2">
                {trackLastOpened ? trackLastOpened.topic.split('·')[0].trim() : 'Pronto para começar'}
              </div>
              <p className="text-[11px] text-text-muted">
                {isLastOpenedLegacyAggregated
                  ? 'Conteúdo anterior · histórico preservado'
                  : trackLastOpened
                    ? 'Retomada instantânea em 1 clique'
                    : 'Começa agora'}
              </p>
            </div>
          </div>
        </div>
        {/* ================= 2B. FILA DE REVISÕES ADAPTADA AO RITMO & SINCRONIZADA COM A AGENDA ================= */}
        {paceMode === 'pausa' && (
          <div className="rounded-2xl px-4 py-3 border border-border/60 bg-surface-secondary/40 flex items-center justify-between gap-3 flex-wrap text-[12px] text-text-secondary">
            <span>Modo Pausa ativo — descanso válido, fila oculta e sem acúmulo na Agenda.</span>
            <button
              type="button"
              onClick={() => handleChangePaceMode('ferias')}
              className="text-[11.5px] font-semibold text-medusa-primary hover:underline"
            >
              Voltar ao modo Férias · leve
            </button>
          </div>
        )}

        {visibleDeadlines.length > 0 && currentTrack === 'faculdade' && paceMode !== 'pausa' && (
          <section
            aria-label="Sugestões de Revisão e Prazos"
            className={`rounded-2xl p-4 border bg-surface flex flex-col gap-3 transition-colors ${
              paceMode === 'ferias' ? 'border-medusa-primary/35' : 'border-border/70'
            }`}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="material-symbols-outlined text-[18px] text-medusa-primary">
                  {paceMode === 'ferias' ? 'beach_access' : 'event_upcoming'}
                </span>
                <span className="text-[12.5px] font-bold text-text-primary">
                  {paceMode === 'ferias'
                    ? 'Sugestão única de férias (25 min · sem pressão)'
                    : 'Fila completa · Revisões e Prazos (45 min)'}
                </span>
              </div>
              <span className="text-[10.5px] font-mono text-text-muted">
                {paceConfig.summaryText}
              </span>
            </div>

            <div className={`grid grid-cols-1 ${paceMode === 'ferias' ? '' : 'md:grid-cols-3'} gap-2.5`}>
              {visibleDeadlines.map((item) => {
                const meta = computeDeadlineMeta(item);
                const isOfficial = item.origin === 'prazo_oficial';
                return (
                  <div
                    key={item.id}
                    className={`p-3.5 rounded-xl border bg-surface-secondary/35 flex flex-col justify-between gap-2.5 ${
                      isOfficial && paceMode === 'normal' ? 'border-amber-500/45' : 'border-border/60'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-1.5 flex-wrap">
                        <span
                          className={`text-[10px] font-mono uppercase font-semibold px-2 py-0.5 rounded-full border ${
                            isOfficial && paceMode === 'normal'
                              ? 'bg-amber-500/15 text-amber-400 border-amber-500/35'
                              : 'bg-medusa-primary/12 text-medusa-primary border-medusa-primary/30'
                          }`}
                        >
                          {isOfficial ? 'Prazo oficial' : paceMode === 'ferias' ? 'Férias · opcional' : 'Revisão'} · {meta.dueLabel}
                        </span>
                        <span className="text-[10px] font-mono text-text-muted">
                          {paceConfig.agendaDurationMinutes} min na Agenda
                        </span>
                      </div>
                      <div className="text-[13px] font-semibold text-text-primary leading-snug">
                        {item.title}
                      </div>
                      <p className="text-[11.5px] text-text-secondary leading-relaxed">
                        {item.consequence}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          if (item.kind === 'revisao') {
                            openReviewModal({
                              id: item.moduleId,
                              title: item.title,
                              subtitle: item.discipline,
                              completedAt: meta.dueLabel,
                            });
                          } else {
                            onStartModule?.(item.moduleId);
                          }
                        }}
                        className="px-3 py-1 rounded-full bg-medusa-primary text-[#1C2420] text-[11px] font-semibold hover:opacity-95"
                      >
                        Fazer agora
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRescheduleGentle(item, paceMode === 'ferias' ? 2 : 1)}
                        className="px-2.5 py-1 rounded-full bg-surface border border-border/70 text-[11px] font-medium text-text-secondary hover:text-text-primary"
                      >
                        Enviar p/ Agenda ({paceConfig.agendaDurationMinutes}m)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSkipDeadline(item)}
                        className="px-2 py-1 rounded-full text-[11px] text-text-muted hover:text-text-primary"
                      >
                        Pular
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCompleteDeadline(item)}
                        className="px-2 py-1 rounded-full text-[11px] text-medusa-support hover:underline ml-auto"
                      >
                        Concluir
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
        </div>
      </section>

      {/*
        ================= 3. CORPO ESPECÍFICO DA TRILHA =================
        Cada trilha tem sua própria arquitetura de informação — Inglês é um curso modular
        (módulo→aulas), ENEM é planejamento temporal (cronograma) e Faculdade é organização
        acadêmica (disciplinas→conteúdo). Nenhuma trilha reaproveita a IA das outras.
      */}
      {eduSection === 'cronograma_geral' && (
        <section aria-label="Cronograma Geral Integrado" className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-3 flex-wrap border-b border-border/60 pb-3">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
              Cronograma Geral
            </h1>
            <span className="text-[11px] font-mono text-text-muted">
              Faculdade · ENEM · Inglês
            </span>
          </div>
          <UnifiedTrackScheduleView
            scopeTrack="todas"
            completedModules={completedModules}
            onOpenModule={onStartModule}
          />
        </section>
      )}

      <div key={`${currentTrack}-body`} className={`${trackContentMotionClass} ${eduSection !== 'trilhas' ? 'hidden' : ''}`}>
        {currentTrack === 'ingles' && (
          <EnglishHub trackDef={trackDef} trackItems={trackItems} onStartModule={onStartModule} />
        )}
        {currentTrack === 'vestibular' && (
          <EnemHub
            trackDef={trackDef}
            trackItems={trackItems}
            onStartStudy={() => onStartStudy(qaSimulateFailure)}
            onStartModule={onStartModule}
          />
        )}
        {currentTrack === 'faculdade' && (
          <FaculdadeHub
            trackDef={trackDef}
            trackItems={trackItems}
            completedModules={completedModules}
            onStartModule={onStartModule}
          />
        )}
      </div>

      {/* ================= 4. CONTROLE DE QA/DESENVOLVEDOR (NUNCA RENDERIZADO SEM ?qa=1) ================= */}
      {isQaModeEnabled && (
      <section
        id="qa-dev-controls"
        aria-label="Controles de Desenvolvimento e QA"
        className="mt-6 border-t border-dashed border-border/70 pt-4 flex flex-col gap-3"
      >
        <div className="flex items-center justify-between">
          <button
            type="button"
            id="btn-toggle-qa-panel"
            onClick={() => setQaPanelOpen(!qaPanelOpen)}
            className="text-[11px] font-mono text-text-muted hover:text-text-primary flex items-center gap-1.5 focus:outline-none"
          >
            <span className="material-symbols-outlined text-[14px]">terminal</span>
            <span>QA / Test Tools ({qaPanelOpen ? 'Ocultar' : 'Exibir'})</span>
          </button>
          <span className="text-[10px] font-mono text-text-muted">
            Validação de erros recuperáveis e alternância de trilhas
          </span>
        </div>

        {qaPanelOpen && (
          <div className="p-4 rounded-xl bg-surface-secondary/80 border border-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[12px]">
            <div className="space-y-0.5">
              <strong className="text-text-primary block font-mono text-[11px]">
                Simulação de Falha de Rede / Preparação
              </strong>
              <p className="text-text-muted text-[11px]">
                Quando ativado, o fluxo de carregamento simulará uma falha recuperável aos 60% para testar a recuperação e o estado de erro.
              </p>
            </div>

            <div className="flex items-center gap-3 flex-shrink-0">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  id="checkbox-simulate-failure"
                  checked={qaSimulateFailure}
                  onChange={(e) => setQaSimulateFailure(e.target.checked)}
                  className="rounded border-border accent-medusa-primary cursor-pointer"
                />
                <span className="font-mono text-[11px] text-text-primary">
                  Simular Falha no Loading
                </span>
              </label>

              <button
                type="button"
                id="btn-qa-force-error-session"
                onClick={() => onStartStudy(true)}
                className="px-3 py-1 rounded bg-medusa-tertiary/20 text-[#3D4C1D] dark:text-[#D0EAA3] border border-medusa-tertiary/40 font-mono text-[11px] hover:opacity-80 transition-opacity"
              >
                Iniciar com Erro
              </button>
            </div>
          </div>
        )}
      </section>
      )}
    </div>
  );
}
