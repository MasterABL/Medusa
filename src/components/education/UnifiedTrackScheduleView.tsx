'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { getTodayBrtIso } from '@/lib/dateBrt';
import { useEducationPanel } from '@/context/EducationPanelContext';
import { useAgenda } from '@/context/AgendaContext';
import { openDockedAIChat } from '@/lib/aiPanelBus';
import { getDisciplineColor } from './disciplineColor';
import { playFeedback } from '@/lib/audioFeedback';
import { FacultyMilestonesAndReport } from './FacultyMilestonesAndReport';
import type { StudyTrack } from './types';
import {
  buildUnifiedStudySchedule,
  filterScheduleByTrack,
  loadUnifiedScheduleConfig,
  TRACK_LABEL_MAP,
  type UnifiedScheduleConfigMap,
  type UnifiedStudySession,
} from '@/lib/education/unifiedSchedule';

type Period = 'hoje' | 'semana' | 'mes';

const ACTIVITY_ICON: Record<UnifiedStudySession['activityType'], string> = {
  aula: 'play_circle',
  video: 'smart_display',
  exercicio: 'edit_note',
  simulado: 'quiz',
  revisao: 'refresh',
  redacao: 'draw',
};

const ACTIVITY_LABEL: Record<UnifiedStudySession['activityType'], string> = {
  aula: 'Aula',
  video: 'Vídeo',
  exercicio: 'Exercícios',
  simulado: 'Simulado',
  revisao: 'Revisão',
  redacao: 'Redação',
};

const STATUS_STYLE: Record<UnifiedStudySession['status'], string> = {
  planejado: 'bg-surface-secondary text-text-muted border-border/60',
  concluido: 'bg-[#94DFC8]/20 text-[#1B502C] dark:text-[#94DFC8] border-[#94DFC8]/40',
  atrasado: 'bg-[#F2CFA0]/25 text-[#6B4E00] dark:text-[#F2CFA0] border-[#F2CFA0]/45',
};

const STATUS_LABEL: Record<UnifiedStudySession['status'], string> = {
  planejado: 'Planejado',
  concluido: 'Concluído',
  atrasado: 'Atrasado',
};

interface UnifiedTrackScheduleViewProps {
  /** Trilha fixa (visão individual de Inglês ou Faculdade) ou 'todas' (visão geral integrada). */
  scopeTrack: StudyTrack | 'todas';
  completedModules?: string[];
  onOpenModule?: (moduleId: string) => void;
}

