'use client';
import { LocalPronunciation } from './LocalPronunciation';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { useSystemReducedMotion } from '@/lib/useSystemReducedMotion';
import { TrackDefinition, LiveSummaryPoint, StudyNote, LessonViewMode } from './types';
import { LessonWrittenContent } from './LessonWrittenContent';
import { useEducationPanel } from '@/context/EducationPanelContext';
import { useShell } from '@/context/ShellContext';
import { useEscapeKey } from '@/lib/useEscapeKey';
import { getTrackAccent } from './trackAccent';
import { playFeedback } from '@/lib/audioFeedback';
import { AnimatedIcon } from '@/components/ui/AnimatedIcon';
import { LearningStorageService } from '@/foundation/persistence/learningStorage';
import { openDockedAIChat } from '@/lib/aiPanelBus';
import { getRealModuleLesson } from './admRealLessons';
import { syncEducationStateToCloud } from './studyDeadlines';
import { partitionStudyNotes } from '@/lib/education/contextIsolation';

interface RealYouTubeLesson {
  videoId: string;
  title: string;
  channelTitle: string;
  publishedAt: string;
  url: string;
  durationFormatted?: string;
  viewCount?: number;
  qualityScore?: number;
}

interface StudyModeViewProps {
  trackDef: TrackDefinition;
  activeModuleId?: string | null;
  onCompleteLesson: () => void;
  onOpenTutor: (timestamp: number) => void;
  notes: StudyNote[];
  onSaveNote: (note: StudyNote) => void;
  onUpdateNote?: (id: string, newText: string) => void;
  onDeleteNote?: (id: string) => void;
  onInterruptLesson: (currentTimeSeconds: number, viewMode: LessonViewMode) => void;
  initialTimeSeconds?: number;
  initialViewMode?: LessonViewMode;
}

