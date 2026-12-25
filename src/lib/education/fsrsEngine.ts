/**
 * Motor científico de Repetição Espaçada FSRS (ts-fsrs) — Frente 2 Educação.
 * Substitui timers rígidos por agendamento adaptativo de estabilidade/dificuldade no Supabase.
 */
import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card, type Grade } from 'ts-fsrs';

export type FsrsRatingInput = 'again' | 'hard' | 'good' | 'easy' | 1 | 2 | 3 | 4;

export interface EduFsrsCardRow {
  id: string;
  owner_key: string;
  card_key: string;
  domain: string;
  subject: string;
  front: string;
  back: string;
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: number;
  last_review: string | null;
}

const scheduler = fsrs(
  generatorParameters({
    request_retention: 0.9,
    maximum_interval: 365,
    enable_fuzz: true,
  }),
);

export function normalizeGrade(input: FsrsRatingInput): Grade {
  if (input === 'again' || input === 1) return Rating.Again;
  if (input === 'hard' || input === 2) return Rating.Hard;
  if (input === 'easy' || input === 4) return Rating.Easy;
  return Rating.Good;
}

export function newFsrsCardPayload(now = new Date()) {
  const c = createEmptyCard(now);
  return {
    due: c.due.toISOString(),
    stability: c.stability,
    difficulty: c.difficulty,
    elapsed_days: c.elapsed_days,
    scheduled_days: c.scheduled_days,
    learning_steps: c.learning_steps,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state as number,
    last_review: null,
  };
}

export function rowToFsrsCard(row: EduFsrsCardRow): Card {
  return {
    due: new Date(row.due),
    stability: Number(row.stability) || 0,
    difficulty: Number(row.difficulty) || 0,
    elapsed_days: Number(row.elapsed_days) || 0,
    scheduled_days: Number(row.scheduled_days) || 0,
    learning_steps: Number(row.learning_steps) || 0,
    reps: Number(row.reps) || 0,
    lapses: Number(row.lapses) || 0,
    state: (Number(row.state) || 0) as State,
    last_review: row.last_review ? new Date(row.last_review) : undefined,
  };
}

export function computeNextFsrsReview(row: EduFsrsCardRow, rating: FsrsRatingInput, now = new Date()) {
  const card = rowToFsrsCard(row);
  const grade = normalizeGrade(rating);
  const next = scheduler.next(card, now, grade);
  const c = next.card;
  return {
    due: c.due.toISOString(),
    stability: Number(c.stability.toFixed(4)),
    difficulty: Number(c.difficulty.toFixed(4)),
    elapsed_days: c.elapsed_days,
    scheduled_days: c.scheduled_days,
    learning_steps: c.learning_steps,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state as number,
    last_review: now.toISOString(),
    updated_at: now.toISOString(),
  };
}

export function previewFsrsIntervals(row: EduFsrsCardRow, now = new Date()) {
  const card = rowToFsrsCard(row);
  const all = scheduler.repeat(card, now);
  return {
    againDays: all[Rating.Again].card.scheduled_days,
    hardDays: all[Rating.Hard].card.scheduled_days,
    goodDays: all[Rating.Good].card.scheduled_days,
    easyDays: all[Rating.Easy].card.scheduled_days,
  };
}
