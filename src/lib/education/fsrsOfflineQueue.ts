/**
 * Fila offline-first leve para revisões FSRS (funciona no ônibus sem 4G e sincroniza com Supabase ao voltar).
 */

export interface PendingFsrsReview {
  cardId: string;
  rating: 'again' | 'hard' | 'good' | 'easy';
  reviewedAt: string;
}

const STORAGE_KEY = 'medusa_edu_fsrs_offline_queue_v1';

export function readPendingFsrsQueue(): PendingFsrsReview[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineFsrsReview(item: PendingFsrsReview): number {
  if (typeof window === 'undefined') return 0;
  const list = readPendingFsrsQueue();
  list.push(item);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(-100)));
  } catch {
    // ignore quota
  }
  return list.length;
}

export async function flushOfflineFsrsQueue(): Promise<number> {
  const queue = readPendingFsrsQueue();
  if (queue.length === 0) return 0;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 0;

  const remaining: PendingFsrsReview[] = [];
  let flushed = 0;

  for (const item of queue) {
    try {
      const res = await fetch('/api/educacao/fsrs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'review',
          cardId: item.cardId,
          rating: item.rating,
        }),
      });
      if (res.ok) {
        flushed += 1;
      } else {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
    }
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
  } catch {
    // ignore
  }
  return flushed;
}
