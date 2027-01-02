/**
 * MEDUSA — Finance Domain — Recurring Commitment Engine (seção 3/4)
 *
 * Calcula a PRÓXIMA ocorrência de um compromisso recorrente — determinístico,
 * puro, sem depender de nenhuma integração externa.
 */

import type { RecurringCommitment } from '../model/types';

function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function validISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && toISODate(date) === value;
}

function clampedDate(year: number, month: number, day: number): Date {
  const first = new Date(Date.UTC(year, month, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(day, last)));
}

/** Próxima ocorrência estritamente >= `fromDate` (inclusive), respeitando `endDate` se houver. */
export function computeNextOccurrence(commitment: RecurringCommitment, fromDate: string): string | null {
  if (!validISODate(fromDate) || !validISODate(commitment.startDate)
    || (commitment.endDate && !validISODate(commitment.endDate))) return null;
  const effectiveFrom = fromDate < commitment.startDate ? commitment.startDate : fromDate;
  const from = new Date(`${effectiveFrom}T00:00:00.000Z`);
  if (commitment.endDate && fromDate > commitment.endDate) return null;

  if (commitment.frequency === 'monthly' && Number.isInteger(commitment.dueDayOfMonth)
    && commitment.dueDayOfMonth! >= 1 && commitment.dueDayOfMonth! <= 31) {
    let candidate = clampedDate(from.getUTCFullYear(), from.getUTCMonth(), commitment.dueDayOfMonth!);
    if (candidate < from) candidate = clampedDate(from.getUTCFullYear(), from.getUTCMonth() + 1, commitment.dueDayOfMonth!);
    const iso = toISODate(candidate);
    return !commitment.endDate || iso <= commitment.endDate ? iso : null;
  }

  if (commitment.frequency === 'weekly' && Number.isInteger(commitment.dueDayOfWeek)
    && commitment.dueDayOfWeek! >= 0 && commitment.dueDayOfWeek! <= 6) {
    const candidate = new Date(from);
    const currentDay = candidate.getUTCDay();
    let diff = commitment.dueDayOfWeek! - currentDay;
    if (diff < 0) diff += 7;
    candidate.setUTCDate(candidate.getUTCDate() + diff);
    const iso = toISODate(candidate);
    return !commitment.endDate || iso <= commitment.endDate ? iso : null;
  }

  if (commitment.frequency === 'yearly') {
    const start = new Date(`${commitment.startDate}T00:00:00.000Z`);
    let candidate = clampedDate(from.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
    if (candidate < from) candidate = clampedDate(from.getUTCFullYear() + 1, start.getUTCMonth(), start.getUTCDate());
    const iso = toISODate(candidate);
    return !commitment.endDate || iso <= commitment.endDate ? iso : null;
  }

  return null; // frequência sem informação suficiente (ex.: monthly sem dueDayOfMonth) — nunca inventa uma data
}

export function daysUntil(dateISO: string, fromDateISO: string): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((new Date(dateISO).getTime() - new Date(fromDateISO).getTime()) / msPerDay);
}
