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
    facultyExtraDisciplines,
  } = useEducationPanel();
  const { openChat } = useMedusaChat();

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

  const [interruptedSession, setInterruptedSession] = useState<{
    track: StudyTrack;
    moduleId?: string | null;
    currentTimeSeconds: number;
    viewMode: LessonViewMode;
  } | null>(null);

  useEffect(() => {
    try {
      const lastLessonRaw = localStorage.getItem('medusa_last_opened_lesson_v1');
      const lastLesson = lastLessonRaw ? JSON.parse(lastLessonRaw) : null;
      if (lastLesson && ['vestibular', 'ingles', 'faculdade'].includes(lastLesson.track)
        && typeof lastLesson.moduleId === 'string') setLastOpenedLesson(lastLesson);
      const savedTrack = localStorage.getItem('medusa_education_track') as StudyTrack | null;
      if (savedTrack && ['vestibular', 'ingles', 'faculdade'].includes(savedTrack)) {
        setCurrentTrack(savedTrack);
      }
      const rawNotes = localStorage.getItem('medusa_edu_notes_v2');
      if (rawNotes) {
        const parsed = JSON.parse(rawNotes);
        if (Array.isArray(parsed)) setNotes(parsed);
      }
      const rawMods = localStorage.getItem('medusa_edu_completed_modules_v2');
      if (rawMods) {
        const parsed = JSON.parse(rawMods);
        if (Array.isArray(parsed)) setCompletedModules(parsed);
      }
      const rawInt = localStorage.getItem('medusa_edu_interrupted_v2');
      if (rawInt) {
        const parsed = JSON.parse(rawInt);
        if (parsed && typeof parsed === 'object') setInterruptedSession(parsed);
      }
    } catch {}
  }, []);
  const [activeResumeTimeSeconds, setActiveResumeTimeSeconds] = useState<number | null>(null);
  const [activeResumeViewMode, setActiveResumeViewMode] = useState<LessonViewMode | null>(null);
  const [activeModuleId, setActiveModuleId] = useState<string | null>(null);
  const [lastOpenedLesson, setLastOpenedLesson] = useState<{
    track: StudyTrack;
    moduleId: string;
    discipline: string;
    topic: string;
    viewMode: LessonViewMode;
  } | null>(null);

  // Hidratação silenciosa do Supabase ao montar (espelha PC + celular sem sobrescrever rascunho vazio)
  useEffect(() => {
    let alive = true;
    void fetchEducationStateFromCloud().then((cloud) => {
      if (!alive || !cloud) return;
      if (Array.isArray(cloud.notes) && cloud.notes.length > 0) {
        setNotes((prev) => (prev.length >= (cloud.notes as StudyNote[]).length ? prev : (cloud.notes as StudyNote[])));
      }
      if (Array.isArray(cloud.completed_modules) && cloud.completed_modules.length > 0) {
        setCompletedModules((prev) => Array.from(new Set([...prev, ...(cloud.completed_modules as string[])])));
      }
      if (cloud.interrupted_session && typeof cloud.interrupted_session === 'object') {
        setInterruptedSession((prev) => prev ?? (cloud.interrupted_session as typeof prev));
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

  // Definição da trilha ativa + injeção do módulo real selecionado (Faculdade, ENEM e Inglês!)
  const baseTrackDef = TRACK_DEFINITIONS[currentTrack];
  const resolvedModuleId = React.useMemo(() => {
    const selectedModuleIds = currentTrack === 'faculdade'
      ? [...(baseTrackDef.disciplines ?? []), ...facultyExtraDisciplines].find((discipline) => discipline.code === faculdadeDisciplineCode)?.content.map((module) => module.id) ?? []
      : baseTrackDef.modules.map((module) => module.id);
    const activeBelongsToSelection = isModuleInSelection(activeModuleId, selectedModuleIds);
    if (activeModuleId && activeBelongsToSelection && ADM_REAL_LESSONS[activeModuleId]) return activeModuleId;
    if (currentTrack === 'faculdade') {
      const allDisciplines = [...(baseTrackDef.disciplines ?? []), ...facultyExtraDisciplines];
      const disc = allDisciplines.find((d) => d.code === faculdadeDisciplineCode);
      const inProg = disc?.content.find((m) => m.status === 'in_progress') ?? disc?.content[0];
      if (inProg && ADM_REAL_LESSONS[inProg.id]) return inProg.id;
      return 'fac-mod-3';
    }
    const firstTrackMod =
      baseTrackDef.modules.find((m) => m.status === 'in_progress') ?? baseTrackDef.modules[0];
    if (firstTrackMod && ADM_REAL_LESSONS[firstTrackMod.id]) return firstTrackMod.id;
    return null;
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

  // Alternância de Trilha sem reload de página. O Island participa da troca com um pulso do
  // próprio catálogo canônico (processing -> active) — sem inventar um 11º estado — e o
  // conteúdo dependente da trilha se remonta com a animação de entrada já existente (ver
  // StudyModeView.tsx), então a troca é percebida como o mesmo Study Mode reorganizando o
  // contexto, não uma tela nova substituindo a anterior.
  const handleSelectTrack = useCallback(
    (track: StudyTrack) => {
      if (track === currentTrack) return;
      const restingIslandState = sessionState === 'study' ? 'active' : 'idle';
      setIslandState('processing');
      setCurrentTrack(track);
      setActiveModuleId(null);
      window.setTimeout(() => {
        setIslandState(restingIslandState);
      }, 320);
    },
    [currentTrack, sessionState, setIslandState]
  );

  // 1. Entrada INSTANTÂNEA (< 150ms) na aula — elimina os 5,2s de espera artificial (Loading 3,4s + Ready 1,8s)!
  // Mantém Loading/Error apenas quando `?qa=1` força `simulateError = true`.
  const handleStartStudy = useCallback(
    (simulateError = false, moduleId?: string, preferredViewMode?: LessonViewMode) => {
      const targetModId = moduleId || resolvedModuleId || undefined;
      if (targetModId) setActiveModuleId(targetModId);
      if (preferredViewMode) {
        setActiveResumeViewMode(preferredViewMode);
      } else if (!interruptedSession) {
        setActiveResumeViewMode(null);
      }
      setIsSimulateFailureActive(simulateError);
      setPreviousShellMode(mode === 'foco' ? 'amplo' : mode);

      // Registra "Continuar de onde parei" (< 10s na próxima visita)
      if (targetModId) {
        const meta = getRealModuleLesson(targetModId);
        const snap = {
          track: currentTrack,
          moduleId: targetModId,
          discipline: meta?.discipline || baseTrackDef.lesson.discipline,
          topic: meta?.topic || baseTrackDef.lesson.topic,
          viewMode: preferredViewMode || 'aula-resumo',
        };
        setLastOpenedLesson(snap);
        try {
          localStorage.setItem('medusa_last_opened_lesson_v1', JSON.stringify(snap));
        } catch {}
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
    [baseTrackDef.lesson.discipline, baseTrackDef.lesson.topic, currentTrack, interruptedSession, mode, resolvedModuleId, setIslandState, setMode]
  );

  const handleStartModule = useCallback(
    (moduleId: string, preferredViewMode?: LessonViewMode) => {
      handleStartStudy(false, moduleId, preferredViewMode);
    },
    [handleStartStudy]
  );

  const handleResumeLastOpened = useCallback(() => {
    if (!lastOpenedLesson) {
      handleStartStudy(false);
      return;
    }
    if (lastOpenedLesson.track !== currentTrack) {
      setCurrentTrack(lastOpenedLesson.track);
    }
    handleStartStudy(false, lastOpenedLesson.moduleId, lastOpenedLesson.viewMode);
  }, [currentTrack, handleStartStudy, lastOpenedLesson]);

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
      try {
        localStorage.removeItem('medusa_edu_interrupted_v2');
      } catch {}
      setInterruptedSession(null);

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
      const snap = { track: currentTrack, moduleId: resolvedModuleId, currentTimeSeconds, viewMode };
      setInterruptedSession(snap);
      try {
        localStorage.setItem('medusa_edu_interrupted_v2', JSON.stringify(snap));
      } catch {}
      void syncEducationStateToCloud({ interrupted_session: snap, active_track: currentTrack, active_module_id: resolvedModuleId });
      setSessionState('dashboard');
      setIslandState('idle');
      setMode(previousShellMode || 'amplo');
    },
    [currentTrack, resolvedModuleId, previousShellMode, setIslandState, setMode]
  );

  const handleDiscardInterruptedSession = useCallback(() => {
    setInterruptedSession(null);
    setActiveResumeTimeSeconds(null);
    setActiveResumeViewMode(null);
    try {
      localStorage.removeItem('medusa_edu_interrupted_v2');
    } catch {}
    void syncEducationStateToCloud({ interrupted_session: null });
    playFeedback('navigation');
  }, []);

  const handleResumeInterruptedSession = useCallback(() => {
    if (interruptedSession && interruptedSession.track === currentTrack) {
      setActiveResumeTimeSeconds(interruptedSession.currentTimeSeconds);
      setActiveResumeViewMode(interruptedSession.viewMode);
      const resumeMod = interruptedSession.moduleId ?? undefined;
      setInterruptedSession(null);
      try {
        localStorage.removeItem('medusa_edu_interrupted_v2');
      } catch {}
      void syncEducationStateToCloud({ interrupted_session: null });
      handleStartStudy(false, resumeMod);
      return;
    }
    handleStartStudy(false);
  }, [interruptedSession, currentTrack, handleStartStudy]);

  // Abrir Medusa IA unificada a partir da aula (substitui o antigo Tutor separado)
  const handleOpenTutorFromVideo = useCallback(
    (timestamp: number) => {
      const mins = Math.floor(timestamp / 60);
      const secs = Math.floor(timestamp % 60);
      const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      openChat({
        extraContext: `Estudando agora: ${trackDef.name} — ${trackDef.lesson.discipline}: ${trackDef.lesson.topic} (tempo: ${formatted}).`,
      });
    },
    [openChat, trackDef.lesson.discipline, trackDef.lesson.topic, trackDef.name],
  );

  // Abrir Medusa IA unificada a partir de erro no exercício ("[ Entender meu erro ]")
  const handleOpenTutorForError = useCallback(
    (question: ExerciseQuestion) => {
      openChat({
        prompt: `Errei esta questão de ${trackDef.lesson.discipline} (${question.topic}) e quero entender de forma direta e com um exemplo prático:\n"${question.question}"`,
        autoSend: true,
        extraContext: `Diagnóstico pedagógico da questão: ${question.confusionDiagnosis}`,
      });
    },
    [openChat, trackDef.lesson.discipline],
  );

  const handleSaveNote = useCallback((note: StudyNote) => {
    setNotes((prev) => {
      const next = [note, ...prev].slice(0, 60);
      try {
        localStorage.setItem('medusa_edu_notes_v2', JSON.stringify(next));
      } catch {}
      void syncEducationStateToCloud({ notes: next });
      return next;
    });
  }, []);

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
      className={`w-full flex-1 flex flex-col relative transition-all duration-300 ${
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
