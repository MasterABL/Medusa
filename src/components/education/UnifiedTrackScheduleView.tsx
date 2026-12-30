'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { getTodayBrtIso } from '@/lib/dateBrt';
import { useEducationPanel } from '@/context/EducationPanelContext';
import { getDisciplineColor } from './disciplineColor';
import { playFeedback } from '@/lib/audioFeedback';
import { FacultyMilestonesAndReport } from './FacultyMilestonesAndReport';
import type { StudyTrack } from './types';
import {
  buildUnifiedStudySchedule,
  clampStartDateForTrack,
  ENGLISH_MIN_START_DATE,
  filterScheduleByTrack,
  loadUnifiedScheduleConfig,
  saveUnifiedScheduleConfig,
  TRACK_LABEL_MAP,
  type UnifiedScheduleConfigMap,
  type UnifiedStudySession,
} from '@/lib/education/unifiedSchedule';

const INTERVAL_OPTIONS = [5, 10, 15, 20];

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
  const { studyIntervalMinutes, setStudyIntervalMinutes, facultyExtraDisciplines } = useEducationPanel();
  const todayBrt = useMemo(() => getTodayBrtIso(), []);

  const [config, setConfig] = useState<UnifiedScheduleConfigMap>(() => loadUnifiedScheduleConfig(todayBrt));
  const [period, setPeriod] = useState<Period>('semana');
  const [trackFilter, setTrackFilter] = useState<StudyTrack | 'todas'>(scopeTrack);
  const [areaFilter, setAreaFilter] = useState<string>('Todas');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    setTrackFilter(scopeTrack);
    setAreaFilter('Todas');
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

  const areas = useMemo(() => {
    const unique = Array.from(new Set(trackScoped.map((s) => s.area)));
    return ['Todas', ...unique];
  }, [trackScoped]);

  const periodFiltered = useMemo(() => {
    if (period === 'hoje') return trackScoped.filter((s) => s.isToday);
    if (period === 'semana') return trackScoped.filter((s) => s.weekOffset === 0);
    return trackScoped;
  }, [trackScoped, period]);

  const filtered = useMemo(
    () => (areaFilter === 'Todas' ? periodFiltered : periodFiltered.filter((s) => s.area === areaFilter)),
    [periodFiltered, areaFilter],
  );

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

  const updateTrackConfig = (track: StudyTrack, patch: Partial<UnifiedScheduleConfigMap[StudyTrack]>) => {
    const next: UnifiedScheduleConfigMap = {
      ...config,
      [track]: {
        ...config[track],
        ...patch,
        startDateIso: clampStartDateForTrack(track, patch.startDateIso ?? config[track].startDateIso, todayBrt),
      },
    };
    setConfig(saveUnifiedScheduleConfig(next, todayBrt));
    playFeedback('press');
  };

  const [showPlanConfig, setShowPlanConfig] = useState(false);

  const activeTracksForControls: StudyTrack[] =
    scopeTrack === 'todas' ? ['faculdade', 'vestibular', 'ingles'] : [scopeTrack];

  return (
    <div id={`unified-schedule-${scopeTrack}`} className="flex flex-col gap-4">
      {/* Configuração de início e aprovação recolhida por padrão (foco total nas trilhas) */}
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setShowPlanConfig((v) => !v)}
          aria-expanded={showPlanConfig}
          className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-secondary/70 border border-border/60 text-[11.5px] font-medium text-text-secondary hover:text-text-primary transition-colors"
        >
          <span className="material-symbols-outlined text-[15px]">tune</span>
          <span>Configurar datas e aprovação dos planos</span>
          <span className={`material-symbols-outlined text-[15px] transition-transform ${showPlanConfig ? 'rotate-180' : ''}`}>
            expand_more
          </span>
        </button>

        {showPlanConfig && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {activeTracksForControls.map((tr) => {
              const cfg = config[tr];
              const isApproved = cfg.approvalStatus === 'ativo';
              return (
                <div
                  key={tr}
                  className="p-3 rounded-xl bg-surface border border-border/70 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-text-primary">{TRACK_LABEL_MAP[tr]}</span>
                    <span
                      className={`text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded-full border ${
                        isApproved
                          ? 'bg-[#94DFC8]/20 text-[#1B502C] dark:text-[#94DFC8] border-[#94DFC8]/45'
                          : 'bg-[#F2CFA0]/20 text-[#6B4E00] dark:text-[#F2CFA0] border-[#F2CFA0]/45'
                      }`}
                    >
                      {isApproved ? 'Ativo' : 'Rascunho'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <label className="flex items-center gap-1.5 text-[11px] text-text-secondary">
                      <span>Início:</span>
                      <input
                        type="date"
                        aria-label={`Data inicial de ${TRACK_LABEL_MAP[tr]}`}
                        min={tr === 'ingles' ? ENGLISH_MIN_START_DATE : undefined}
                        value={cfg.startDateIso}
                        onChange={(e) => updateTrackConfig(tr, { startDateIso: e.target.value })}
                        className="bg-surface-secondary/70 border border-border/70 rounded-lg px-2 py-1 text-[11px] font-mono text-text-primary"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => updateTrackConfig(tr, { approvalStatus: isApproved ? 'rascunho' : 'ativo' })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                        isApproved
                          ? 'bg-surface-secondary border-border/70 text-text-secondary hover:text-text-primary'
                          : 'bg-[#25282c] text-white dark:bg-[#c6ebdf] dark:text-[#183b30] border-transparent'
                      }`}
                    >
                      {isApproved ? 'Pausar plano' : 'Aprovar plano'}
                    </button>
                  </div>
                  {tr === 'ingles' && (
                    <span className="text-[10.5px] text-text-muted">
                      Início mínimo: 21/01/2027 (domingos livres)
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Período (Hoje / Semana / Mês) + resumo */}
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

        <div className="flex items-center gap-2 text-[11.5px] font-mono text-text-secondary flex-wrap">
          <span className="font-semibold text-text-primary">{filtered.length} blocos</span>
          <span aria-hidden="true" className="text-text-muted/60">·</span>
          <span>{completedCount} concluídos</span>
          {lateCount > 0 && (
            <>
              <span aria-hidden="true" className="text-text-muted/60">·</span>
              <span className="text-[#8a5a00] dark:text-[#F2CFA0]">{lateCount} atrasados</span>
            </>
          )}
          <span aria-hidden="true" className="text-text-muted/60">·</span>
          <span>Domingos livres</span>
        </div>
      </div>

      {/* Filtro de trilha (apenas na visão geral integrada) */}
      {scopeTrack === 'todas' && (
        <div className="flex flex-wrap gap-1.5">
          {(['todas', 'faculdade', 'vestibular', 'ingles'] as const).map((tr) => (
            <button
              key={tr}
              type="button"
              onClick={() => {
                setTrackFilter(tr);
                setAreaFilter('Todas');
              }}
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

      {/* Filtros por área (disciplina/unidade ou nível/competência) */}
      <div className="flex flex-wrap gap-1.5">
        {areas.map((area) => {
          const subjectColor = getDisciplineColor(area);
          return (
            <button
              key={area}
              type="button"
              onClick={() => setAreaFilter(area)}
              data-active-chip="mint"
              aria-pressed={areaFilter === area}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all ${
                areaFilter === area
                  ? 'bg-[#94DFC8]/25 border-[#94DFC8]/70 text-[#16483e] dark:text-[#b7efe0] font-semibold'
                  : 'bg-surface-secondary/40 border-border/50 text-text-secondary hover:text-text-primary'
              }`}
            >
              {area !== 'Todas' && <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${subjectColor.dot}`} />}
              {area}
            </button>
          );
        })}
      </div>

      {/* Intervalo entre blocos + Total estimado */}
      {filtered.length > 0 && (
        <div className="flex items-center justify-between gap-3 text-[11px] p-2.5 rounded-xl bg-surface-secondary/40 border border-border/50 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[14px] text-text-muted">timer</span>
            <label htmlFor={`interval-${scopeTrack}`} className="text-text-secondary font-medium">
              Intervalo entre blocos
            </label>
            <select
              id={`interval-${scopeTrack}`}
              value={studyIntervalMinutes}
              onChange={(e) => setStudyIntervalMinutes(Number(e.target.value))}
              className="bg-surface border border-border/60 rounded-lg px-1.5 py-0.5 text-[11px] font-mono text-text-primary"
            >
              {INTERVAL_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m} min
                </option>
              ))}
            </select>
          </div>
          <span className="font-mono text-text-muted">
            Total estimado: <strong className="text-text-primary">{totalEstimatedLabel}</strong>
          </span>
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