export function StudyModeView({
  trackDef,
  activeModuleId,
  onCompleteLesson,
  onOpenTutor,
  notes,
  onSaveNote,
  onUpdateNote,
  onDeleteNote,
  onInterruptLesson,
  initialTimeSeconds = 0,
  initialViewMode = 'aula-resumo',
}: StudyModeViewProps) {
  const reducedMotion = useSystemReducedMotion();
  const { lesson, summaryPoints: initialSummaryPoints } = trackDef;
  const realModule = getRealModuleLesson(activeModuleId);
  const isIngles = trackDef.id === 'ingles';
  const accent = getTrackAccent(trackDef.id);
  const { openCronogramaOverlay } = useEducationPanel();
  const { isQuiet, toggleQuiet, setIslandActivity, triggerIslandNotification } = useShell();

  // Cronômetro real de foco — começa PAUSADO em 00:00 (nunca dispara sozinho antes do usuário iniciar!)
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(initialTimeSeconds);
  const [showInterruptConfirm, setShowInterruptConfirm] = useState(false);
  const [ytVideos, setYtVideos] = useState<RealYouTubeLesson[]>([]);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [ytLoading, setYtLoading] = useState(true);
  const [ytCached, setYtCached] = useState(false);

  // Trava de Foco opcional (Fullscreen + silencia notificações do site + exige segurar 3s para sair)
  const [focusLockRemaining, setFocusLockRemaining] = useState<number>(0);
  const focusTotal = React.useRef(0);
  const [showFocusPicker, setShowFocusPicker] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [tabSwitchNotice, setTabSwitchNotice] = useState<string | null>(null);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const holdIntervalRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const isFocusLocked = focusLockRemaining > 0;

  // Edição inline de notas
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');

  useEscapeKey(showInterruptConfirm, () => setShowInterruptConfirm(false));
  useEscapeKey(showFocusPicker, () => setShowFocusPicker(false));

  // Busca automática e inteligente de videoaula recente no YouTube para o tema atual
  useEffect(() => {
    let alive = true;
    setYtLoading(true);
    const langParam = isIngles ? 'en' : 'pt';
    const q = realModule?.youtubeQuery
      ? realModule.youtubeQuery
      : isIngles
        ? `${lesson.topic} English B2 lesson`
        : `${lesson.discipline} ${lesson.topic} aula`;
    fetch(`/api/youtube?q=${encodeURIComponent(q)}&lang=${langParam}&duration=medium&years=3&max=4`)
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        const list: RealYouTubeLesson[] = Array.isArray(d?.items) ? d.items : [];
        setYtVideos(list);
        setYtCached(Boolean(d?.cached));
        if (list[0]?.videoId) {
          setSelectedVideoId(list[0].videoId);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setYtLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [lesson.discipline, lesson.topic, isIngles, realModule?.youtubeQuery]);

  // Registro real da sessão de foco — ciclo limpo (Lote A P0):
  // NÃO inicia sessão nem conta tempo só por abrir a tela; só inicia no clique explícito de Play.
  const wasRunningRef = React.useRef(false);
  const sessionStartedRef = React.useRef(false);
  const toggleStudyTimer = React.useCallback(() => {
    if (!isQuiet) {
      playFeedback(isTimerRunning ? 'session_pause' : sessionStartedRef.current ? 'session_resume' : 'session_start');
    }
    setIsTimerRunning((running) => !running);
  }, [isQuiet, isTimerRunning]);

  React.useEffect(() => {
    if (isTimerRunning && !sessionStartedRef.current) {
      sessionStartedRef.current = true;
      try {
        localStorage.setItem('medusa_active_lesson_start_ms', String(Date.now()));
      } catch {}
      LearningStorageService.startFocusSession({
        track: trackDef.id,
        topic: lesson.topic,
        discipline: lesson.discipline,
        targetDurationSeconds: lesson.actualDurationSeconds,
      });
    } else if (sessionStartedRef.current && wasRunningRef.current !== isTimerRunning) {
      if (!isTimerRunning) {
        LearningStorageService.pauseFocusSession();
      } else {
        LearningStorageService.resumeFocusSession();
      }
    }
    wasRunningRef.current = isTimerRunning;
  }, [isTimerRunning, trackDef.id, lesson.topic, lesson.discipline, lesson.actualDurationSeconds]);

  const [activeTab, setActiveTab] = useState<'summary' | 'notes' | 'vocabulary'>('summary');
  const [lessonViewMode, setLessonViewMode] = useState<LessonViewMode>(initialViewMode);
  const isAulaFocusMode = lessonViewMode === 'aula';
  const isResumoFocusMode = lessonViewMode === 'resumo';
  const [newNoteText, setNewNoteText] = useState('');
  const [noteScopeFilter, setNoteScopeFilter] = useState<'lesson' | 'global'>('lesson');
  const [newNoteScope, setNewNoteScope] = useState<'lesson' | 'global'>('lesson');
  const [noteSavedFeedback, setNoteSavedFeedback] = useState<string | null>(null);
  const summaryPoints: LiveSummaryPoint[] = initialSummaryPoints;

  const { lessonNotes, globalNotes } = React.useMemo(
    () =>
      partitionStudyNotes(notes, {
        track: trackDef.id,
        moduleId: activeModuleId,
        discipline: lesson.discipline,
      }),
    [notes, trackDef.id, activeModuleId, lesson.discipline],
  );
  const visibleNotes = noteScopeFilter === 'lesson' ? lessonNotes : globalNotes;

  // Atalhos rápidos de teclado (1=Vídeo, 2=Vídeo+Aula, 3=Aula Escrita, N=Notas) — ignorados ao digitar
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '1') {
        setLessonViewMode('aula');
        playFeedback('mode_switch');
      } else if (e.key === '2') {
        setLessonViewMode('aula-resumo');
        playFeedback('mode_switch');
      } else if (e.key === '3') {
        setLessonViewMode('resumo');
        playFeedback('mode_switch');
      } else if (e.key.toLowerCase() === 'n') {
        if (lessonViewMode === 'aula') setLessonViewMode('aula-resumo');
        setActiveTab('notes');
        setTimeout(() => document.getElementById('note-input-textarea')?.focus(), 80);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lessonViewMode]);

  // Só conta o tempo quando o usuário inicia o cronômetro de foco
  useEffect(() => {
    if (!isTimerRunning) return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  // Trava de Foco: contagem regressiva + silenciamento do Island + detector suave de troca de aba + Não Perturbe no celular Android
  const sendAndroidFocusCommand = React.useCallback(
    (command: 'enable_dnd' | 'disable_dnd', durationMinutes?: number, reason?: string) => {
      void fetch('/api/android/focus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command, durationMinutes, reason }),
      }).catch(() => null);
    },
    [],
  );

  const releaseFocusLock = React.useCallback(
    (completed = false) => {
      setFocusLockRemaining(0);
      setHoldProgress(0);
      toggleQuiet(false);
      setIslandActivity(null, 'study');
      sendAndroidFocusCommand('disable_dnd', undefined, `Foco encerrado · ${lesson.discipline}`);
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
      if (completed) {
        playFeedback('completion');
        triggerIslandNotification({
          title: 'Bloco de foco concluído!',
          desc: `${lesson.discipline} · ${lesson.topic}`,
          badge: 'Foco ✓',
          state: 'success',
          durationMs: 5500,
        });
      }
    },
    [lesson.discipline, lesson.topic, sendAndroidFocusCommand, setIslandActivity, toggleQuiet, triggerIslandNotification],
  );

  const activateFocusLock = (minutes: number) => {
    const secs = minutes * 60;
    setShowFocusPicker(false);
    focusTotal.current = secs;
    setFocusLockRemaining(secs);
    setIsTimerRunning(true);
    setTabSwitchNotice(null);
    toggleQuiet(true);
    sendAndroidFocusCommand('enable_dnd', minutes, `Estudo Medusa · ${lesson.discipline}`);
    if (typeof document !== 'undefined' && !document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
    playFeedback('success');
  };

  useEffect(() => {
    if (!isFocusLocked) return;
    const interval = setInterval(() => {
      setFocusLockRemaining((prev) => {
        if (prev <= 1) {
          setTimeout(() => releaseFocusLock(true), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isFocusLocked, releaseFocusLock]);

  useEffect(() => {
    if (isFocusLocked) {
      setIslandActivity({
        title: 'Trava de foco ativa',
        desc: lesson.topic,
        badge: formatTime(focusLockRemaining),
        state: 'focus',
        kind: 'focus',
        progress: focusTotal.current > 0 ? 1 - focusLockRemaining / focusTotal.current : undefined,
        actionLabel: 'Ver controle de foco',
        onAction: () => document.getElementById('btn-unlock-focus-hold')?.focus(),
      }, 'study');
      return;
    }
    if (!isTimerRunning && !sessionStartedRef.current) return;
    setIslandActivity({
      title: isTimerRunning ? 'Estudo em andamento' : 'Estudo pausado',
      desc: lesson.topic,
      badge: formatTime(elapsedSeconds),
      kind: 'study',
      state: 'context',
      actionLabel: isTimerRunning ? 'Pausar cronômetro' : 'Retomar cronômetro',
      onAction: toggleStudyTimer,
    }, 'study');
  }, [isFocusLocked, focusLockRemaining, isTimerRunning, elapsedSeconds, lesson.topic, setIslandActivity, toggleStudyTimer]);

  useEffect(() => {
    if (!isFocusLocked || typeof document === 'undefined') return;
    const handleVisibility = () => {
      if (!document.hidden) {
        setTabSwitchCount((prev) => {
          const nextCount = prev + 1;
          try {
            const raw = localStorage.getItem('medusa_focus_telemetry_v1');
            const arr = raw ? JSON.parse(raw) : [];
            const ev = {
              type: 'tab_switch',
              topic: lesson.topic,
              discipline: lesson.discipline,
              countInSession: nextCount,
              at: new Date().toISOString(),
            };
            const merged = [ev, ...(Array.isArray(arr) ? arr : [])].slice(0, 40);
            localStorage.setItem('medusa_focus_telemetry_v1', JSON.stringify(merged));
            void syncEducationStateToCloud({ focus_telemetry: merged });
          } catch {}
          return nextCount;
        });
        setTabSwitchNotice('Saída de aba registrada no seu histórico de foco (disponível para as IAs) — volte para a aula.');
        setTimeout(() => setTabSwitchNotice(null), 5000);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [isFocusLocked, lesson.discipline, lesson.topic]);

  useEffect(() => {
    return () => {
      if (holdIntervalRef.current) clearInterval(holdIntervalRef.current);
      toggleQuiet(false);
      setIslandActivity(null, 'study');
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    };
  }, [setIslandActivity, toggleQuiet]);

  const startHoldToUnlock = () => {
    if (!isFocusLocked) return;
    if (holdIntervalRef.current) clearInterval(holdIntervalRef.current);
    const startedAt = Date.now();
    holdIntervalRef.current = setInterval(() => {
      const pct = Math.min(100, Math.round(((Date.now() - startedAt) / 3000) * 100));
      setHoldProgress(pct);
      if (pct >= 100) {
        if (holdIntervalRef.current) clearInterval(holdIntervalRef.current);
        holdIntervalRef.current = null;
        releaseFocusLock(false);
        setShowInterruptConfirm(true);
      }
    }, 50);
  };

  const cancelHoldToUnlock = () => {
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    setHoldProgress(0);
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainder = Math.floor(secs % 60);
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

  const handleBookmarkCurrentPoint = () => {
    const activeVid = ytVideos.find((v) => v.videoId === selectedVideoId);
    const timeLabel = elapsedSeconds > 0 ? ` (${formatTime(elapsedSeconds)})` : '';
    const label = activeVid ? `${activeVid.title}${timeLabel}` : `${lesson.topic}${timeLabel}`;
    const note: StudyNote = {
      id: `note-${Date.now()}`,
      timestamp: elapsedSeconds,
      formattedTime: formatTime(elapsedSeconds),
      text: `Ponto marcado: ${label}`,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      scope: 'lesson',
      track: trackDef.id,
      moduleId: activeModuleId ?? null,
      discipline: lesson.discipline,
      lessonTopic: lesson.topic,
    };
    onSaveNote(note);
    try {
      const raw = localStorage.getItem('medusa_study_bookmarks_v1');
      const arr = raw ? JSON.parse(raw) : [];
      const entry = {
        id: note.id,
        topic: lesson.topic,
        discipline: lesson.discipline,
        label,
        time: formatTime(elapsedSeconds),
        createdAt: new Date().toISOString(),
      };
      localStorage.setItem(
        'medusa_study_bookmarks_v1',
        JSON.stringify([entry, ...(Array.isArray(arr) ? arr : [])].slice(0, 30)),
      );
    } catch {}
    playFeedback('success');
    setNoteSavedFeedback('Ponto salvo para sua revisão');
    setTimeout(() => setNoteSavedFeedback(null), 2400);
  };

  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteText.trim()) return;

    const note: StudyNote = {
      id: `note-${Date.now()}`,
      timestamp: elapsedSeconds,
      formattedTime: formatTime(elapsedSeconds),
      text: newNoteText.trim(),
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      scope: newNoteScope,
      track: newNoteScope === 'global' ? undefined : trackDef.id,
      moduleId: newNoteScope === 'global' ? null : (activeModuleId ?? null),
      discipline: newNoteScope === 'global' ? undefined : lesson.discipline,
      lessonTopic: newNoteScope === 'global' ? undefined : lesson.topic,
    };

    onSaveNote(note);
    setNewNoteText('');
    setNoteScopeFilter(newNoteScope);
    setNoteSavedFeedback(newNoteScope === 'global' ? 'Nota global salva' : 'Nota salva nesta aula');
    setTimeout(() => setNoteSavedFeedback(null), 2200);
  };

  return (
    <div
      id="study-mode-container"
      className={`study-stage-enter w-full flex flex-col gap-4 pb-8 transition-all duration-300 ${
        isAulaFocusMode ? 'max-w-none px-0 sm:px-2' : 'max-w-7xl mx-auto'
      }`}
    >
      {/* Topo Sticky da Sessão — linha única alinhada sem quebra estranha */}
      <div className="sticky-study-header px-4 py-3 mb-0.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-subtle rounded-2xl border border-border/60 bg-surface/85 backdrop-blur-md">
        <div className="space-y-0.5 min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${accent.solidBg} living-pulse`} />
            <span className={`text-[10px] font-mono font-semibold uppercase tracking-wider ${accent.text}`}>
              {trackDef.name} · Em estudo
            </span>
          </div>
          <h1 className="text-[16px] sm:text-[18px] font-bold tracking-tight text-text-primary truncate">
            {lesson.discipline} · {lesson.topic}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
          <button
            type="button"
            id="btn-open-study-tutor"
            onClick={() => {
              playFeedback('open');
              onOpenTutor(elapsedSeconds);
            }}
            title="Tirar dúvida com o Tutor IA dentro do contexto desta aula"
            className="btn-interactive bg-[#C6B7F5]/20 hover:bg-[#C6B7F5]/30 border border-[#C6B7F5]/55 text-text-primary px-3 py-1.5 rounded-full text-[11.5px] font-semibold transition-colors shadow-subtle flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
          >
            <span className="material-symbols-outlined text-[15px] text-[#7663B8] dark:text-[#C6B7F5]">auto_awesome</span>
            <span>Tutor IA</span>
          </button>

          {isFocusLocked ? (
            <button
              type="button"
              id="btn-unlock-focus-hold"
              onKeyDown={(event) => {
                if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) startHoldToUnlock();
              }}
              onKeyUp={cancelHoldToUnlock}
              onBlur={cancelHoldToUnlock}
              onPointerDown={startHoldToUnlock}
              onPointerUp={cancelHoldToUnlock}
              onPointerLeave={cancelHoldToUnlock}
              onPointerCancel={cancelHoldToUnlock}
              title="Trava de foco ativa: segure por 3 segundos para destravar e sair"
              className="relative overflow-hidden bg-amber-500/15 border border-amber-500/50 text-amber-300 px-3 py-1.5 rounded-full text-[11.5px] font-semibold flex items-center gap-1.5 select-none whitespace-nowrap shrink-0"
            >
              <span
                className="absolute inset-y-0 left-0 bg-amber-500/35 transition-[width] duration-75 pointer-events-none"
                style={{ width: `${holdProgress}%` }}
              />
              <span className="material-symbols-outlined text-[14px] relative z-10">lock</span>
              <span className="relative z-10 tabular-nums">
                {holdProgress > 0
                  ? `Destravando (${Math.ceil((3000 - holdProgress * 30) / 1000)}s)...`
                  : `Foco ${formatTime(focusLockRemaining)} · Segure 3s`}
              </span>
            </button>
          ) : (
            <button
              type="button"
              id="btn-interrupt-lesson"
              onClick={() => {
                playFeedback('open');
                setShowInterruptConfirm(true);
              }}
              title="Salvar progresso e sair da aula"
              className="btn-interactive group bg-surface hover:bg-surface-secondary border border-border/70 text-text-secondary hover:text-medusa-alert px-3 py-1.5 rounded-full text-[11.5px] font-medium transition-colors shadow-subtle flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
            >
              <AnimatedIcon name="logout" size={14} />
              <span>Sair</span>
            </button>
          )}

          {/* Seletor da Trava de Foco (disponível em Aula, Aula+Resumo e Resumo) */}
          {!isFocusLocked && (
            <div className="relative shrink-0">
              <button
                type="button"
                id="btn-focus-lock-picker"
                onClick={() => setShowFocusPicker((v) => !v)}
                title="Ativar Trava de Foco: tela cheia, silencia alertas do site e trava saída acidental"
                className="btn-interactive bg-surface hover:bg-surface-secondary border border-border/70 text-text-secondary hover:text-text-primary px-3 py-1.5 rounded-full text-[11.5px] font-medium transition-colors shadow-subtle flex items-center gap-1.5 whitespace-nowrap focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
              >
                <span className="material-symbols-outlined text-[14px] text-medusa-primary">lock_clock</span>
                <span>Trava de Foco</span>
              </button>
              {showFocusPicker && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-surface border border-border/80 shadow-island p-3 z-50 flex flex-col gap-2.5 animate-fadeRise">
                  <div className="space-y-0.5">
                    <span className="text-[11px] font-mono font-bold uppercase text-medusa-primary">
                      Trava de Foco no Navegador
                    </span>
                    <p className="text-[11px] text-text-secondary leading-snug">
                      Entra em tela cheia, silencia alertas do Medusa, registra saídas de aba para as IAs e exige segurar 3s para sair.
                    </p>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[15, 20, 25, 45].map((min) => (
                      <button
                        key={min}
                        type="button"
                        onClick={() => activateFocusLock(min)}
                        className="py-1.5 rounded-xl bg-surface-secondary hover:bg-medusa-primary hover:text-[#1C2420] text-text-primary text-[11.5px] font-mono font-semibold border border-border/60 transition-colors"
                      >
                        {min}m
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            id="btn-trigger-tutor"
            onClick={() => onOpenTutor(elapsedSeconds)}
            className="btn-interactive group bg-surface hover:bg-surface-secondary border border-border/70 text-text-secondary hover:text-text-primary px-3 py-1.5 rounded-full text-[11.5px] font-medium transition-colors shadow-subtle flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
          >
            <span className="material-symbols-outlined text-[14px] text-medusa-primary">auto_awesome</span>
            <span>Medusa IA</span>
          </button>

          <button
            type="button"
            id="btn-complete-lesson-trigger"
            onClick={() => {
              LearningStorageService.completeFocusSession();
              onCompleteLesson();
            }}
            className="btn-interactive group bg-medusa-primary hover:opacity-95 text-[#1C2420] px-3.5 py-1.5 rounded-full text-[11.5px] font-semibold transition-opacity shadow-subtle flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
          >
            <span>Concluir Aula</span>
            <AnimatedIcon name="arrow_forward" size={14} />
          </button>
        </div>
      </div>

      <div key={trackDef.id} id="track-content-region" className="study-stage-enter flex flex-col gap-4">
        {/* Seletor de Composição (transição limpa sem piscar borda branca) */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div
            id="lesson-composition-switcher"
            className="flex items-center gap-1 p-1 bg-surface-secondary/60 border border-border/60 rounded-xl w-fit"
          >
            {(
              [
                { id: 'aula', label: 'Vídeo', icon: 'fullscreen', title: 'Vídeo em foco total (tecla 1)' },
                { id: 'aula-resumo', label: 'Vídeo + Aula', icon: 'view_sidebar', title: 'Vídeo com resumo e analogia ao lado (tecla 2)' },
                { id: 'resumo', label: 'Aula Escrita', icon: 'subject', title: 'Aula escrita completa e simulador interativo (tecla 3)' },
              ] as const
            ).map((m) => {
              const active = lessonViewMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  id={`btn-lesson-mode-${m.id}`}
                  onClick={() => {
                    setLessonViewMode(m.id);
                    playFeedback('mode_switch');
                  }}
                  title={m.title}
                  aria-label={m.label}
                  className={`relative px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors duration-150 flex items-center justify-center gap-1.5 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none ${
                    active ? 'text-text-primary font-semibold' : 'text-text-muted hover:text-text-primary'
                  }`}
                  aria-pressed={active}
                >
                  {active && (
                    <motion.span
                      layoutId="study-mode-switcher-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className={`absolute inset-0 rounded-lg bg-surface shadow-subtle border ${accent.softBorder}`}
                    />
                  )}
                  <span className="material-symbols-outlined text-[15px] relative z-10">{m.icon}</span>
                  <span className="hidden sm:inline relative z-10">{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* Cronômetro e Marcar ponto só fazem sentido quando há vídeo visível (ocultos no modo escrito Resumo!) */}
          {!isResumoFocusMode && (
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={toggleStudyTimer}
                aria-pressed={isTimerRunning}
                className={`px-3 py-1.5 rounded-xl border text-[11.5px] font-mono flex items-center gap-1.5 transition-colors duration-150 ${
                  isTimerRunning
                    ? 'bg-medusa-primary/15 border-medusa-primary/45 text-text-primary font-semibold'
                    : 'bg-surface border-border/70 text-text-secondary hover:text-text-primary'
                }`}
                title={isTimerRunning ? 'Pausar cronômetro de foco' : 'Iniciar cronômetro de foco'}
              >
                <span className="material-symbols-outlined text-[15px] text-medusa-primary">
                  {isTimerRunning ? 'pause_circle' : 'play_circle'}
                </span>
                <span className="tabular-nums">{formatTime(elapsedSeconds)}</span>
              </button>

              <button
                type="button"
                id="btn-bookmark-point"
                onClick={handleBookmarkCurrentPoint}
                className="px-3 py-1.5 rounded-xl bg-surface border border-border/70 hover:border-medusa-primary/50 text-[11.5px] font-medium text-text-secondary hover:text-text-primary flex items-center gap-1.5 transition-colors duration-150"
                title="Salvar ponto silenciosamente para a IA usar na revisão"
              >
                <AnimatedIcon name="bookmark" size={14} className="text-medusa-primary" />
                <span>Marcar ponto</span>
              </button>
            </div>
          )}
        </div>

        {/* Aviso gentil se saiu da aba durante a Trava de Foco */}
        {tabSwitchNotice && (
          <div className="self-center bg-amber-500/15 text-amber-200 px-4 py-1.5 rounded-full border border-amber-500/40 shadow-calm text-[11.5px] flex items-center gap-1.5 animate-fadeRise">
            <span className="material-symbols-outlined text-[14px]">center_focus_strong</span>
            <span>{tabSwitchNotice}</span>
          </div>
        )}

        {/* Feedback temporário de Nota / Ponto salvo */}
        {noteSavedFeedback && (
          <div className="self-center bg-surface text-text-primary px-4 py-1.5 rounded-full border border-medusa-primary/50 shadow-calm text-[11.5px] font-mono flex items-center gap-1.5 animate-fadeRise">
            <span className="material-symbols-outlined text-medusa-primary text-[14px]">bookmark_added</span>
            <span>{noteSavedFeedback}</span>
          </div>
        )}

        {/* Palco Central */}
        <div
          className="flex flex-col lg:flex-row gap-5 items-stretch"
          style={
            {
              '--aside-basis':
                lessonViewMode === 'aula'
                  ? '0px'
                  : lessonViewMode === 'resumo'
                    ? '100%'
                    : 'clamp(340px, 38%, 440px)',
            } as React.CSSProperties
          }
        >
          {/* ================= COLUNA PRINCIPAL: APENAS O PLAYER DO YOUTUBE (SEM BARRA DUPLICADA) ================= */}
          <section
            id="lesson-stage"
            aria-label="Vídeo da Aula"
            aria-hidden={isResumoFocusMode}
            className={`flex flex-col overflow-hidden w-full min-w-0 ${
              isAulaFocusMode
                ? 'bg-black border-0 shadow-2xl rounded-2xl flex-1 w-full'
                : 'bg-surface rounded-2xl border border-border/70 shadow-calm lg:flex-1 lg:basis-0'
            } ${isResumoFocusMode ? 'hidden' : 'opacity-100'}`}
          >
            <div
              className={`relative w-full flex-1 flex flex-col bg-[#0B1110] ${
                isAulaFocusMode
                  ? 'min-h-[480px] sm:min-h-[580px] lg:min-h-[calc(100vh-200px)]'
                  : 'min-h-[340px] sm:min-h-[420px] lg:min-h-[460px]'
              }`}
            >
              {selectedVideoId ? (
                <div className="relative w-full h-full flex-1 flex flex-col">
                  <motion.iframe
                    key={selectedVideoId}
                    initial={{ opacity: 0.75, scale: 0.995 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: reducedMotion ? 0 : 0.18 }}
                    src={`https://www.youtube.com/embed/${selectedVideoId}?rel=0&modestbranding=1`}
                    title={`${lesson.discipline} · ${lesson.topic}`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full flex-1 min-h-[320px] border-0"
                  />
                  {/* Barra única limpa abaixo do YouTube — troca de aula com duração real + Quiz IA */}
                  <div className="bg-[#0E1311] border-t border-white/10 px-3 py-2 flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                      {ytVideos.map((v, idx) => (
                        <button
                          key={v.videoId}
                          type="button"
                          onClick={() => setSelectedVideoId(v.videoId)}
                          title={`${v.title} — ${v.channelTitle}${v.durationFormatted ? ` (${v.durationFormatted})` : ''}`}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors flex items-center gap-1.5 max-w-[215px] ${
                            selectedVideoId === v.videoId
                              ? 'bg-medusa-primary text-[#1C2420] font-semibold'
                              : 'bg-white/10 text-white/80 hover:bg-white/20'
                          }`}
                        >
                          <span className="truncate">
                            Aula {idx + 1}: {v.channelTitle}
                          </span>
                          {v.durationFormatted && (
                            <span
                              className={`text-[10px] font-mono shrink-0 px-1 rounded ${
                                selectedVideoId === v.videoId ? 'bg-black/15' : 'bg-white/10 text-white/70'
                              }`}
                            >
                              {v.durationFormatted}
                            </span>
                          )}
                        </button>
                      ))}
                      {ytCached && (
                        <span
                          title="Curadoria inteligente carregada do cache (zero gasto de cota YouTube)"
                          className="text-[10px] font-mono text-white/45 px-1.5 hidden xl:inline"
                        >
                          cache ✓
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openDockedAIChat({
                          prompt: `Explique de forma clara e crie 3 perguntas rápidas de revisão sobre: ${lesson.discipline} — ${lesson.topic}.${
                            notes.length > 0
                              ? `\nConsidere os pontos que marquei na aula: ${notes.slice(-3).map((n) => n.text).join('; ')}`
                              : ''
                          }`,
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-medusa-primary/20 border border-medusa-primary/50 text-medusa-primary text-[11px] font-semibold hover:bg-medusa-primary/30 shrink-0"
                    >
                      Quiz &amp; Resumo IA
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-3 text-white/85">
                  {ytLoading ? (
                    <>
                      <span className="w-7 h-7 rounded-full border-2 border-medusa-primary border-t-transparent animate-spin" />
                      <p className="text-[13px] font-medium">Buscando videoaulas recentes no YouTube...</p>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[34px] text-medusa-primary">smart_display</span>
                      <p className="text-[13px] max-w-sm">
                        Não encontramos uma videoaula embedável agora. Você pode estudar pelo Resumo Interativo ou buscar no YouTube.
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setLessonViewMode('resumo')}
                          className="px-3.5 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold"
                        >
                          Abrir Resumo Interativo
                        </button>
                        <a
                          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${lesson.discipline} ${lesson.topic} aula`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3.5 py-1.5 rounded-xl bg-white/10 text-white text-[12px] font-medium hover:bg-white/20"
                        >
                          Buscar no YouTube ↗
                        </a>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Rodapé conciso do objetivo da aula */}
            {!isAulaFocusMode && (
              <div className="p-4 flex flex-col gap-1 bg-surface border-t border-border/60">
                <h3 className="text-[14px] font-semibold text-text-primary">
                  {lesson.discipline} · {lesson.topic}
                </h3>
                <p className="text-[12px] text-text-secondary leading-relaxed">
                  {lesson.sessionObjective}
                </p>
              </div>
            )}
          </section>

          {/* ================= COLUNA COMPANHEIRA: RESUMO & NOTAS (SEM ROTEIRO FAKE E SEM AVISOS FAKE) ================= */}
          <aside
            aria-label="Resumo e Notas da Aula"
            aria-hidden={isAulaFocusMode}
            className={`study-summary-enter flex flex-col bg-surface rounded-2xl border border-border/70 shadow-calm overflow-hidden w-full ${
              isResumoFocusMode ? 'w-full flex-1' : 'lg:basis-[var(--aside-basis)] lg:flex-none'
            } ${isAulaFocusMode ? 'hidden' : 'opacity-100 min-h-[460px]'}`}
          >
            {isResumoFocusMode ? (
              <LessonWrittenContent
                trackDef={trackDef}
                activeModuleId={activeModuleId}
                onAskTutor={() => onOpenTutor(elapsedSeconds)}
              />
            ) : (
              <>
                <div className="flex items-center border-b border-border/70 bg-surface-secondary/40 p-1.5 gap-1">
                  <button
                    type="button"
                    id="tab-summary"
                    onClick={() => setActiveTab('summary')}
                    className={`flex-1 py-1.5 text-[12px] font-semibold rounded-lg transition-colors duration-150 border text-center flex items-center justify-center gap-1.5 ${
                      activeTab === 'summary'
                        ? 'bg-surface text-text-primary shadow-subtle border-border/60'
                        : 'border-transparent text-text-muted hover:text-text-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">notes</span>
                    <span>Resumo ({summaryPoints.length})</span>
                  </button>

                  {isIngles && trackDef.vocabulary && (
                    <button
                      type="button"
                      id="tab-vocabulary"
                      onClick={() => setActiveTab('vocabulary')}
                      className={`flex-1 py-1.5 text-[12px] font-semibold rounded-lg transition-colors duration-150 border text-center flex items-center justify-center gap-1.5 ${
                        activeTab === 'vocabulary'
                          ? 'bg-surface text-text-primary shadow-subtle border-border/60'
                          : 'border-transparent text-text-muted hover:text-text-primary'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">translate</span>
                      <span>Vocabulário ({trackDef.vocabulary.length})</span>
                    </button>
                  )}

                  <button
                    type="button"
                    id="tab-notes"
                    onClick={() => setActiveTab('notes')}
                    className={`flex-1 py-1.5 text-[12px] font-semibold rounded-lg transition-colors duration-150 border text-center flex items-center justify-center gap-1.5 ${
                      activeTab === 'notes'
                        ? 'bg-surface text-text-primary shadow-subtle border-border/60'
                        : 'border-transparent text-text-muted hover:text-text-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">edit_note</span>
                    <span>Notas ({lessonNotes.length})</span>
                  </button>
                </div>

                {activeTab === 'vocabulary' && trackDef.vocabulary && (
                  <div className="p-4 flex-1 flex flex-col gap-2.5 overflow-y-auto">
                    {trackDef.vocabulary.map((v) => (
                      <div
                        key={v.id}
                        className="p-3 rounded-xl bg-surface-secondary/60 border border-border/60 flex flex-col gap-0.5"
                      >
                        <span className="text-[13px] font-semibold text-text-primary">{v.term}</span>
                        <span className="text-[12px] text-text-secondary">{v.translation}</span>
                        <span className="text-[11px] text-text-muted italic">&ldquo;{v.example}&rdquo;</span>
                        <LocalPronunciation text={v.example || v.term} />
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'summary' && (
                  <div className="p-4 flex-1 flex flex-col gap-3 overflow-y-auto">
                    {realModule?.simpleAnalogy && (
                      <div className="p-3 rounded-xl bg-medusa-primary/10 border border-medusa-primary/35 flex flex-col gap-1">
                        <span className="text-[10px] font-mono uppercase font-bold text-medusa-primary flex items-center gap-1">
                          <span className="material-symbols-outlined text-[14px]">lightbulb</span>
                          <span>Resumo em 15s (na prática)</span>
                        </span>
                        <p className="text-[12px] text-text-primary leading-relaxed">{realModule.simpleAnalogy}</p>
                      </div>
                    )}
                    {summaryPoints.map((point) => (
                      <div
                        key={point.id}
                        className="summary-item-rise p-3 rounded-xl bg-surface-secondary/60 border border-border/60 flex flex-col gap-1 hover:border-medusa-primary/40 transition-colors"
                      >
                        <div className="flex items-center gap-1.5 text-text-primary font-semibold text-[13px]">
                          <span className="material-symbols-outlined text-[16px] text-medusa-primary">
                            {point.icon}
                          </span>
                          <span>{point.title}</span>
                        </div>
                        <p className="text-[12px] text-text-secondary leading-relaxed pl-5">
                          {point.text}
                        </p>
                      </div>
                    ))}
                    {realModule?.examTip && (
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/35 flex flex-col gap-1">
                        <span className="text-[10px] font-mono uppercase font-bold text-amber-400">
                          Dica de Prova
                        </span>
                        <p className="text-[11.5px] text-text-secondary leading-relaxed">{realModule.examTip}</p>
                      </div>
                    )}
                    {tabSwitchCount > 0 && (
                      <div className="text-[10.5px] font-mono text-text-muted px-1">
                        Telemetria de foco: {tabSwitchCount} saída{tabSwitchCount > 1 ? 's' : ''} de aba registrada{tabSwitchCount > 1 ? 's' : ''}.
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'notes' && (
                  <div className="p-4 flex-1 flex flex-col gap-3 overflow-y-auto">
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-surface-secondary/70 border border-border/60">
                      <button
                        type="button"
                        id="btn-notes-scope-lesson"
                        onClick={() => setNoteScopeFilter('lesson')}
                        className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-semibold transition-colors ${
                          noteScopeFilter === 'lesson'
                            ? 'bg-surface text-text-primary shadow-subtle'
                            : 'text-text-muted hover:text-text-primary'
                        }`}
                      >
                        Desta aula ({lessonNotes.length})
                      </button>
                      <button
                        type="button"
                        id="btn-notes-scope-global"
                        onClick={() => setNoteScopeFilter('global')}
                        className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-semibold transition-colors ${
                          noteScopeFilter === 'global'
                            ? 'bg-surface text-text-primary shadow-subtle'
                            : 'text-text-muted hover:text-text-primary'
                        }`}
                      >
                        Notas globais ({globalNotes.length})
                      </button>
                    </div>

                    <form onSubmit={handleCreateNote} className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-text-muted">
                        <div className="flex items-center gap-1.5">
                          <span>Salvar em:</span>
                          <button
                            type="button"
                            onClick={() => setNewNoteScope('lesson')}
                            className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${
                              newNoteScope === 'lesson'
                                ? 'bg-medusa-primary/15 border-medusa-primary/50 text-text-primary'
                                : 'border-border/60 text-text-muted'
                            }`}
                          >
                            Esta aula
                          </button>
                          <button
                            type="button"
                            onClick={() => setNewNoteScope('global')}
                            className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${
                              newNoteScope === 'global'
                                ? 'bg-medusa-accent/20 border-medusa-accent/50 text-text-primary'
                                : 'border-border/60 text-text-muted'
                            }`}
                          >
                            Global
                          </button>
                        </div>
                        {elapsedSeconds > 0 && (
                          <span className="font-semibold text-text-primary bg-surface-secondary px-2 py-0.5 rounded border border-border/60 tabular-nums">
                            {formatTime(elapsedSeconds)}
                          </span>
                        )}
                      </div>
                      <textarea
                        id="note-input-textarea"
                        value={newNoteText}
                        onChange={(e) => setNewNoteText(e.target.value)}
                        placeholder={
                          newNoteScope === 'global'
                            ? 'Escreva uma anotação global (aparece em qualquer estudo)...'
                            : `Escreva sua anotação sobre ${lesson.discipline}...`
                        }
                        rows={2}
                        className="w-full p-2.5 rounded-xl bg-surface-secondary/70 border border-border/70 text-[12px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-medusa-primary/80 transition-colors resize-none"
                      />
                      <button
                        type="submit"
                        id="btn-save-note"
                        disabled={!newNoteText.trim()}
                        className="btn-interactive self-end bg-medusa-primary hover:opacity-95 text-[#1C2420] disabled:opacity-40 disabled:pointer-events-none px-3.5 py-1 rounded-lg text-[11px] font-semibold transition-opacity shadow-subtle flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[14px]">save</span>
                        <span>Salvar Nota</span>
                      </button>
                    </form>

                    <div className="h-px bg-border/60 my-1" />

                    <div className="flex flex-col gap-2 overflow-y-auto">
                      {visibleNotes.length === 0 ? (
                        <p className="text-[12px] text-text-muted italic text-center py-6">
                          {noteScopeFilter === 'lesson'
                            ? 'Nenhuma nota específica desta aula ainda.'
                            : 'Nenhuma nota global registrada.'}
                        </p>
                      ) : (
                        visibleNotes.map((n) => {
                          const isEditing = editingNoteId === n.id;
                          return (
                            <div
                              key={n.id}
                              className="p-2.5 rounded-xl bg-surface-secondary/50 border border-border/50 flex flex-col gap-1.5 text-[12px]"
                            >
                              <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-text-muted">
                                <span className="font-semibold text-text-primary">
                                  {n.timestamp > 0 ? `Foco: ${n.formattedTime}` : 'Anotação'}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <span>{n.createdAt}</span>
                                  {onUpdateNote && !isEditing && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingNoteId(n.id);
                                        setEditingNoteText(n.text);
                                      }}
                                      title="Editar anotação"
                                      className="p-0.5 rounded hover:bg-surface text-text-muted hover:text-text-primary transition-colors"
                                    >
                                      <span className="material-symbols-outlined text-[13px]">edit</span>
                                    </button>
                                  )}
                                  {onDeleteNote && !isEditing && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onDeleteNote(n.id);
                                        playFeedback('close');
                                        setNoteSavedFeedback('Anotação excluída');
                                        setTimeout(() => setNoteSavedFeedback(null), 1800);
                                      }}
                                      title="Excluir anotação"
                                      className="p-0.5 rounded hover:bg-surface text-text-muted hover:text-medusa-alert transition-colors"
                                    >
                                      <span className="material-symbols-outlined text-[13px]">delete</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                              {isEditing ? (
                                <div className="flex flex-col gap-1.5">
                                  <textarea
                                    value={editingNoteText}
                                    onChange={(e) => setEditingNoteText(e.target.value)}
                                    rows={2}
                                    className="w-full p-2 rounded-lg bg-surface border border-medusa-primary/60 text-[12px] text-text-primary focus:outline-none resize-none"
                                  />
                                  <div className="flex items-center justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingNoteId(null);
                                        setEditingNoteText('');
                                      }}
                                      className="px-2 py-0.5 rounded text-[11px] text-text-muted hover:text-text-primary"
                                    >
                                      Cancelar
                                    </button>
                                    <button
                                      type="button"
                                      disabled={!editingNoteText.trim()}
                                      onClick={() => {
                                        if (editingNoteText.trim() && onUpdateNote) {
                                          onUpdateNote(n.id, editingNoteText.trim());
                                          playFeedback('success');
                                          setNoteSavedFeedback('Anotação atualizada');
                                          setTimeout(() => setNoteSavedFeedback(null), 1800);
                                        }
                                        setEditingNoteId(null);
                                        setEditingNoteText('');
                                      }}
                                      className="px-2.5 py-0.5 rounded bg-medusa-primary text-[#1C2420] text-[11px] font-semibold disabled:opacity-40"
                                    >
                                      Salvar
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-text-secondary whitespace-pre-wrap">{n.text}</p>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </aside>
        </div>
      </div>

      {/* Confirmação de Interrupção */}
      {showInterruptConfirm &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            id="interrupt-lesson-confirm-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Confirmar interrupção da aula"
            className="modal-backdrop-enter fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/35 backdrop-blur-[2px]"
            onClick={() => {
              playFeedback('close');
              setShowInterruptConfirm(false);
            }}
          >
            <div
              id="interrupt-lesson-confirm-dialog"
              onClick={(e) => e.stopPropagation()}
              className="modal-pop-enter w-full max-w-sm sm:max-w-md bg-surface rounded-t-2xl sm:rounded-2xl border border-border/80 shadow-island p-5 sm:p-6 flex flex-col gap-4 animate-fadeRise"
            >
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-medusa-accent/20 border border-medusa-accent/40 flex items-center justify-center text-[#8A6D00] dark:text-medusa-accent flex-shrink-0">
                  <AnimatedIcon name="bookmark" size={18} />
                </span>
                <div>
                  <h3 className="text-[14px] font-bold text-text-primary">Interromper Sessão de Estudo?</h3>
                  <span className="text-[11px] font-mono text-text-muted">
                    Tempo de foco: {formatTime(elapsedSeconds)}
                  </span>
                </div>
              </div>

              <p className="text-[12.5px] text-text-secondary leading-relaxed">
                Seu progresso e suas notas ficam salvos para você retomar depois.
              </p>

              <div className="flex items-center gap-2.5 justify-end pt-1">
                <button
                  type="button"
                  id="btn-interrupt-cancel"
                  onClick={() => {
                    playFeedback('close');
                    setShowInterruptConfirm(false);
                  }}
                  className="btn-interactive px-4 py-2 rounded-full text-[12px] font-medium text-text-secondary hover:text-text-primary hover:bg-surface-secondary transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
                >
                  Continuar aula
                </button>
                <button
                  type="button"
                  id="btn-interrupt-confirm"
                  onClick={() => {
                    LearningStorageService.pauseFocusSession();
                    playFeedback('close');
                    onInterruptLesson(elapsedSeconds, lessonViewMode);
                  }}
                  className="btn-interactive group px-4 py-2 rounded-full text-[12px] font-semibold bg-medusa-primary hover:opacity-95 text-[#1C2420] transition-opacity focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none flex items-center gap-1.5 shadow-subtle"
                >
                  <AnimatedIcon name="logout" size={15} />
                  <span>Salvar e sair</span>
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
