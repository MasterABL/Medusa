import { getTodayBrtIso } from '@/lib/dateBrt';
import { TRACK_DEFINITIONS } from '@/components/education/educationFixtures';
import type { CronogramaBlock, StudyTrack, TrackDefinition } from '@/components/education/types';

type FacultyDiscipline = NonNullable<TrackDefinition['disciplines']>[number];

export type ScheduleApprovalStatus = 'rascunho' | 'ativo';

export const ENGLISH_MIN_START_DATE = '2027-01-21';

export interface TrackScheduleConfig {
  startDateIso: string; // YYYY-MM-DD (BRT)
  approvalStatus: ScheduleApprovalStatus;
}

export type UnifiedScheduleConfigMap = Record<StudyTrack, TrackScheduleConfig>;

export interface UnifiedStudySession {
  id: string;
  track: StudyTrack;
  trackLabel: string;
  moduleId: string;
  area: string;
  unitLabel: string;
  topic: string;
  subtopic?: string;
  dateIso: string; // YYYY-MM-DD (BRT)
  dateLabel: string; // DD/MM
  weekday: string;
  weekOffset: number;
  isToday: boolean;
  activityType: CronogramaBlock['activityType'];
  durationMinutes: number;
  status: CronogramaBlock['status'];
  approvalStatus: ScheduleApprovalStatus;
  hasVideoResource?: boolean;
  nextAction: string;
}

export const UNIFIED_SCHEDULE_STORAGE_KEY = 'medusa_edu_unified_schedule_config_v1';

const WEEKDAY_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;

export const TRACK_LABEL_MAP: Record<StudyTrack, string> = {
  faculdade: 'Faculdade',
  ingles: 'Inglês',
  vestibular: 'ENEM',
};

export function clampStartDateForTrack(track: StudyTrack, requestedIso: string, todayBrtIso = getTodayBrtIso()): string {
  const validIso = /^\d{4}-\d{2}-\d{2}$/.test(requestedIso) ? requestedIso : todayBrtIso;
  if (track === 'ingles') {
    return validIso < ENGLISH_MIN_START_DATE ? ENGLISH_MIN_START_DATE : validIso;
  }
  return validIso;
}

export function getDefaultUnifiedScheduleConfig(todayBrtIso = getTodayBrtIso()): UnifiedScheduleConfigMap {
  return {
    faculdade: {
      startDateIso: todayBrtIso,
      approvalStatus: 'rascunho',
    },
    ingles: {
      startDateIso: clampStartDateForTrack('ingles', todayBrtIso, todayBrtIso),
      approvalStatus: 'rascunho',
    },
    vestibular: {
      startDateIso: todayBrtIso,
      approvalStatus: 'rascunho',
    },
  };
}

export function loadUnifiedScheduleConfig(todayBrtIso = getTodayBrtIso()): UnifiedScheduleConfigMap {
  const fallback = getDefaultUnifiedScheduleConfig(todayBrtIso);
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(UNIFIED_SCHEDULE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<UnifiedScheduleConfigMap>;
    const normalize = (track: StudyTrack): TrackScheduleConfig => {
      const item = parsed?.[track];
      const approvalStatus: ScheduleApprovalStatus = item?.approvalStatus === 'ativo' ? 'ativo' : 'rascunho';
      const startDateIso = clampStartDateForTrack(track, item?.startDateIso || fallback[track].startDateIso, todayBrtIso);
      return { startDateIso, approvalStatus };
    };
    return {
      faculdade: normalize('faculdade'),
      ingles: normalize('ingles'),
      vestibular: normalize('vestibular'),
    };
  } catch {
    return fallback;
  }
}

export function saveUnifiedScheduleConfig(config: UnifiedScheduleConfigMap, todayBrtIso = getTodayBrtIso()): UnifiedScheduleConfigMap {
  const sanitized: UnifiedScheduleConfigMap = {
    faculdade: {
      startDateIso: clampStartDateForTrack('faculdade', config.faculdade.startDateIso, todayBrtIso),
      approvalStatus: config.faculdade.approvalStatus === 'ativo' ? 'ativo' : 'rascunho',
    },
    ingles: {
      startDateIso: clampStartDateForTrack('ingles', config.ingles.startDateIso, todayBrtIso),
      approvalStatus: config.ingles.approvalStatus === 'ativo' ? 'ativo' : 'rascunho',
    },
    vestibular: {
      startDateIso: clampStartDateForTrack('vestibular', config.vestibular.startDateIso, todayBrtIso),
      approvalStatus: config.vestibular.approvalStatus === 'ativo' ? 'ativo' : 'rascunho',
    },
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(UNIFIED_SCHEDULE_STORAGE_KEY, JSON.stringify(sanitized));
      window.dispatchEvent(new Event('medusa:unified-schedule-updated'));
    } catch {}
  }
  return sanitized;
}

