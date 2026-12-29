'use client';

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

const BUTTON = 'min-h-9 rounded-lg px-2 text-xs font-semibold text-text-secondary hover:bg-surface-secondary focus-visible:outline focus-visible:outline-2';

export function DailyBriefingCard({
  briefing, feedback, nowMs, rainTripAlert, openTrip, openAgenda, openTasks, editTask, openStudy, onFeedback,
}: DailyBriefingCardProps) {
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
    <section aria-label={briefing.title} className="rounded-2xl border border-[#C6B7F5]/50 bg-[#C6B7F5]/15 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-text-primary">{briefing.title}</h2>
        <time dateTime={briefing.date} className="text-xs text-text-secondary">
          {briefing.date.split('-').reverse().join('/')}
        </time>
      </div>
      <dl className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-xl bg-surface/70 p-3">
          <dt className="font-semibold text-text-primary">Agenda</dt>
          <dd className="text-text-secondary">{agendaLabel}</dd>
          {firstEvent && <dd className="break-words text-text-secondary">{firstEvent.timeLabel} · {firstEvent.title}</dd>}
        </div>
        <div className="rounded-xl bg-surface/70 p-3">
          <dt className="font-semibold text-text-primary">Pendências</dt>
          <dd className="text-text-secondary">{pendingCount === null ? 'Pendências indisponíveis'
            : pendingCount === 0 ? 'Sem pendências sincronizadas' : `Em aberto: ${pendingCount}`}</dd>
          {firstPending && <dd className="break-words text-text-secondary">{firstPending.title}</dd>}
        </div>
        <div className="rounded-xl bg-surface/70 p-3">
          <dt className="font-semibold text-text-primary">Clima</dt>
          <dd className="text-text-secondary">{weatherLabel || 'Clima indisponível'}</dd>
          <dd className="text-text-secondary">{weather.rainProbability === null
            ? 'Previsão de chuva indisponível' : `Chance máxima de chuva: ${weather.rainProbability}%`}</dd>
        </div>
        <div className="rounded-xl bg-surface/70 p-3">
          <dt className="font-semibold text-text-primary">Estudo</dt>
          <dd className="text-text-secondary">{studyWindow ? `Bloco previsto · ${studyWindow.startTime}–${studyWindow.endTime}`
            : briefing.studyAvailable ? 'Sem bloco de estudo previsto' : 'Janela de estudo indisponível'}</dd>
        </div>
      </dl>
      {rainTripAlert && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#9ACBF5]/25 px-3 py-2 text-sm text-text-primary">
          <div className="min-w-0 break-words">
            <p className="font-semibold">Chuva hoje: até {rainTripAlert.rainProbability}%{rainTripAlert.city && ' em ' + rainTripAlert.city}</p>
            <p>Próximo deslocamento · {rainTripAlert.timeLabel} · {rainTripAlert.title} · {rainTripAlert.location}</p>
          </div>
          <button type="button" className={BUTTON} onClick={() => openTrip(rainTripAlert.location)}>Abrir trajeto</button>
        </div>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        {filterSuggestions(suggestions, feedback, nowMs).map(({ key, label, open, edit }) => (
          <div key={key} role="group" aria-label={label} className="flex flex-wrap items-center rounded-xl bg-surface/70">
            <button type="button" className={BUTTON} onClick={open}>{label}</button>
            {edit && <button type="button" className={BUTTON} onClick={edit}>Editar tarefa</button>}
            <button type="button" className={BUTTON} aria-pressed={feedback[key]?.response === 'keep'}
              onClick={() => onFeedback(key, 'keep')}>Manter</button>
            <button type="button" className={BUTTON} aria-label={`Dispensar sugestão: ${label}`}
              onClick={() => onFeedback(key, 'dismiss')}>Dispensar</button>
          </div>
        ))}
      </div>
    </section>
  );
}
