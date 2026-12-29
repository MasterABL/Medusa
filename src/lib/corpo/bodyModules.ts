export const WEEKDAYS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'] as const;

export interface WorkoutPlanEntry {
  id: string;
  day: typeof WEEKDAYS[number];
  exercise: string;
  sets: number;
  reps: number;
  loadKg: number | null;
}

export interface CareEntry {
  id: string;
  category: 'Capilar' | 'Pessoal';
  name: string;
  everyDays: number;
  lastDone: string | null;
}

export interface MealEntry {
  id: string;
  date: string;
  description: string;
}

export interface BodyRoutine {
  workouts: WorkoutPlanEntry[];
  care: CareEntry[];
  meals: MealEntry[];
}

export const EMPTY_BODY_ROUTINE: BodyRoutine = { workouts: [], care: [], meals: [] };

export const BODY_SOURCE_LABEL = {
  watch: 'Relógio',
  record: 'Registro',
  estimate: 'Estimativa',
  missing: 'Sem dado',
} as const;

/** A API do relógio usa zero como sentinela quando a origem não informou a métrica. */
export function bodyReading(value: unknown, source: 'watch' | 'record' | 'estimate') {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || (source === 'watch' && value === 0)) {
    return { value: null, source: 'missing' } as const;
  }
  return { value, source } as const;
}

export function numberInRange(raw: string, min: number, max: number, integer = true) {
  if (!/^\d+(?:[.,]\d+)?$/.test(raw.trim())) return null;
  const value = Number(raw.trim().replace(',', '.'));
  return value >= min && value <= max && (!integer || Number.isInteger(value)) ? value : null;
}

export function createWorkoutPlanEntry(
  id: string,
  day: string,
  exercise: string,
  sets: string,
  reps: string,
  load: string,
): WorkoutPlanEntry | null {
  const weekday = WEEKDAYS.find((item) => item === day);
  const plannedSets = numberInRange(sets, 1, 99);
  const plannedReps = numberInRange(reps, 1, 999);
  const loadKg = numberInRange(load, 0, 9999, false);
  if (!weekday || !exercise.trim() || plannedSets === null || plannedReps === null || (load.trim() && loadKg === null)) {
    return null;
  }
  return { id, day: weekday, exercise: exercise.trim(), sets: plannedSets, reps: plannedReps, loadKg };
}

export function createCareEntry(id: string, category: string, name: string, frequency: string): CareEntry | null {
  const everyDays = numberInRange(frequency, 1, 365);
  if (!name.trim() || everyDays === null || (category !== 'Capilar' && category !== 'Pessoal')) return null;
  return { id, category, name: name.trim(), everyDays, lastDone: null };
}

export function nextCareDate(lastDone: string | null, everyDays: number) {
  if (!lastDone) return null;
  const date = new Date(`${lastDone}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + everyDays);
  return date.toISOString().slice(0, 10);
}

export function startRest(seconds: number, nowMs: number) {
  if (!Number.isInteger(seconds) || seconds < 1 || seconds > 3600) return null;
  return nowMs + seconds * 1000;
}

export function restRemaining(deadlineMs: number, nowMs: number) {
  return Math.max(0, Math.ceil((deadlineMs - nowMs) / 1000));
}
