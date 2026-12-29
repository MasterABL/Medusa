import { getNowBrtParts } from '@/lib/dateBrt';

const TITLES = {
  morning: 'Briefing Matinal',
  daytime: 'Acompanhamento do Dia',
  night: 'Resumo Noturno',
} as const;

export interface BriefingEvent {
  id: string;
  title: string;
  timeLabel: string;
  allDay: boolean;
}

export interface BriefingTask {
  id: string;
  title: string;
  dueDate?: string | null;
}

export interface BriefingWeather {
  date: string;
  temperatureC?: number | null;
  condition?: string | null;
  rainProbability?: number | null;
  city?: string | null;
}

export interface StudyWindow {
  startTime: string;
  endTime: string;
}

export interface DailyBriefingInput {
  now: Date;
  // Agenda and study entries are scoped to the briefing date.
  events?: readonly BriefingEvent[] | null;
  pending?: readonly BriefingTask[] | null;
  weather?: BriefingWeather | null;
  studyWindows?: readonly StudyWindow[] | null;
}

export function getBriefingPeriod(now: Date) {
  const { todayIso, year, month, day, hour, hhmm } = getNowBrtParts(now);
  const shift = hour < 5 ? 'night' : hour < 12 ? 'morning' : hour < 19 ? 'daytime' : 'night';
  // The night briefing keeps its opening date through 04:59 BRT.
  const date = hour < 5
    ? new Date(Date.UTC(year, month - 1, day - 1)).toISOString().slice(0, 10)
    : todayIso;
  return { shift, date, time: hhmm, title: TITLES[shift] };
}

const CLOCK_TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

interface TripEvent extends BriefingEvent {
  location: string | null;
}

export interface RainTripAlert {
  title: string;
  timeLabel: string;
  location: string;
  rainProbability: number;
  city: string | null;
}

export function getRainTripAlert(
  now: Date,
  weather?: BriefingWeather | null,
  eventsDate?: string | null,
  events?: readonly TripEvent[] | null,
): RainTripAlert | null {
  const { todayIso, hhmm } = getNowBrtParts(now);
  const rain = weather?.rainProbability;
  if (weather?.date !== todayIso || eventsDate !== todayIso || typeof rain !== 'number' || !(rain >= 40 && rain <= 100)) {
    return null;
  }
  const candidates = events?.flatMap(({ allDay, title, timeLabel, location }) => {
    const destination = location?.trim();
    if (allDay || !CLOCK_TIME.test(timeLabel) || timeLabel < hhmm || !destination
      || /https?:|www\.|\b(?:on[ -]?line|remot[oa]|virtual|videoconfer[eê]ncia|zoom|google meet|microsoft teams)\b/i.test(destination)) {
      return [];
    }
    return [{ title, timeLabel, location: destination, rainProbability: rain, city: weather.city ?? null }];
  });
  return candidates?.sort((a, b) => a.timeLabel.localeCompare(b.timeLabel))[0] ?? null;
}

export function buildDailyBriefing(input: DailyBriefingInput) {
  const period = getBriefingPeriod(input.now);
  const { shift, date, time } = period;
  const events = input.events ?? null;
  const pending = input.pending ?? null;
  const relevantEvents = events?.filter((event) =>
    shift !== 'daytime' || event.allDay || !CLOCK_TIME.test(event.timeLabel) || event.timeLabel >= time,
  );
  const firstEvent = relevantEvents?.slice().sort((a, b) =>
    Number(!CLOCK_TIME.test(a.timeLabel)) - Number(!CLOCK_TIME.test(b.timeLabel))
      || a.timeLabel.localeCompare(b.timeLabel),
  )[0] ?? null;
  const firstPending = pending?.slice().sort((a, b) =>
    (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'),
  )[0] ?? null;
  const studyWindow = input.studyWindows?.filter(({ startTime, endTime }) =>
    CLOCK_TIME.test(startTime) && CLOCK_TIME.test(endTime) && endTime > startTime
      && (shift === 'night' || endTime > time),
  ).sort((a, b) => a.startTime.localeCompare(b.startTime))[0] ?? null;

  const weather = input.weather?.date === date ? input.weather : null;
  const temperatureC = weather?.temperatureC;
  const rainProbability = weather?.rainProbability;
  const condition = weather?.condition?.trim() || null;
  const temperature = typeof temperatureC === 'number' && Number.isFinite(temperatureC) ? temperatureC : null;
  const rain = typeof rainProbability === 'number' && rainProbability >= 0 && rainProbability <= 100
    ? rainProbability
    : null;

  return {
    ...period,
    eventCount: events?.length ?? null,
    remainingEventCount: relevantEvents?.length ?? null,
    firstEvent,
    pendingCount: pending?.length ?? null,
    firstPending,
    weather: { temperatureC: temperature, condition, rainProbability: rain },
    studyWindow,
    studyAvailable: input.studyWindows != null,
  };
}

export type DailyBriefing = ReturnType<typeof buildDailyBriefing>;
