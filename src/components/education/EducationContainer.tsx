'use client';

import React, { useState, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import { useShell } from '@/context/ShellContext';
import { useEducationPanel } from '@/context/EducationPanelContext';
import { useMedusaChat } from '@/context/MedusaChatContext';
import {
  StudySessionState,
  StudyTrack,
  ExerciseQuestion,
  StudyNote,
  SessionResult,
  LessonViewMode,
} from './types';
import { TRACK_DEFINITIONS } from './educationFixtures';
import { ADM_REAL_LESSONS, getRealModuleLesson } from './admRealLessons';
import {
  buildStudyTutorContextKey,
  getModuleTrack,
  INTERRUPTED_BY_TRACK_KEY,
  isModuleInTrack,
  LAST_OPENED_BY_TRACK_KEY,
  LEGACY_INTERRUPTED_KEY,
  LEGACY_LAST_OPENED_KEY,
  loadInterruptedSessionsByTrack,
  loadLastOpenedLessonsByTrack,
  normalizeStudyNote,
  resolveTrackModuleId,
  sanitizeInterruptedSession,
  type InterruptedSessionsByTrack,
  type LastOpenedLessonsByTrack,
} from '@/lib/education/contextIsolation';
import {
  fetchEducationStateFromCloud,
  markModuleDeadlineDone,
  saveStudyDeadlines,
  syncEducationStateToCloud,
  type StudyDeadlineItem,
  type StudyPaceMode,
} from './studyDeadlines';
import { EducationDashboard } from './EducationDashboard';
import { playFeedback } from '@/lib/audioFeedback';
import { isModuleInSelection } from '@/lib/experienceStabilization';
import './orbita-education.css';

const StudyLoadingState = dynamic(() => import('./StudyLoadingState').then((m) => m.StudyLoadingState), { ssr: false });
const StudyReadyState = dynamic(() => import('./StudyReadyState').then((m) => m.StudyReadyState), { ssr: false });
const StudyErrorState = dynamic(() => import('./StudyErrorState').then((m) => m.StudyErrorState), { ssr: false });
const StudyModeView = dynamic(() => import('./StudyModeView').then((m) => m.StudyModeView), { ssr: false });
const VoiceExerciseView = dynamic(() => import('./VoiceExerciseView').then((m) => m.VoiceExerciseView), { ssr: false });
const LiveImmersionView = dynamic(() => import('./LiveImmersionView').then((m) => m.LiveImmersionView), { ssr: false });
const StudyExercisesView = dynamic(() => import('./StudyExercisesView').then((m) => m.StudyExercisesView), { ssr: false });
const FlashcardsView = dynamic(() => import('./FlashcardsView').then((m) => m.FlashcardsView), { ssr: false });
const StudyCompletionView = dynamic(() => import('./StudyCompletionView').then((m) => m.StudyCompletionView), { ssr: false });
const LessonReviewModal = dynamic(() => import('./LessonReviewModal').then((m) => m.LessonReviewModal), { ssr: false });
const CronogramaOverlay = dynamic(() => import('./CronogramaOverlay').then((m) => m.CronogramaOverlay), { ssr: false });

const RECEDE_MS = 320;

export function EducationContainer() {
  const { setIslandState, setMode, mode, triggerIslandNotification } = useShell();
  const {
    setCurrentTrackMirror,
    setIsSessionCompletedMirror,
    setSessionResultMirror,
    setRequestStartStudyMirror,
    faculdadeDisciplineCode,
    setFaculdadeDisciplineCode,
    facultyExtraDisciplines,
  } = useEducationPanel();
  const { openChat, setActiveStudyContext } = useMedusaChat();

  // Trilha ativa no Learning OS (Faculdade, Inglês, Vestibular) — inicialização determinística SSR-safe!
  const [currentTrack, setCurrentTrack] = useState<StudyTrack>('faculdade');

  // Máquina de estados canônica do fluxo de Educação / Study Mode
  const [sessionState, setSessionState] = useState<StudySessionState>('dashboard');
  const [isSimulateFailureActive, setIsSimulateFailureActive] = useState(false);
  const [previousShellMode, setPreviousShellMode] = useState(mode);

  // Persistência real: hidrata rascunho local dentro de useEffect (zero hydration mismatch #418/#425) + espelho no Supabase
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [isSessionCompleted, setIsSessionCompleted] = useState(false);
  const [sessionResult, setSessionResult] = useState<SessionResult | null>(null);
  const [completedModules, setCompletedModules] = useState<string[]>([]);

  const [interruptedSessionsByTrack, setInterruptedSessionsByTrack] = useState<InterruptedSessionsByTrack>({});

  useEffect(() => {
    try {
      const savedTrack = localStorage.getItem('medusa_education_track') as StudyTrack | null;
      if (savedTrack && ['vestibular', 'ingles', 'faculdade'].includes(savedTrack)) {
        setCurrentTrack(savedTrack);
      }
      const rawNotes = localStorage.getItem('medusa_edu_notes_v2');
      if (rawNotes) {
        const parsed = JSON.parse(rawNotes);
        if (Array.isArray(parsed)) setNotes(parsed.map((item) => normalizeStudyNote(item)));
      }
      const rawMods = localStorage.getItem('medusa_edu_completed_modules_v2');
      if (rawMods) {
        const parsed = JSON.parse(rawMods);
        if (Array.isArray(parsed)) setCompletedModules(parsed);
      }
      setInterruptedSessionsByTrack(loadInterruptedSessionsByTrack(localStorage));
      setLastOpenedLessonsByTrack(loadLastOpenedLessonsByTrack(localStorage));
    } catch {}
  }, []);
  const [activeResumeTimeSeconds, setActiveResumeTimeSeconds] = useState<number | null>(null);
  const [activeResumeViewMode, setActiveResumeViewMode] = useState<LessonViewMode | null>(null);
  const [activeModuleId, setActiveModuleId] = useState<string | null>(null);
  const [lastOpenedLessonsByTrack, setLastOpenedLessonsByTrack] = useState<LastOpenedLessonsByTrack>({});

  const interruptedSession = interruptedSessionsByTrack[currentTrack] ?? null;
  const lastOpenedLesson = lastOpenedLessonsByTrack[currentTrack] ?? null;

  // Hidratação silenciosa do Supabase ao montar (espelha PC + celular sem sobrescrever rascunho vazio)
  useEffect(() => {
    let alive = true;
    void fetchEducationStateFromCloud().then((cloud) => {
      if (!alive || !cloud) return;
      if (Array.isArray(cloud.notes) && cloud.notes.length > 0) {
        const normalizedCloudNotes = (cloud.notes as StudyNote[]).map((item) => normalizeStudyNote(item));
        setNotes((prev) => {
          const byId = new Map<string, StudyNote>();
          for (const n of normalizedCloudNotes) byId.set(n.id, n);
          for (const n of prev) byId.set(n.id, normalizeStudyNote(n));
          return Array.from(byId.values()).slice(0, 120);
        });
      }
      if (Array.isArray(cloud.completed_modules) && cloud.completed_modules.length > 0) {
        setCompletedModules((prev) => Array.from(new Set([...prev, ...(cloud.completed_modules as string[])])));
      }
      if (cloud.interrupted_session && typeof cloud.interrupted_session === 'object') {
        const sanitized = sanitizeInterruptedSession(cloud.interrupted_session);
        if (sanitized) {
          setInterruptedSessionsByTrack((prev) =>
            prev[sanitized.track] ? prev : { ...prev, [sanitized.track]: sanitized },
          );
        }
      }
      if (Array.isArray(cloud.deadlines) && cloud.deadlines.length > 0) {
        saveStudyDeadlines(cloud.deadlines as StudyDeadlineItem[], false);
      }
      if (cloud.study_mode === 'ferias' || cloud.study_mode === 'normal' || cloud.study_mode === 'pausa') {
        try {
          localStorage.setItem('medusa_study_pace_mode_v1', cloud.study_mode as StudyPaceMode);
          window.dispatchEvent(new Event('medusa:study-pace-updated'));
        } catch {}
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  // Espelha trilha ativa + sessão concluída para o Context Panel do Shell — ele não tem acesso
  // direto ao estado local deste container (ver EducationPanelContext.tsx).
  useEffect(() => {
    setCurrentTrackMirror(currentTrack);
  }, [currentTrack, setCurrentTrackMirror]);
  useEffect(() => {
    setIsSessionCompletedMirror(isSessionCompleted);
  }, [isSessionCompleted, setIsSessionCompletedMirror]);
  useEffect(() => {
    setSessionResultMirror(sessionResult);
  }, [sessionResult, setSessionResultMirror]);

  // Definição da trilha ativa + resolução estritamente isolada por trilha e disciplina selecionada
  const baseTrackDef = TRACK_DEFINITIONS[currentTrack];
  const resolvedModuleId = React.useMemo(() => {
    const selectedModuleIds =
      currentTrack === 'faculdade'
        ? [...(baseTrackDef.disciplines ?? []), ...facultyExtraDisciplines]
            .find((discipline) => discipline.code === faculdadeDisciplineCode)
            ?.content.map((module) => module.id) ?? []
        : baseTrackDef.modules.map((module) => module.id);
    const activeBelongsToSelection = isModuleInSelection(activeModuleId, selectedModuleIds);
    return resolveTrackModuleId({
      track: currentTrack,
      activeModuleId: activeBelongsToSelection ? activeModuleId : null,
      faculdadeDisciplineCode,
      facultyExtraDisciplines,
    });
  }, [activeModuleId, baseTrackDef.disciplines, baseTrackDef.modules, currentTrack, faculdadeDisciplineCode, facultyExtraDisciplines]);

  const activeRealLesson = getRealModuleLesson(resolvedModuleId);

  const trackDef = React.useMemo(() => {
    if (!activeRealLesson) return baseTrackDef;
    return {
      ...baseTrackDef,
      lesson: {
        ...baseTrackDef.lesson,
        discipline: activeRealLesson.discipline,
        topic: activeRealLesson.topic,
        sessionObjective: activeRealLesson.sessionObjective,
        estimatedDuration: activeRealLesson.estimatedDuration,
      },
      summaryPoints: activeRealLesson.summaryPoints,
      writtenLesson: activeRealLesson.writtenLesson,
      exerciseQuestions: activeRealLesson.exercises,
    };
  }, [activeRealLesson, baseTrackDef]);

  const activeTutorContextKey = React.useMemo(
    () => buildStudyTutorContextKey(currentTrack, resolvedModuleId, trackDef.lesson.discipline),
    [currentTrack, resolvedModuleId, trackDef.lesson.discipline],
  );

  useEffect(() => {
    if (sessionState === 'dashboard') {
      setActiveStudyContext(null);
      return;
    }
    const keyPoints = (trackDef.summaryPoints ?? [])
      .slice(0, 4)
      .map((pt) => `${pt.title}: ${pt.text}`)
      .join(' | ');
    setActiveStudyContext({
      contextKey: activeTutorContextKey,
      label: `${trackDef.lesson.discipline} · ${trackDef.lesson.topic}`,
      trackLabel: trackDef.name,
      extraContext: `Trilha: ${trackDef.name} | Disciplina: ${trackDef.lesson.discipline} | Aula: ${trackDef.lesson.topic} | Objetivo: ${trackDef.lesson.sessionObjective || ''} | Pontos-chave do material real: ${keyPoints}. Responda estritamente dentro deste contexto de estudo.`,
    });
    return () => {
      setActiveStudyContext(null);
    };
  }, [activeTutorContextKey, sessionState, setActiveStudyContext, trackDef.lesson.discipline, trackDef.lesson.sessionObjective, trackDef.lesson.topic, trackDef.name, trackDef.summaryPoints]);

  // Alternância de Trilha sem reload de página — limpa imediatamente activeModuleId e retomadas da trilha anterior.
  const handleSelectTrack = useCallback(
    (track: StudyTrack) => {
      if (track === currentTrack) return;
      const restingIslandState = sessionState === 'study' ? 'active' : 'idle';
      setIslandState('processing');
      setActiveModuleId(null);
      setActiveResumeTimeSeconds(null);
      setActiveResumeViewMode(null);
      setCurrentTrack(track);
      setActiveModuleId(null);
      window.setTimeout(() => {
        setIslandState(restingIslandState);
      }, 320);
    },
    [currentTrack, sessionState, setIslandState]
  );

  // 1. Entrada INSTANTÂNEA (< 150ms) na aula — sempre respeitando a trilha verdadeira do módulo!
  const handleStartStudy = useCallback(
    (simulateError = false, moduleId?: string, preferredViewMode?: LessonViewMode) => {
      const explicitTrack = moduleId ? getModuleTrack(moduleId, facultyExtraDisciplines) : null;
      const effectiveTrack = explicitTrack ?? currentTrack;
      if (effectiveTrack !== currentTrack) {
        setCurrentTrack(effectiveTrack);
      }

      const safeModId =
        moduleId && isModuleInTrack(moduleId, effectiveTrack, facultyExtraDisciplines)
          ? moduleId
          : resolveTrackModuleId({
              track: effectiveTrack,
              activeModuleId: null,
              faculdadeDisciplineCode,
              facultyExtraDisciplines,
            }) ?? undefined;

      if (effectiveTrack === 'faculdade' && safeModId) {
        const ownerDiscipline = [...(TRACK_DEFINITIONS.faculdade.disciplines ?? []), ...facultyExtraDisciplines].find(
          (disc) => disc.content.some((m) => m.id === safeModId),
        );
        if (ownerDiscipline && ownerDiscipline.code !== faculdadeDisciplineCode) {
          setFaculdadeDisciplineCode(ownerDiscipline.code);
        }
      }

      setActiveModuleId(safeModId ?? null);

      const trackInterrupted = interruptedSessionsByTrack[effectiveTrack] ?? null;
      if (preferredViewMode) {
        setActiveResumeViewMode(preferredViewMode);
      } else if (!trackInterrupted) {
        setActiveResumeViewMode(null);
      }
      setIsSimulateFailureActive(simulateError);
      setPreviousShellMode(mode === 'foco' ? 'amplo' : mode);

      // Registra "Último estudo" ISOLADO POR TRILHA (nunca sobrescreve outras trilhas)
      if (safeModId) {
        const meta = getRealModuleLesson(safeModId);
        const effectiveTrackDef = TRACK_DEFINITIONS[effectiveTrack];
        const snap = {
          track: effectiveTrack,
          moduleId: safeModId,
          discipline: meta?.discipline || effectiveTrackDef.lesson.discipline,
          topic: meta?.topic || effectiveTrackDef.lesson.topic,
          viewMode: preferredViewMode || 'aula-resumo',
          updatedAt: new Date().toISOString(),
        };
        setLastOpenedLessonsByTrack((prev) => {
          const next = { ...prev, [effectiveTrack]: snap };
          try {
            localStorage.setItem(LAST_OPENED_BY_TRACK_KEY, JSON.stringify(next));
            localStorage.setItem(LEGACY_LAST_OPENED_KEY, JSON.stringify(snap));
          } catch {}
          return next;
        });
      }

      if (simulateError) {
        setSessionState('loading');
        setIslandState('processing');
        return;
      }

      playFeedback('open');
      setSessionState('study');
      setIslandState('active');
      setMode('foco');
    },
    [
      currentTrack,
      faculdadeDisciplineCode,
      facultyExtraDisciplines,
      interruptedSessionsByTrack,
      mode,
      setFaculdadeDisciplineCode,
      setIslandState,
      setMode,
    ]
  );

  const handleStartModule = useCallback(
    (moduleId: string, preferredViewMode?: LessonViewMode) => {
      handleStartStudy(false, moduleId, preferredViewMode);
    },
    [handleStartStudy]
  );

  const handleResumeLastOpened = useCallback(() => {
    const trackLastOpened = lastOpenedLessonsByTrack[currentTrack];
    const isLegacyAggregated =
      trackLastOpened?.moduleId === 'enem-mod-4' || trackLastOpened?.moduleId === 'enem-mod-5';
    if (
      !trackLastOpened ||
      isLegacyAggregated ||
      !isModuleInTrack(trackLastOpened.moduleId, currentTrack, facultyExtraDisciplines)
    ) {
      handleStartStudy(false);
      return;
    }
    handleStartStudy(false, trackLastOpened.moduleId, trackLastOpened.viewMode);
  }, [currentTrack, facultyExtraDisciplines, handleStartStudy, lastOpenedLessonsByTrack]);

  // Espelha handleStartStudy pro card "Próxima Ação" dos 3 Context Panels (Round 5 §9) — só
  // quando a Educação está no dashboard (mesma trava já usada por CronogramaOverlay logo
  // abaixo): iniciar uma sessão nova a partir do painel enquanto já existe uma em andamento
  // seria uma segunda sessão silenciosa por cima da atual.
  useEffect(() => {
    setRequestStartStudyMirror(sessionState === 'dashboard' ? () => handleStartStudy(false) : null);
  }, [sessionState, handleStartStudy, setRequestStartStudyMirror]);

  // 2. Loading concluído com sucesso: loading -> ready
  const handleLoadingComplete = useCallback(() => {
    setSessionState('ready');
    setIslandState('success');
  }, [setIslandState]);

  // 3. Loading falhou (simulado para teste de QA): loading -> error
  const handleLoadingError = useCallback(() => {
    setSessionState('error');
    setIslandState('error');
    // Round 6 §33: "erro" também tem som — categoria `notification` (não existe uma 4a
    // categoria "erro" no toggle de Ajustes, ver AudioSettingsWidget; um erro é, semanticamente,
    // "algo que pede atenção sem o usuário ter pedido agora", o mesmo critério de `notification`).
    playFeedback('notification');
  }, [setIslandState]);

  // 4. Entrar no Study Mode: ready -> study
  // FOCUS MODE REAL: Shell entra em 'foco' (Painel Regional Global desaparece 100% da tela)
  const handleEnterStudyMode = useCallback(() => {
    setPreviousShellMode(mode === 'foco' ? 'amplo' : mode);
    setSessionState('study');
    setIslandState('active');
    setMode('foco');
  }, [mode, setIslandState, setMode]);

  // Transição genérica entre etapas do fluxo de estudo, reaproveitando a MESMA coreografia
  // já provada (recede 320ms + pulso `processing` do Island) que antes só existia para o salto
  // Aula -> Exercícios. Generalizada aqui para servir também às etapas extras da trilha de
  // Inglês (Exercício de Voz / Live Immersion / Flashcards) sem inventar um segundo mecanismo.
  const advanceStudyFlow = useCallback(
    (nextState: StudySessionState, transitioningState: StudySessionState, restingIslandState: 'active' | 'success' = 'active') => {
      setSessionState(transitioningState);
      setIslandState('processing');
      setTimeout(() => {
        setSessionState(nextState);
        setIslandState(restingIslandState);
      }, RECEDE_MS);
    },
    [setIslandState]
  );

  // 5. Concluir aula: study -> [voz -> imersão ->] exercícios
  // Inglês segue o fluxo estendido (seção 4 do produto); as demais trilhas (ENEM/Faculdade)
  // preservam o salto direto original Aula -> Exercícios (byte-a-byte o mesmo comportamento
  // já provado em E-029/E-033), por instrução explícita de não criar exceção para o ENEM nem
  // mudar a estrutura das trilhas que já funcionam.
  const handleCompleteLesson = useCallback(() => {
    if (currentTrack === 'ingles') {
      advanceStudyFlow('voice_exercise', 'transitioning_to_voice_exercise');
    } else {
      advanceStudyFlow('exercises', 'transitioning_to_exercises');
    }
  }, [currentTrack, advanceStudyFlow]);

  // 5b. Somente Inglês: Exercício de Voz -> Live Immersion
  const handleFinishVoiceExercise = useCallback(() => {
    advanceStudyFlow('live_immersion', 'transitioning_to_immersion');
  }, [advanceStudyFlow]);

  // 5c. Somente Inglês: Live Immersion -> Exercícios (reaproveita StudyExercisesView já existente)
  const handleFinishImmersion = useCallback(() => {
    advanceStudyFlow('exercises', 'transitioning_to_exercises');
  }, [advanceStudyFlow]);

  // 6. Finalizar bateria de exercícios: exercises -> completion (ENEM/Faculdade) ou -> flashcards (Inglês)
  // Métricas DERIVADAS (Local State + Fixture)
  const handleFinishExercises = useCallback(
    (correctCount: number, totalCount: number, errorTopics: string[]) => {
      const scorePercentage = Math.round((correctCount / totalCount) * 100);
      const pointToReinforce =
        errorTopics.length > 0
          ? `Reforço recomendado em: ${errorTopics.join(', ')}. Revisão dos pontos diagnosticados nas questões.`
          : `Excelente domínio em todos os conceitos avaliados em ${trackDef.lesson.topic}.`;

      const result: SessionResult = {
        track: currentTrack,
        totalQuestions: totalCount,
        correctAnswers: correctCount,
        scorePercentage,
        durationFormatted: trackDef.lesson.estimatedDuration,
        pointToReinforce,
        nextReviewDate: 'Amanhã · 09:00',
        completedAt: new Date().toLocaleDateString('pt-BR'),
      };

      setSessionResult(result);
      if (resolvedModuleId) {
        markModuleDeadlineDone(resolvedModuleId);
        setCompletedModules((prev) => {
          const next = Array.from(new Set([...prev, resolvedModuleId]));
          try {
            localStorage.setItem('medusa_edu_completed_modules_v2', JSON.stringify(next));
          } catch {}
          void syncEducationStateToCloud({
            completed_modules: next,
            interrupted_session: null,
            active_track: currentTrack,
            active_module_id: resolvedModuleId,
          });
          return next;
        });
      }
      setInterruptedSessionsByTrack((prev) => {
        const next = { ...prev };
        delete next[currentTrack];
        try {
          localStorage.setItem(INTERRUPTED_BY_TRACK_KEY, JSON.stringify(next));
          localStorage.removeItem(LEGACY_INTERRUPTED_KEY);
        } catch {}
        return next;
      });

      if (currentTrack === 'ingles') {
        advanceStudyFlow('flashcards', 'transitioning_to_flashcards');
      } else {
        setSessionState('completion');
        setIslandState('success');
        triggerIslandNotification({
          title: 'Aula concluída',
          desc: `${trackDef.lesson.discipline} · ${scorePercentage}%`,
          badge: `${correctCount}/${totalCount}`,
          state: 'success',
          durationMs: 4500,
        });
        playFeedback('completion');
      }
    },
    [currentTrack, resolvedModuleId, trackDef.lesson.discipline, trackDef.lesson.estimatedDuration, trackDef.lesson.topic, setIslandState, triggerIslandNotification, advanceStudyFlow]
  );

  // 6b. Somente Inglês: Flashcards -> Conclusão
  const handleFinishFlashcards = useCallback(() => {
    setSessionState('completion');
    setIslandState('success');
    playFeedback('completion');
  }, [setIslandState]);

  // 7. Retornar para Educação: completion -> dashboard
  // Restaura o modo normal do shell (Painel Regional Global volta à tela)
  const handleReturnToEducation = useCallback(() => {
    setIsSessionCompleted(true);
    setActiveResumeTimeSeconds(null);
    setActiveResumeViewMode(null);
    setSessionState('dashboard');
    setIslandState('idle');
    setMode(previousShellMode || 'amplo');
  }, [previousShellMode, setIslandState, setMode]);

  // Recuperação de Erro: Tentar novamente (error -> loading)
  const handleRetryFromError = useCallback(() => {
    setIsSimulateFailureActive(false);
    setSessionState('loading');
    setIslandState('processing');
  }, [setIslandState]);

  // Cancelar Loading ou Voltar de Erro: -> dashboard
  const handleReturnToDashboard = useCallback(() => {
    setSessionState('dashboard');
    setIslandState('idle');
    setMode(previousShellMode || 'amplo');
  }, [previousShellMode, setIslandState, setMode]);

  const handleInterruptLesson = useCallback(
    (currentTimeSeconds: number, viewMode: LessonViewMode) => {
      const snap = {
        track: currentTrack,
        moduleId: resolvedModuleId,
        currentTimeSeconds,
        viewMode,
        updatedAt: new Date().toISOString(),
      };
      setInterruptedSessionsByTrack((prev) => {
        const next = { ...prev, [currentTrack]: snap };
        try {
          localStorage.setItem(INTERRUPTED_BY_TRACK_KEY, JSON.stringify(next));
          localStorage.setItem(LEGACY_INTERRUPTED_KEY, JSON.stringify(snap));
        } catch {}
        return next;
      });
      void syncEducationStateToCloud({ interrupted_session: snap, active_track: currentTrack, active_module_id: resolvedModuleId });
      setSessionState('dashboard');
      setIslandState('idle');
      setMode(previousShellMode || 'amplo');
    },
    [currentTrack, resolvedModuleId, previousShellMode, setIslandState, setMode]
  );

  const handleDiscardInterruptedSession = useCallback(() => {
    setInterruptedSessionsByTrack((prev) => {
      const next = { ...prev };
      delete next[currentTrack];
      try {
        localStorage.setItem(INTERRUPTED_BY_TRACK_KEY, JSON.stringify(next));
        localStorage.removeItem(LEGACY_INTERRUPTED_KEY);
      } catch {}
      return next;
    });
    setActiveResumeTimeSeconds(null);
    setActiveResumeViewMode(null);
    void syncEducationStateToCloud({ interrupted_session: null });
    playFeedback('navigation');
  }, [currentTrack]);

  const handleResumeInterruptedSession = useCallback(() => {
    const trackInterrupted = interruptedSessionsByTrack[currentTrack];
    if (trackInterrupted && (!trackInterrupted.moduleId || isModuleInTrack(trackInterrupted.moduleId, currentTrack, facultyExtraDisciplines))) {
      setActiveResumeTimeSeconds(trackInterrupted.currentTimeSeconds);
      setActiveResumeViewMode(trackInterrupted.viewMode);
      const resumeMod = trackInterrupted.moduleId ?? undefined;
      setInterruptedSessionsByTrack((prev) => {
        const next = { ...prev };
        delete next[currentTrack];
        try {
          localStorage.setItem(INTERRUPTED_BY_TRACK_KEY, JSON.stringify(next));
          localStorage.removeItem(LEGACY_INTERRUPTED_KEY);
        } catch {}
        return next;
      });
      void syncEducationStateToCloud({ interrupted_session: null });
      handleStartStudy(false, resumeMod, trackInterrupted.viewMode);
      return;
    }
    handleStartStudy(false);
  }, [interruptedSessionsByTrack, currentTrack, facultyExtraDisciplines, handleStartStudy]);

  // Abrir Medusa IA unificada a partir da aula (com isolamento estrito por trilha e aula)
  const handleOpenTutorFromVideo = useCallback(
    (timestamp: number) => {
      const mins = Math.floor(timestamp / 60);
      const secs = Math.floor(timestamp % 60);
      const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      openChat({
        contextKey: activeTutorContextKey,
        extraContext: `Estudando agora: ${trackDef.name} — ${trackDef.lesson.discipline}: ${trackDef.lesson.topic} (tempo: ${formatted}). Não misture com outras trilhas.`,
      });
    },
    [activeTutorContextKey, openChat, trackDef.lesson.discipline, trackDef.lesson.topic, trackDef.name],
  );

  // Abrir Medusa IA unificada a partir de erro no exercício ("[ Entender meu erro ]")
  const handleOpenTutorForError = useCallback(
    (question: ExerciseQuestion) => {
      openChat({
        contextKey: activeTutorContextKey,
        prompt: `Errei esta questão de ${trackDef.lesson.discipline} (${question.topic}) e quero entender de forma direta e com um exemplo prático:\n"${question.question}"`,
        autoSend: true,
        extraContext: `Trilha: ${trackDef.name} | Diagnóstico pedagógico da questão: ${question.confusionDiagnosis}`,
      });
    },
    [activeTutorContextKey, openChat, trackDef.lesson.discipline, trackDef.name],
  );

  const handleSaveNote = useCallback((note: StudyNote) => {
    const normalized = normalizeStudyNote({
      ...note,
      scope: note.scope ?? 'lesson',
      track: note.scope === 'global' ? undefined : (note.track ?? currentTrack),
      moduleId: note.scope === 'global' ? null : (note.moduleId ?? resolvedModuleId),
      discipline: note.scope === 'global' ? undefined : (note.discipline ?? trackDef.lesson.discipline),
      lessonTopic: note.scope === 'global' ? undefined : (note.lessonTopic ?? trackDef.lesson.topic),
    });
    setNotes((prev) => {
      const next = [normalized, ...prev].slice(0, 120);
      try {
        localStorage.setItem('medusa_edu_notes_v2', JSON.stringify(next));
      } catch {}
      void syncEducationStateToCloud({ notes: next });
      return next;
    });
  }, [currentTrack, resolvedModuleId, trackDef.lesson.discipline, trackDef.lesson.topic]);

  const handleUpdateNote = useCallback((id: string, newText: string) => {
    setNotes((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, text: newText } : n));
      try {
        localStorage.setItem('medusa_edu_notes_v2', JSON.stringify(next));
      } catch {}
      void syncEducationStateToCloud({ notes: next });
      return next;
    });
  }, []);

  const handleDeleteNote = useCallback((id: string) => {
    setNotes((prev) => {
      const next = prev.filter((n) => n.id !== id);
      try {
        localStorage.setItem('medusa_edu_notes_v2', JSON.stringify(next));
      } catch {}
      void syncEducationStateToCloud({ notes: next });
      return next;
    });
  }, []);

  // Garantia de Focus Mode nos estados de estudo ativos
  useEffect(() => {
    const isStudyActive = [
      'study',
      'transitioning_to_voice_exercise',
      'voice_exercise',
      'transitioning_to_immersion',
      'live_immersion',
      'transitioning_to_exercises',
      'exercises',
      'transitioning_to_flashcards',
      'flashcards',
      'completion',
    ].includes(sessionState);
    if (isStudyActive && mode !== 'foco') {
      setMode('foco');
    }
  }, [sessionState, mode, setMode]);

  // A etapa "transitioning_to_exercises" é compartilhada por dois caminhos diferentes: ENEM/
  // Faculdade saltam direto de Aula, enquanto Inglês chega vindo de Live Immersion. A tela que
  // deve receder (`study-recede`) durante essa transição depende de qual delas está saindo.
  const showStudyStage =
    sessionState === 'study' ||
    sessionState === 'transitioning_to_voice_exercise' ||
    (sessionState === 'transitioning_to_exercises' && currentTrack !== 'ingles');
  const showLiveImmersion =
    sessionState === 'live_immersion' ||
    (sessionState === 'transitioning_to_exercises' && currentTrack === 'ingles');

  return (
    <main
      id="education-experience-root"
      className={`orbita-education w-full flex-1 flex flex-col relative transition-all duration-300 ${
        showStudyStage
          ? 'px-2 sm:px-6 max-w-none pt-2'
          : 'px-4 sm:px-8 max-w-7xl mx-auto pt-4'
      }`}
    >
      {/* 1. Visão Geral / Dashboard da Trilha com Seletor Multi-Trilha */}
      {sessionState === 'dashboard' && (
        <EducationDashboard
          currentTrack={currentTrack}
          onSelectTrack={handleSelectTrack}
          onStartStudy={handleStartStudy}
          onStartModule={handleStartModule}
          isSessionCompleted={isSessionCompleted}
          completedScore={sessionResult?.scorePercentage ?? 80}
          interruptedSession={interruptedSession}
          onResumeInterruptedSession={handleResumeInterruptedSession}
          onDiscardInterruptedSession={handleDiscardInterruptedSession}
          completedModules={completedModules}
          lastOpenedLesson={lastOpenedLesson}
          onResumeLastOpened={handleResumeLastOpened}
        />
      )}

      {/* 2. Loading State: Preparando aula da trilha */}
      {sessionState === 'loading' && (
        <StudyLoadingState
          trackDef={trackDef}
          onCancel={handleReturnToDashboard}
          onComplete={handleLoadingComplete}
          simulateFailure={isSimulateFailureActive}
          onSimulatedError={handleLoadingError}
        />
      )}

      {/* 3. Ready State: Aula pronta com metadados da trilha ativa */}
      {sessionState === 'ready' && (
        <StudyReadyState
          onEnterStudy={handleEnterStudyMode}
          trackDef={trackDef}
        />
      )}

      {/* 4. Error State: Recuperável */}
      {sessionState === 'error' && (
        <StudyErrorState
          onRetry={handleRetryFromError}
          onReturnToDashboard={handleReturnToDashboard}
        />
      )}

      {/* 5. Study Mode: Entrada suave Framer Motion (zero corte seco!) */}
      <AnimatePresence mode="wait">
        {showStudyStage && (
          <motion.div
            key="study-stage-active"
            id="lesson-transition-wrapper"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={sessionState === 'transitioning_to_voice_exercise' || (sessionState === 'transitioning_to_exercises' && currentTrack !== 'ingles') ? 'study-recede' : ''}
          >
            <StudyModeView
              trackDef={trackDef}
              activeModuleId={resolvedModuleId}
              onCompleteLesson={handleCompleteLesson}
              onOpenTutor={handleOpenTutorFromVideo}
              notes={notes}
              onSaveNote={handleSaveNote}
              onUpdateNote={handleUpdateNote}
              onDeleteNote={handleDeleteNote}
              onInterruptLesson={handleInterruptLesson}
              initialTimeSeconds={activeResumeTimeSeconds ?? undefined}
              initialViewMode={activeResumeViewMode ?? undefined}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 5b. Somente Inglês: Exercício de Voz (Idle -> Listening -> Processing -> Resposta) */}
      {(sessionState === 'voice_exercise' || sessionState === 'transitioning_to_immersion') && trackDef.voicePrompts && (
        <div className={sessionState === 'transitioning_to_immersion' ? 'study-recede' : ''}>
          <VoiceExerciseView trackDef={trackDef} onFinish={handleFinishVoiceExercise} />
        </div>
      )}

      {/* 5c. Somente Inglês: Live Immersion (cenário de conversação guiada) */}
      {showLiveImmersion && trackDef.immersionScenario && (
        <div className={sessionState === 'transitioning_to_exercises' ? 'study-recede' : ''}>
          <LiveImmersionView trackDef={trackDef} onFinish={handleFinishImmersion} />
        </div>
      )}

      {/* 6. Exercícios: Prática Deliberada da Trilha Ativa */}
      {(sessionState === 'exercises' || sessionState === 'transitioning_to_flashcards') && (
        <div className={sessionState === 'transitioning_to_flashcards' ? 'study-recede' : ''}>
          <StudyExercisesView
            trackDef={trackDef}
            onFinishExercises={handleFinishExercises}
            onOpenTutorForError={handleOpenTutorForError}
          />
        </div>
      )}

      {/* 6b. Somente Inglês: Flashcards de Vocabulário */}
      {sessionState === 'flashcards' && trackDef.vocabulary && (
        <FlashcardsView trackDef={trackDef} onFinish={handleFinishFlashcards} />
      )}

      {/* 7. Conclusão da Sessão: Métricas Derivadas Auditáveis */}
      {sessionState === 'completion' && sessionResult && (
        <StudyCompletionView
          result={sessionResult}
          trackDef={trackDef}
          onReturnToEducation={handleReturnToEducation}
        />
      )}

      {/* Revisão interativa completa (flashcards + resumo + quiz sem vídeo) */}
      <LessonReviewModal />

      {/* Cronograma do ENEM em contexto (Refinamento Visual §10) — acionável tanto do Context
          Panel quanto de dentro do Study Mode; "Iniciar Sessão" só é oferecido quando estamos no
          dashboard (nunca por cima de uma sessão já em andamento, ver CronogramaOverlay.tsx). */}
      <CronogramaOverlay onStartStudy={sessionState === 'dashboard' ? handleStartStudy : undefined} />
    </main>
  );
}