export function UnifiedTrackScheduleView({
  scopeTrack,
  completedModules = [],
  onOpenModule,
}: UnifiedTrackScheduleViewProps) {
  const { studyIntervalMinutes, facultyExtraDisciplines } = useEducationPanel();
  const { items: agendaItems } = useAgenda();
  const todayBrt = useMemo(() => getTodayBrtIso(), []);

  const [config, setConfig] = useState<UnifiedScheduleConfigMap>(() => loadUnifiedScheduleConfig(todayBrt));
  const [period, setPeriod] = useState<Period>('semana');
  const [trackFilter, setTrackFilter] = useState<StudyTrack | 'todas'>(scopeTrack);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    setTrackFilter(scopeTrack);
  }, [scopeTrack]);

  useEffect(() => {
    const sync = () => setConfig(loadUnifiedScheduleConfig(todayBrt));
    window.addEventListener('medusa:unified-schedule-updated', sync);
    return () => window.removeEventListener('medusa:unified-schedule-updated', sync);
  }, [todayBrt]);

  const allSessions = useMemo(
    () =>
      buildUnifiedStudySchedule({
        config,
        completedModules,
        facultyExtraDisciplines,
        todayBrtIso: todayBrt,
      }),
    [config, completedModules, facultyExtraDisciplines, todayBrt],
  );

  const trackScoped = useMemo(
    () => filterScheduleByTrack(allSessions, scopeTrack === 'todas' ? trackFilter : scopeTrack),
    [allSessions, scopeTrack, trackFilter],
  );

  const filtered = useMemo(() => {
    if (period === 'hoje') return trackScoped.filter((s) => s.isToday);
    if (period === 'semana') return trackScoped.filter((s) => s.weekOffset === 0);
    return trackScoped;
  }, [trackScoped, period]);

  const agendaBusyDates = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of agendaItems) {
      if (item.source?.sourceType === 'education_session') continue;
      if (item.status === 'cancelled') continue;
      map.set(item.date, (map.get(item.date) || 0) + 1);
    }
    return map;
  }, [agendaItems]);

  const visibleBusyCommitments = useMemo(() => {
    const uniqueDates = new Set(filtered.map((f) => f.dateIso));
    let count = 0;
    uniqueDates.forEach((d) => {
      count += agendaBusyDates.get(d) || 0;
    });
    return count;
  }, [filtered, agendaBusyDates]);

  const groups = useMemo(() => {
    const map = new Map<string, { dateIso: string; dateLabel: string; weekday: string; isToday: boolean; items: UnifiedStudySession[] }>();
    for (const item of filtered) {
      if (!map.has(item.dateIso)) {
        map.set(item.dateIso, {
          dateIso: item.dateIso,
          dateLabel: item.dateLabel,
          weekday: item.weekday,
          isToday: item.isToday,
          items: [],
        });
      }
      map.get(item.dateIso)!.items.push(item);
    }
    return Array.from(map.values());
  }, [filtered]);

  const selectedSession = useMemo(
    () => trackScoped.find((s) => s.id === selectedId) ?? filtered[0] ?? null,
    [trackScoped, filtered, selectedId],
  );

  const completedCount = filtered.filter((s) => s.status === 'concluido').length;
  const lateCount = filtered.filter((s) => s.status === 'atrasado').length;

  const totalBlockMinutes = filtered.reduce((sum, s) => sum + s.durationMinutes, 0);
  const totalIntervalMinutes = filtered.length > 1 ? (filtered.length - 1) * studyIntervalMinutes : 0;
  const totalEstimatedMinutes = totalBlockMinutes + totalIntervalMinutes;
  const totalEstimatedLabel =
    totalEstimatedMinutes >= 60
      ? `${Math.floor(totalEstimatedMinutes / 60)}h${String(totalEstimatedMinutes % 60).padStart(2, '0')}`
      : `${totalEstimatedMinutes}min`;

  const handlePlanWithMedusa = () => {
    playFeedback('action');
    openDockedAIChat({
      prompt: `Analise meu cronograma de estudos (${period}) considerando meus ${visibleBusyCommitments} compromissos reais na Agenda, meus ${completedCount} blocos concluídos e ${lateCount} atrasados. Sugira um ajuste realista para o próximo mês sem sobrecarregar meus dias de trabalho e deslocamento.`,
    });
  };

  return (
    <div id={`unified-schedule-${scopeTrack}`} className="flex flex-col gap-4">
      {/* Período (Hoje / Semana / Mês) + resumo + condução proativa da Medusa IA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-surface-secondary/70 border border-border/60 rounded-xl w-fit">
          {([
            { id: 'hoje', label: 'Hoje' },
            { id: 'semana', label: 'Semana' },
            { id: 'mes', label: 'Mês' },
          ] as const).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              aria-pressed={period === p.id}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all ${
                period === p.id
                  ? 'bg-surface text-text-primary shadow-subtle font-semibold'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5 text-[11.5px] font-mono text-text-secondary flex-wrap">
          <span className="font-semibold text-text-primary">{filtered.length} blocos</span>
          <span aria-hidden="true" className="text-text-muted/60">·</span>
          <span>{totalEstimatedLabel}</span>
          {visibleBusyCommitments > 0 && (
            <>
              <span aria-hidden="true" className="text-text-muted/60">·</span>
              <span className="text-[#1E4B73] dark:text-[#9ACBF5]">
                {visibleBusyCommitments} compromisso(s) na Agenda
              </span>
            </>
          )}
          <button
            type="button"
            onClick={handlePlanWithMedusa}
            className="px-3 py-1 rounded-full bg-surface border border-border/70 hover:border-[#94DFC8] text-[11.5px] font-sans font-semibold text-text-primary transition-colors"
          >
            Ajustar plano com a Medusa IA
          </button>
        </div>
      </div>

      {/* Filtro de trilha (apenas na visão geral integrada) */}
      {scopeTrack === 'todas' && (
        <div className="flex flex-wrap gap-1.5">
          {(['todas', 'faculdade', 'vestibular', 'ingles'] as const).map((tr) => (
            <button
              key={tr}
              type="button"
              onClick={() => setTrackFilter(tr)}
              data-active-chip="ink"
              aria-pressed={trackFilter === tr}
              className={`px-3 py-1 rounded-full text-[11.5px] font-medium border transition-colors ${
                trackFilter === tr
                  ? 'bg-[#25282c] text-white dark:bg-[#c6ebdf] dark:text-[#183b30] border-transparent font-semibold'
                  : 'bg-surface border-border/60 text-text-secondary hover:text-text-primary'
              }`}
            >
              {tr === 'todas' ? 'Todas as trilhas' : TRACK_LABEL_MAP[tr]}
            </button>
          ))}
        </div>
      )}

      {/* Grid semanal (colunas) ou lista agrupada por dia (Hoje / Mês) */}
      <div
        className={
          period === 'semana'
            ? 'grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,176px),1fr))] gap-3 pb-2'
            : 'flex flex-col gap-3'
        }
      >
        {groups.length === 0 && (
          <p role="status" className="orbita-edu-state col-span-full text-sm">
            Nenhum bloco neste período.
          </p>
        )}
        {groups.map((group) => (
          <div key={group.dateIso} className={`flex flex-col gap-2 min-w-0 `}>
            <div className="flex items-baseline gap-1.5 px-0.5">
              <span
                className={`text-[11px] font-mono font-semibold uppercase ${
                  group.isToday ? 'text-[#18534B] dark:text-[#94DFC8]' : 'text-text-muted'
                }`}
              >
                {group.weekday}
              </span>
              <span className="text-[10px] font-mono text-text-muted">{group.dateLabel}</span>
            </div>
            <div className="flex flex-col gap-2">
              {group.items.map((session) => {
                const isSelected = selectedSession?.id === session.id;
                const subjectColor = getDisciplineColor(session.area);
                return (
                  <button
                    key={session.id}
                    type="button"
                    onClick={() => setSelectedId(session.id)}
                    className={`w-full text-left p-3 rounded-lg border ${subjectColor.leftBorder} transition-all flex flex-col gap-1.5 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none ${
                      isSelected
                        ? 'bg-surface border-[#94DFC8]/70 shadow-subtle'
                        : 'bg-surface/80 border-border/60 hover:bg-surface'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-mono uppercase tracking-wide text-text-muted truncate">
                        {scopeTrack === 'todas' ? `${session.trackLabel} · ${session.unitLabel}` : session.unitLabel}
                      </span>
                      <span
                        className={`flex-shrink-0 text-[9px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded border ${STATUS_STYLE[session.status]}`}
                      >
                        {STATUS_LABEL[session.status]}
                      </span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <span className="material-symbols-outlined text-[15px] text-medusa-primary mt-0.5 flex-shrink-0">
                        {ACTIVITY_ICON[session.activityType]}
                      </span>
                      <span className="text-[12.5px] font-semibold text-text-primary leading-snug line-clamp-2">
                        {session.topic}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] font-mono text-text-muted flex-wrap">
                      <span>{ACTIVITY_LABEL[session.activityType]}</span>
                      <span>·</span>
                      <span>{session.durationMinutes} min</span>
                      <span>·</span>
                      <span>{session.approvalStatus === 'ativo' ? 'Ativo' : 'Rascunho'}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Painel inline do bloco selecionado com abertura direta da aula na trilha certa */}
      {selectedSession && (
        <div className="p-4 rounded-xl border border-border bg-surface shadow-subtle flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="space-y-0.5 min-w-0">
              <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
                {selectedSession.trackLabel} · {selectedSession.area} · {selectedSession.dateLabel} ({selectedSession.weekday})
              </span>
              <h4 className="text-[15px] font-semibold text-text-primary">{selectedSession.topic}</h4>
              {selectedSession.subtopic && (
                <p className="text-[12px] text-text-secondary">{selectedSession.subtopic}</p>
              )}
            </div>
            <span
              className={`flex-shrink-0 text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded border ${STATUS_STYLE[selectedSession.status]}`}
            >
              {STATUS_LABEL[selectedSession.status]}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-border/50 flex-wrap">
            <span className="text-[12px] text-text-secondary">
              {selectedSession.nextAction}
            </span>
            {onOpenModule && (
              <button
                type="button"
                onClick={() => onOpenModule(selectedSession.moduleId)}
                className="px-4 py-1.5 rounded-full bg-[#25282c] text-white dark:bg-[#c6ebdf] dark:text-[#183b30] text-[12px] font-semibold flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">play_circle</span>
                Abrir aula
              </button>
            )}
          </div>
        </div>
      )}

      {(scopeTrack === 'todas' || scopeTrack === 'faculdade') && (
        <FacultyMilestonesAndReport
          allSessions={allSessions}
          showWeeklyReport={scopeTrack === 'todas'}
        />
      )}
    </div>
  );
}
