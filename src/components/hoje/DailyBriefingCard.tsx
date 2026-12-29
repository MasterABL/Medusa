'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useSystemReducedMotion } from '@/lib/useSystemReducedMotion';
import type { DailyBriefing, RainTripAlert } from '@/lib/hoje/dailyBriefing';
import {
  filterSuggestions,
  type AdaptiveFeedback,
  type BriefingSuggestion,
  type SuggestionResponse,
} from '@/lib/hoje/adaptiveFilter';

interface DailyBriefingCardProps {
  briefing: DailyBriefing;
  feedback: AdaptiveFeedback;
  nowMs: number;
  rainTripAlert: RainTripAlert | null;
  openTrip: (location: string) => void;
  openAgenda: () => void;
  openTasks: () => void;
  editTask: (id: string) => void;
  openStudy: () => void;
  onFeedback: (key: BriefingSuggestion, response: SuggestionResponse) => void;
}

const BUTTON = 'btn-interactive min-h-9 rounded-lg px-2.5 text-xs font-semibold text-text-secondary hover:bg-surface-secondary hover:text-text-primary transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus-ring';

export function DailyBriefingCard({
  briefing, feedback, nowMs, rainTripAlert, openTrip, openAgenda, openTasks, editTask, openStudy, onFeedback,
}: DailyBriefingCardProps) {
  const reducedMotion = useSystemReducedMotion();
  const { eventCount, remainingEventCount, firstEvent, pendingCount, firstPending, weather, studyWindow } = briefing;
  const night = briefing.shift === 'night';
  const weatherLabel = [
    weather.temperatureC === null ? null : `${weather.temperatureC} °C`,
    weather.condition,
  ].filter(Boolean).join(' · ');
  const agendaLabel = eventCount === null ? 'Agenda indisponível'
    : eventCount === 0 ? 'Sem compromissos sincronizados'
    : briefing.shift === 'daytime' ? `${remainingEventCount} de ${eventCount} ainda na agenda`
    : `Compromissos na agenda: ${eventCount}`;

  const suggestions: { key: BriefingSuggestion; label: string; open: () => void; edit?: () => void }[] = [];
  if (firstEvent) suggestions.push({ key: 'agenda', label: 'Abrir Agenda', open: openAgenda });
  if (firstPending) suggestions.push({
    key: 'pending', label: 'Ver pendências', open: openTasks, edit: () => editTask(firstPending.id),
  });
  if (studyWindow && !night) suggestions.push({ key: 'study', label: 'Abrir Educação', open: openStudy });

  return (
    <motion.section
      aria-label={briefing.title}
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl border border-[#C6B7F5]/50 bg-[#C6B7F5]/14 p-4 shadow-calm"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#9C88DB] living-pulse" aria-hidden="true" />
          <h2 className="text-base font-bold text-text-primary">{briefing.title}</h2>
        </div>
        <time dateTime={briefing.date} className="font-mono text-xs text-text-secondary">
          {briefing.date.split('-').reverse().join('/')}
        </time>
      </div>
      <dl className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-xl border border-border/50 bg-surface/80 p-3 transition-colors hover:border-[#C6B7F5]/60">
          <dt className="text-xs font-mono uppercase tracking-wider text-text-muted">Agenda</dt>
          <dd className="mt-0.5 font-medium text-text-primary">{agendaLabel}</dd>
          {firstEvent && <dd className="break-words text-xs text-text-secondary">{firstEvent.timeLabel} · {firstEvent.title}</dd>}
        </div>
        <div className="rounded-xl border border-border/50 bg-surface/80 p-3 transition-colors hover:border-[#C6B7F5]/60">
          <dt className="text-xs font-mono uppercase tracking-wider text-text-muted">Pendências</dt>
          <dd className="mt-0.5 font-medium text-text-primary">{pendingCount === null ? 'Pendências indisponíveis'
            : pendingCount === 0 ? 'Sem pendências sincronizadas' : `Em aberto: ${pendingCount}`}</dd>
          {firstPending && <dd className="break-words text-xs text-text-secondary">{firstPending.title}</dd>}
        </div>
        <div className="rounded-xl border border-border/50 bg-surface/80 p-3 transition-colors hover:border-[#C6B7F5]/60">
          <dt className="text-xs font-mono uppercase tracking-wider text-text-muted">Clima</dt>
          <dd className="mt-0.5 font-medium text-text-primary">{weatherLabel || 'Clima indisponível'}</dd>
          <dd className="text-xs text-text-secondary">{weather.rainProbability === null
            ? 'Previsão de chuva indisponível' : `Chuva: até ${weather.rainProbability}%`}</dd>
        </div>
        <div className="rounded-xl border border-border/50 bg-surface/80 p-3 transition-colors hover:border-[#C6B7F5]/60">
          <dt className="text-xs font-mono uppercase tracking-wider text-text-muted">Estudo</dt>
          <dd className="mt-0.5 font-medium text-text-primary">{studyWindow ? `Bloco previsto · ${studyWindow.startTime}–${studyWindow.endTime}`
            : briefing.studyAvailable ? 'Sem bloco previsto' : 'Janela indisponível'}</dd>
        </div>
      </dl>
      {rainTripAlert && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#9ACBF5]/60 bg-[#9ACBF5]/22 px-3 py-2.5 text-sm text-text-primary">
          <div className="min-w-0 break-words">
            <p className="font-semibold flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#4A90D9] living-pulse" aria-hidden="true" />
              <span>Chuva hoje: até {rainTripAlert.rainProbability}%{rainTripAlert.city && ' em ' + rainTripAlert.city}</span>
            </p>
            <p className="text-xs text-text-secondary">{rainTripAlert.timeLabel} · {rainTripAlert.title} · {rainTripAlert.location}</p>
          </div>
          <button type="button" className={BUTTON} onClick={() => openTrip(rainTripAlert.location)}>Abrir trajeto</button>
        </div>
      )}
      <div className="mt-2.5 flex flex-wrap gap-2">
        <AnimatePresence initial={false}>
          {filterSuggestions(suggestions, feedback, nowMs).map(({ key, label, open, edit }) => (
            <motion.div
              key={key}
              layout={!reducedMotion}
              initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.18 }}
              role="group"
              aria-label={label}
              className="flex flex-wrap items-center rounded-xl border border-border/50 bg-surface/80"
            >
              <button type="button" className={BUTTON} onClick={open}>{label}</button>
              {edit && <button type="button" className={BUTTON} onClick={edit}>Editar tarefa</button>}
              <button type="button" className={BUTTON} aria-pressed={feedback[key]?.response === 'keep'}
                onClick={() => onFeedback(key, 'keep')}>Manter</button>
              <button type="button" className={BUTTON} aria-label={`Dispensar sugestão: ${label}`}
                onClick={() => onFeedback(key, 'dismiss')}>Dispensar</button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </motion.section>
  );
}