function addDaysBrt(isoDate: string, days: number): string {
  const baseMs = Date.parse(`${isoDate}T12:00:00-03:00`);
  const next = new Date(baseMs + days * 86400000);
  return getTodayBrtIso(next);
}

function getWeekdayIndexBrt(isoDate: string): number {
  return new Date(`${isoDate}T12:00:00-03:00`).getUTCDay();
}

function formatDateBrShort(isoDate: string): string {
  const [, mm, dd] = isoDate.split('-');
  return `${dd}/${mm}`;
}

function parseDurationMinutes(raw?: string): number {
  if (!raw) return 30;
  const match = raw.match(/(\d+)\s*min/i);
  if (match) return Math.max(15, Math.min(90, Number(match[1])));
  return 30;
}

function classifyEnglishArea(code: string, title: string): string {
  const upper = `${code} ${title}`.toUpperCase();
  if (upper.includes('A2')) return 'Nível A2 · Base';
  if (upper.includes('B1')) return 'Nível B1 · Intermediário';
  if (upper.includes('B2')) return 'Nível B2 · Fluência';
  if (upper.includes('SPEAKING') || upper.includes('PRONÚNCIA') || upper.includes('LISTENING')) {
    return 'Escuta & Fala';
  }
  return 'Gramática & Vocabulário';
}

function nextAvailableStudyDay(cursorIso: string, occupiedDays: Set<string>): string {
  let candidate = cursorIso;
  for (let guard = 0; guard < 120; guard++) {
    const weekday = getWeekdayIndexBrt(candidate);
    // Domingos livres + um bloco principal por dia (sem conflito entre trilhas)
    if (weekday !== 0 && !occupiedDays.has(candidate)) {
      return candidate;
    }
    candidate = addDaysBrt(candidate, 1);
  }
  return candidate;
}

function computeWeekOffset(startAnchorIso: string, itemIso: string): number {
  const startMs = Date.parse(`${startAnchorIso}T12:00:00-03:00`);
  const itemMs = Date.parse(`${itemIso}T12:00:00-03:00`);
  const diffDays = Math.floor((itemMs - startMs) / 86400000);
  if (diffDays <= 0) return 0;
  return Math.floor(diffDays / 7);
}

export interface BuildUnifiedScheduleParams {
  config: UnifiedScheduleConfigMap;
  completedModules?: string[];
  facultyExtraDisciplines?: FacultyDiscipline[];
  todayBrtIso?: string;
}

/**
 * Fonte única canônica das sessões de cronograma das 3 trilhas (Faculdade, Inglês, ENEM).
 * Regras garantidas:
 * - Zero duplicidade de sessões (id único por trilha+módulo).
 * - Um bloco principal por dia na visão integrada (sem conflito de horário entre trilhas).
 * - Domingos livres.
 * - Inglês nunca antes de 21/01/2027.
 * - Estado explícito de rascunho vs. ativo por trilha (sem gravar na Agenda/Google Calendar).
 */
