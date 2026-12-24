'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { TrackDefinition, LiveSummaryPoint, StudyNote, LessonViewMode } from './types';
import { LessonWrittenContent } from './LessonWrittenContent';
import { useEducationPanel } from '@/context/EducationPanelContext';
import { useEscapeKey } from '@/lib/useEscapeKey';
import { getTrackAccent } from './trackAccent';
import { playFeedback } from '@/lib/audioFeedback';
import { AnimatedIcon } from '@/components/ui/AnimatedIcon';
import { LearningStorageService } from '@/foundation/persistence/learningStorage';
import { openDockedAIChat } from '@/lib/aiPanelBus';
import { getRealModuleLesson } from './admRealLessons';

interface RealYouTubeLesson {
  videoId: string;
  title: string;
  channelTitle: string;
  publishedAt: string;
  url: string;
}

interface StudyModeViewProps {
  trackDef: TrackDefinition;
  activeModuleId?: string | null;
  onCompleteLesson: () => void;
  onOpenTutor: (timestamp: number) => void;
  notes: StudyNote[];
  onSaveNote: (note: StudyNote) => void;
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
  onInterruptLesson,
  initialTimeSeconds = 0,
  initialViewMode = 'aula-resumo',
}: StudyModeViewProps) {
  const { lesson, summaryPoints: initialSummaryPoints } = trackDef;
  const realModule = getRealModuleLesson(activeModuleId);
  const isIngles = trackDef.id === 'ingles';
  const accent = getTrackAccent(trackDef.id);
  const { openCronogramaOverlay } = useEducationPanel();

  // Cronômetro real de foco — começa PAUSADO em 00:00 (nunca dispara sozinho antes do usuário iniciar!)
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(initialTimeSeconds);
  const [showInterruptConfirm, setShowInterruptConfirm] = useState(false);
  const [ytVideos, setYtVideos] = useState<RealYouTubeLesson[]>([]);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [ytLoading, setYtLoading] = useState(true);
  useEscapeKey(showInterruptConfirm, () => setShowInterruptConfirm(false));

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
  const [noteSavedFeedback, setNoteSavedFeedback] = useState<string | null>(null);
  const summaryPoints: LiveSummaryPoint[] = initialSummaryPoints;

  // Só conta o tempo quando o usuário inicia o cronômetro de foco
  useEffect(() => {
    if (!isTimerRunning) return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimerRunning]);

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
    };

    onSaveNote(note);
    setNewNoteText('');
    setNoteSavedFeedback('Nota salva na sessão');
    setTimeout(() => setNoteSavedFeedback(null), 2200);
  };

  return (
    <div
      id="study-mode-container"
      className={`study-stage-enter w-full flex flex-col gap-4 pb-8 transition-all duration-300 ${
        isAulaFocusMode ? 'max-w-none px-0 sm:px-2' : 'max-w-7xl mx-auto'
      }`}
    >
      {/* Topo Sticky da Sessão */}
      <div className="sticky-study-header -mx-4 sm:-mx-6 px-4 sm:px-6 py-2.5 mb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-subtle rounded-b-xl">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${accent.solidBg} living-pulse`} />
            <span className={`text-[10px] font-mono font-semibold uppercase tracking-wider ${accent.text}`}>
              {trackDef.name} · Em estudo
            </span>
          </div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-text-primary truncate">
            {lesson.discipline} · {lesson.topic}
          </h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            id="btn-interrupt-lesson"
            onClick={() => {
              playFeedback('open');
              setShowInterruptConfirm(true);
            }}
            title="Salvar progresso e sair da aula"
            className="btn-interactive group bg-surface hover:bg-surface-secondary border border-border/70 text-text-secondary hover:text-medusa-alert px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors shadow-subtle flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
          >
            <AnimatedIcon name="logout" size={15} />
            <span>Interromper aula</span>
          </button>

          {trackDef.id === 'vestibular' && (
            <button
              type="button"
              id="btn-open-cronograma-from-study-mode"
              onClick={openCronogramaOverlay}
              className="btn-interactive group bg-surface hover:bg-surface-secondary border border-border/70 text-text-secondary hover:text-text-primary px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors shadow-subtle flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
            >
              <AnimatedIcon name="calendar" size={15} className="text-[#8A6D00] dark:text-medusa-accent" />
              <span>Cronograma</span>
            </button>
          )}

          <button
            type="button"
            id="btn-trigger-tutor"
            onClick={() => onOpenTutor(elapsedSeconds)}
            className="btn-interactive group bg-surface hover:bg-surface-secondary border border-border/70 text-text-secondary hover:text-text-primary px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors shadow-subtle flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
          >
            <span className="material-symbols-outlined text-[15px] text-medusa-primary">auto_awesome</span>
            <span>Medusa IA</span>
          </button>

          <button
            type="button"
            id="btn-complete-lesson-trigger"
            onClick={() => {
              LearningStorageService.completeFocusSession();
              onCompleteLesson();
            }}
            className="btn-interactive group bg-medusa-primary hover:opacity-95 text-[#1C2420] px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-opacity shadow-subtle flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
          >
            <span>Concluir Aula</span>
            <AnimatedIcon name="arrow_forward" size={15} />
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
                { id: 'aula', label: 'Aula', icon: 'fullscreen', title: 'Vídeo em foco total' },
                { id: 'aula-resumo', label: 'Aula + Resumo', icon: 'view_sidebar', title: 'Vídeo com resumo ao lado' },
                { id: 'resumo', label: 'Resumo', icon: 'subject', title: 'Resumo escrito e laboratório interativo' },
              ] as const
            ).map((m) => (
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
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors duration-150 flex items-center justify-center gap-1.5 border focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none ${
                  lessonViewMode === m.id
                    ? `bg-surface text-text-primary shadow-subtle font-semibold ${accent.softBorder}`
                    : 'border-transparent text-text-muted hover:text-text-primary'
                }`}
                aria-pressed={lessonViewMode === m.id}
              >
                <span className="material-symbols-outlined text-[15px]">{m.icon}</span>
                <span className="hidden sm:inline">{m.label}</span>
              </button>
            ))}
          </div>

          {/* Cronômetro e Marcar ponto só fazem sentido quando há vídeo visível (ocultos no modo escrito Resumo!) */}
          {!isResumoFocusMode && (
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  playFeedback('toggle');
                  setIsTimerRunning((v) => !v);
                }}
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
                  <iframe
                    src={`https://www.youtube.com/embed/${selectedVideoId}?rel=0&modestbranding=1`}
                    title={`${lesson.discipline} · ${lesson.topic}`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full flex-1 min-h-[320px] border-0"
                  />
                  {/* Barra única limpa abaixo do YouTube — troca de aula + Quiz IA */}
                  <div className="bg-[#0E1311] border-t border-white/10 px-3 py-2 flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                      {ytVideos.map((v, idx) => (
                        <button
                          key={v.videoId}
                          type="button"
                          onClick={() => setSelectedVideoId(v.videoId)}
                          title={`${v.title} — ${v.channelTitle}`}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors truncate max-w-[175px] ${
                            selectedVideoId === v.videoId
                              ? 'bg-medusa-primary text-[#1C2420] font-semibold'
                              : 'bg-white/10 text-white/80 hover:bg-white/20'
                          }`}
                        >
                          Aula {idx + 1}: {v.channelTitle}
                        </button>
                      ))}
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
                    <span>Notas ({notes.length})</span>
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
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'summary' && (
                  <div className="p-4 flex-1 flex flex-col gap-3 overflow-y-auto">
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
                  </div>
                )}

                {activeTab === 'notes' && (
                  <div className="p-4 flex-1 flex flex-col gap-3 overflow-y-auto">
                    <form onSubmit={handleCreateNote} className="flex flex-col gap-2">
                      <div className="flex items-center justify-between text-[11px] font-mono text-text-muted">
                        <span>Nova anotação</span>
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
                        placeholder="Escreva sua anotação ou dúvida sobre esta aula..."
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
                      {notes.length === 0 ? (
                        <p className="text-[12px] text-text-muted italic text-center py-6">
                          Nenhuma nota registrada nesta sessão ainda.
                        </p>
                      ) : (
                        notes.map((n) => (
                          <div
                            key={n.id}
                            className="p-2.5 rounded-xl bg-surface-secondary/50 border border-border/50 flex flex-col gap-1 text-[12px]"
                          >
                            <div className="flex items-center justify-between font-mono text-[10px] text-text-muted">
                              <span className="font-semibold text-text-primary">
                                {n.timestamp > 0 ? `Foco: ${n.formattedTime}` : 'Anotação'}
                              </span>
                              <span>{n.createdAt}</span>
                            </div>
                            <p className="text-text-secondary">{n.text}</p>
                          </div>
                        ))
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
