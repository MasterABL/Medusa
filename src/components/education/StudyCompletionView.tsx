'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { SessionResult, TrackDefinition } from './types';
import { playFeedback } from '@/lib/audioFeedback';
import { useAgenda } from '@/context/AgendaContext';
import { useMedusaChat } from '@/context/MedusaChatContext';
import { computeSafeStudyDate, getStudyPaceConfig, loadStudyPaceMode } from './studyDeadlines';

interface StudyCompletionViewProps {
  result: SessionResult;
  trackDef: TrackDefinition;
  onReturnToEducation: () => void;
}

export function StudyCompletionView({
  result,
  trackDef,
  onReturnToEducation,
}: StudyCompletionViewProps) {
  const { lesson } = trackDef;
  const { addExternalItem } = useAgenda();
  const { openChat } = useMedusaChat();
  const [realMinutes, setRealMinutes] = useState<number | null>(null);
  const [topicBookmarks, setTopicBookmarks] = useState<string[]>([]);
  const [scheduledInAgenda, setScheduledInAgenda] = useState(false);

  const paceMode = useMemo(() => loadStudyPaceMode(), []);
  const paceConfig = useMemo(() => getStudyPaceConfig(paceMode), [paceMode]);

  // Calcula intervalo real de revisão espaçada com base no aproveitamento e ritmo (pula 25/12 e 01/01 em Férias!)
  const reviewDaysAhead = result.scorePercentage < 70 ? 1 : result.scorePercentage < 90 ? 2 : 4;

  const reviewTarget = useMemo(() => {
    const iso = computeSafeStudyDate(reviewDaysAhead, paceConfig.skipHolidays);
    const [, mm, dd] = iso.split('-');
    const tomorrowIso = computeSafeStudyDate(1, false);
    const timeStart = paceConfig.defaultStartTime;
    const label = iso === tomorrowIso ? `Amanhã · ${timeStart}` : `${dd}/${mm} · ${timeStart}`;
    return { iso, label };
  }, [paceConfig.defaultStartTime, paceConfig.skipHolidays, reviewDaysAhead]);

  const scheduleReviewInAgenda = React.useCallback(
    (computedMin: number, marks: string[]) => {
      const duration = paceConfig.agendaDurationMinutes > 0 ? paceConfig.agendaDurationMinutes : 25;
      addExternalItem({
        id: `rev-${trackDef.id}-${lesson.topic.slice(0, 24).toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${reviewTarget.iso}`,
        title: `Revisão: ${lesson.discipline} · ${lesson.topic}`,
        kind: 'time_block',
        domain: 'education',
        categoryId: 'cat-education',
        colorId: 'violet',
        date: reviewTarget.iso,
        startTime: paceConfig.defaultStartTime,
        endTime: paceConfig.defaultEndTime,
        durationMinutes: duration,
        source: { sourceType: 'review', sourceId: trackDef.id, sourceLabel: `Revisão Espaçada (${paceConfig.label})` },
        status: 'scheduled',
        description: `Aproveitamento anterior: ${result.scorePercentage}% (${computedMin} min reais). Ritmo: ${paceConfig.label}. Reforçar: ${result.pointToReinforce}.${
          marks.length > 0 ? ` Pontos marcados na aula: ${marks.join(' | ')}` : ''
        }`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      setScheduledInAgenda(true);
    },
    [
      addExternalItem,
      lesson.discipline,
      lesson.topic,
      paceConfig.agendaDurationMinutes,
      paceConfig.defaultEndTime,
      paceConfig.defaultStartTime,
      paceConfig.label,
      result.pointToReinforce,
      result.scorePercentage,
      reviewTarget.iso,
      trackDef.id,
    ],
  );

  useEffect(() => {
    playFeedback('completion');

    // 1. Lê tempo real gasto na sessão
    let computedMin = 1;
    try {
      const startMs = Number(localStorage.getItem('medusa_active_lesson_start_ms') || 0);
      if (startMs > 0) {
        const diffMin = Math.max(1, Math.round((Date.now() - startMs) / 60000));
        computedMin = Math.min(240, diffMin);
        setRealMinutes(computedMin);
      }
    } catch {}

    // 2. Lê pontos marcados ("Marcar ponto") durante a aula
    let marks: string[] = [];
    try {
      const raw = localStorage.getItem('medusa_study_bookmarks_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as Array<{ topic?: string; label?: string }>;
        marks = parsed
          .filter((b) => b.topic === lesson.topic && b.label)
          .slice(0, 5)
          .map((b) => b.label as string);
        setTopicBookmarks(marks);
      }
    } catch {}

    // 3. Salva aula concluída no histórico real para voltar depois + uso pelas IAs
    try {
      const histRaw = localStorage.getItem('medusa_completed_lessons_v1');
      const hist = histRaw ? JSON.parse(histRaw) : [];
      const record = {
        id: `lesson-${trackDef.id}-${Date.now()}`,
        track: trackDef.name,
        discipline: lesson.discipline,
        topic: lesson.topic,
        realMinutes: computedMin,
        scorePercentage: result.scorePercentage,
        pointToReinforce: result.pointToReinforce,
        bookmarks: marks,
        nextReviewDate: reviewTarget.iso,
        completedAt: new Date().toISOString(),
      };
      localStorage.setItem('medusa_completed_lessons_v1', JSON.stringify([record, ...(Array.isArray(hist) ? hist : [])].slice(0, 40)));
    } catch {}

    // 4. Agenda a revisão automaticamente na Agenda do Medusa (idempotente) quando não está em Pausa
    if (paceMode !== 'pausa') {
      scheduleReviewInAgenda(computedMin, marks);
    }
  }, [lesson.discipline, lesson.topic, paceMode, result.pointToReinforce, result.scorePercentage, reviewTarget.iso, scheduleReviewInAgenda, trackDef.id, trackDef.name]);

  return (
    <div
      id="study-completion-container"
      className="study-stage-enter w-full max-w-3xl mx-auto my-8 flex flex-col gap-6 py-6 pb-16"
    >
      <div className="bg-surface rounded-2xl p-6 sm:p-8 border border-border/70 shadow-calm flex flex-col items-center text-center gap-6">
        <div className="flex items-center justify-center w-14 h-14 rounded-full bg-medusa-support/20 border border-medusa-support/50 island-success-settle">
          <span className="material-symbols-outlined text-[#1B502C] dark:text-medusa-support text-[28px]">
            verified
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-center gap-2">
            <span className="text-[10px] font-mono font-semibold uppercase tracking-widest text-[#1B502C] dark:text-medusa-support bg-medusa-support/15 px-3 py-1 rounded-full border border-medusa-support/30">
              Sessão Concluída · {trackDef.name}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
            {lesson.discipline} · {lesson.topic}
          </h1>
          <p className="text-[13px] text-text-secondary max-w-md mx-auto">
            Aula salva no seu histórico e revisão espaçada registrada automaticamente na Agenda.
          </p>
        </div>

        {/* Métricas Reais da Sessão */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 w-full pt-2">
          <div className="p-4 rounded-xl bg-surface-secondary/70 border border-border/60 flex flex-col items-center text-center gap-1">
            <span className="text-[10px] font-mono uppercase text-text-muted">
              Tempo Real Cronometrado
            </span>
            <span className="text-xl font-bold text-text-primary font-mono tabular-nums">
              {realMinutes !== null ? `${realMinutes} min` : result.durationFormatted}
            </span>
            <span className="text-[11px] text-text-muted">Salvo no seu histórico</span>
          </div>

          <div className="p-4 rounded-xl bg-surface-secondary/70 border border-border/60 flex flex-col items-center text-center gap-1">
            <span className="text-[10px] font-mono uppercase text-text-muted">
              Aproveitamento Real
            </span>
            <span className="text-xl font-bold text-text-primary font-mono tabular-nums">
              {result.correctAnswers}/{result.totalQuestions} ({result.scorePercentage}%)
            </span>
            <span className="text-[11px] text-text-muted">Define o ritmo da revisão</span>
          </div>

          <div className="p-4 rounded-xl bg-surface-secondary/70 border border-medusa-support/45 flex flex-col items-center text-center gap-1">
            <span className="text-[10px] font-mono uppercase text-text-muted">
              Próxima Revisão ({paceConfig.label})
            </span>
            <span className="text-xl font-bold text-text-primary font-mono tabular-nums">
              {reviewTarget.label}
            </span>
            {scheduledInAgenda ? (
              <span className="text-[11px] text-[#1B502C] dark:text-medusa-support font-semibold">
                Na Agenda ({paceConfig.agendaDurationMinutes || 25} min) ✓
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  scheduleReviewInAgenda(realMinutes ?? 15, topicBookmarks);
                  playFeedback('success');
                }}
                className="text-[11px] font-semibold text-medusa-primary hover:underline"
              >
                + Agendar na Agenda
              </button>
            )}
          </div>
        </div>

        {/* Ponto a Reforçar + Pontos Marcados na Aula */}
        <div className="w-full text-left p-4 rounded-xl bg-surface-secondary/50 border border-border/60 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-text-primary font-semibold text-[13px]">
              <span className="material-symbols-outlined text-[16px] text-medusa-primary">
                psychology_alt
              </span>
              <span>Base da sua próxima revisão</span>
            </div>
            <button
              type="button"
              onClick={() =>
                openChat({
                  prompt: `Crie uma revisão prática de ${lesson.discipline} (${lesson.topic}) com linguagem simples, 3 flashcards diretos e 2 questões de prova, focando no que preciso reforçar (${result.pointToReinforce}).`,
                  autoSend: true,
                  extraContext:
                    topicBookmarks.length > 0
                      ? `Pontos marcados pelo aluno durante a aula (use silenciosamente como contexto): ${topicBookmarks.join(' | ')}`
                      : undefined,
                })
              }
              className="px-3 py-1 rounded-xl bg-medusa-primary/20 border border-medusa-primary/45 text-[11.5px] font-semibold text-text-primary hover:bg-medusa-primary/30"
            >
              Preparar revisão com IA
            </button>
          </div>
          <p className="text-[12px] text-text-secondary leading-relaxed">
            {result.pointToReinforce}
          </p>
        </div>

        {/* Próximo Passo na Trilha */}
        <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-surface border border-border/60 text-left">
          <div className="space-y-0.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
              Próximo Tópico · {trackDef.name}
            </span>
            <h4 className="text-[14px] font-semibold text-text-primary">
              {lesson.nextTopic}
            </h4>
            <p className="text-[11px] text-text-muted leading-relaxed">
              {lesson.nextTopicDescription}
            </p>
          </div>

          <button
            type="button"
            id="btn-return-education"
            onClick={onReturnToEducation}
            className="btn-interactive bg-medusa-primary hover:opacity-95 text-[#1C2420] px-6 py-2.5 rounded-full text-[13px] font-semibold transition-all shadow-subtle flex items-center justify-center gap-2 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none flex-shrink-0"
          >
            <span>Retornar para Educação</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </button>
        </div>
      </div>
    </div>
  );
}