export function buildUnifiedStudySchedule({
  config,
  completedModules = [],
  facultyExtraDisciplines = [],
  todayBrtIso = getTodayBrtIso(),
}: BuildUnifiedScheduleParams): UnifiedStudySession[] {
  const completedSet = new Set(completedModules);
  const occupiedDays = new Set<string>();
  const seenKeys = new Set<string>();
  const sessions: UnifiedStudySession[] = [];

  const pushUnique = (session: UnifiedStudySession) => {
    const key = `${session.track}:${session.moduleId}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    occupiedDays.add(session.dateIso);
    sessions.push(session);
  };

  // 1. FACULDADE (conteúdo real das disciplinas ativas)
  const facStart = clampStartDateForTrack('faculdade', config.faculdade.startDateIso, todayBrtIso);
  const facDisciplines = [...(TRACK_DEFINITIONS.faculdade.disciplines ?? []), ...facultyExtraDisciplines];
  const facModules = facDisciplines.flatMap((disc) =>
    disc.content.map((mod) => ({
      disc,
      mod,
    })),
  );
  let facCursor = facStart;
  for (const { disc, mod } of facModules.slice(0, 12)) {
    const dateIso = nextAvailableStudyDay(facCursor, occupiedDays);
    facCursor = addDaysBrt(dateIso, 1);
    const isDone = mod.status === 'completed' || completedSet.has(mod.id);
    pushUnique({
      id: `faculdade-${mod.id}`,
      track: 'faculdade',
      trackLabel: TRACK_LABEL_MAP.faculdade,
      moduleId: mod.id,
      area: disc.title,
      unitLabel: mod.code,
      topic: mod.title,
      subtopic: disc.code,
      dateIso,
      dateLabel: formatDateBrShort(dateIso),
      weekday: WEEKDAY_PT[getWeekdayIndexBrt(dateIso)],
      weekOffset: computeWeekOffset(facStart, dateIso),
      isToday: dateIso === todayBrtIso,
      activityType: 'aula',
      durationMinutes: parseDurationMinutes(disc.focusDuration),
      status: isDone ? 'concluido' : dateIso < todayBrtIso ? 'atrasado' : 'planejado',
      approvalStatus: config.faculdade.approvalStatus,
      hasVideoResource: false,
      nextAction: isDone ? 'Revisar pontos-chave da unidade' : 'Abrir aula escrita e concluir checkpoint',
    });
  }

  // 2. ENEM (derivado dos blocos reais do ENEM sem duplicar dias já ocupados)
  const enemStart = clampStartDateForTrack('vestibular', config.vestibular.startDateIso, todayBrtIso);
  const enemBlocks = TRACK_DEFINITIONS.vestibular.cronograma ?? [];
  const enemModules = TRACK_DEFINITIONS.vestibular.modules ?? [];
  let enemCursor = enemStart;
  enemBlocks.forEach((blk, idx) => {
    const linkedMod = enemModules[idx % Math.max(1, enemModules.length)];
    const moduleId = linkedMod?.id ?? `enem-blk-${blk.id}`;
    const dateIso = nextAvailableStudyDay(enemCursor, occupiedDays);
    enemCursor = addDaysBrt(dateIso, 1);
    const isDone = blk.status === 'concluido' || completedSet.has(moduleId);
    pushUnique({
      id: `vestibular-${blk.id}`,
      track: 'vestibular',
      trackLabel: TRACK_LABEL_MAP.vestibular,
      moduleId,
      area: blk.discipline,
      unitLabel: linkedMod?.code ?? 'ENEM',
      topic: blk.topic,
      subtopic: blk.subtopic,
      dateIso,
      dateLabel: formatDateBrShort(dateIso),
      weekday: WEEKDAY_PT[getWeekdayIndexBrt(dateIso)],
      weekOffset: computeWeekOffset(enemStart, dateIso),
      isToday: dateIso === todayBrtIso,
      activityType: blk.activityType,
      durationMinutes: blk.durationMinutes,
      status: isDone ? 'concluido' : blk.status === 'atrasado' || dateIso < todayBrtIso ? 'atrasado' : 'planejado',
      approvalStatus: config.vestibular.approvalStatus,
      hasVideoResource: blk.hasVideoResource,
      nextAction: blk.nextAction,
    });
  });

  // 3. INGLÊS (regra obrigatória: nunca antes de 21/01/2027)
  const engStart = clampStartDateForTrack('ingles', config.ingles.startDateIso, todayBrtIso);
  const engModules = TRACK_DEFINITIONS.ingles.modules ?? [];
  let engCursor = engStart;
  for (const mod of engModules) {
    const dateIso = nextAvailableStudyDay(engCursor, occupiedDays);
    engCursor = addDaysBrt(dateIso, 1);
    const isDone = mod.status === 'completed' || completedSet.has(mod.id);
    const area = classifyEnglishArea(mod.code, mod.title);
    pushUnique({
      id: `ingles-${mod.id}`,
      track: 'ingles',
      trackLabel: TRACK_LABEL_MAP.ingles,
      moduleId: mod.id,
      area,
      unitLabel: mod.code,
      topic: mod.title,
      subtopic: mod.lessons ? `${mod.lessons.length} aulas no módulo` : undefined,
      dateIso,
      dateLabel: formatDateBrShort(dateIso),
      weekday: WEEKDAY_PT[getWeekdayIndexBrt(dateIso)],
      weekOffset: computeWeekOffset(engStart, dateIso),
      isToday: dateIso === todayBrtIso,
      activityType: 'aula',
      durationMinutes: 25,
      status: isDone ? 'concluido' : dateIso < todayBrtIso ? 'atrasado' : 'planejado',
      approvalStatus: config.ingles.approvalStatus,
      hasVideoResource: false,
      nextAction: isDone ? 'Revisar vocabulário e pronúncia' : 'Abrir aula e praticar checkpoint do módulo',
    });
  }

  return sessions.sort((a, b) => a.dateIso.localeCompare(b.dateIso));
}

export function filterScheduleByTrack(
  sessions: UnifiedStudySession[],
  track: StudyTrack | 'todas',
): UnifiedStudySession[] {
  if (track === 'todas') return sessions;
  return sessions.filter((s) => s.track === track);
}
