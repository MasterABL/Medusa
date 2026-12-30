'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { playFeedback } from '@/lib/audioFeedback';
import {
  enqueueOfflineFsrsReview,
  flushOfflineFsrsQueue,
  readPendingFsrsQueue,
} from '@/lib/education/fsrsOfflineQueue';
import {
  generateAutomaticFlashcardsForDomain,
  type AutoFlashcardDomain,
} from '@/lib/education/autoFlashcards';

interface FsrsCardItem {
  id: string;
  domain: string;
  subject: string;
  front: string;
  back: string;
  due: string;
  reps: number;
  lapses: number;
  source?: 'lesson' | 'error';
  intervals?: {
    againDays: number;
    hardDays: number;
    goodDays: number;
    easyDays: number;
  };
}

interface FsrsReviewDeckProps {
  domain: AutoFlashcardDomain;
  defaultSubject: string;
}

const LOCAL_DECK_PREFIX = 'medusa_auto_fsrs_local_v2_';

function formatDaysLabel(days: number): string {
  if (!Number.isFinite(days) || days <= 0) return 'Hoje';
  if (days === 1) return '1 dia';
  return `${days} dias`;
}

function buildLocalFallbackDeck(domain: AutoFlashcardDomain, defaultSubject: string): FsrsCardItem[] {
  const seeds = generateAutomaticFlashcardsForDomain(domain, defaultSubject, 15);
  const nowIso = new Date().toISOString();
  return seeds.map((s) => ({
    id: `local:${s.cardKey}`,
    domain: s.domain,
    subject: s.subject,
    front: s.front,
    back: s.back,
    due: nowIso,
    reps: 0,
    lapses: 0,
    source: s.source,
    intervals: { againDays: 0, hardDays: 1, goodDays: 3, easyDays: 7 },
  }));
}

function computeLocalNextDue(rating: 'again' | 'hard' | 'good' | 'easy', reps: number): string {
  const days =
    rating === 'again'
      ? 0
      : rating === 'hard'
        ? Math.max(1, reps)
        : rating === 'good'
          ? Math.max(3, (reps + 1) * 3)
          : Math.max(7, (reps + 1) * 6);
  const target = new Date();
  if (days === 0) {
    target.setMinutes(target.getMinutes() + 10);
  } else {
    target.setDate(target.getDate() + days);
  }
  return target.toISOString();
}

export function FsrsReviewDeck({ domain, defaultSubject }: FsrsReviewDeckProps) {
  const reduced = useReducedMotion();
  const [cards, setCards] = useState<FsrsCardItem[]>([]);
  const [dueCount, setDueCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [syncingAuto, setSyncingAuto] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [offlinePending, setOfflinePending] = useState(0);
  const [usingLocalMode, setUsingLocalMode] = useState(false);

  const loadLocalCards = useCallback(() => {
    const key = `${LOCAL_DECK_PREFIX}${domain}`;
    let stored: FsrsCardItem[] = [];
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as FsrsCardItem[];
        if (Array.isArray(parsed)) stored = parsed;
      }
    } catch {
      stored = [];
    }
    const generated = buildLocalFallbackDeck(domain, defaultSubject);
    const byId = new Map(stored.map((c) => [c.id, c]));
    for (const g of generated) {
      if (!byId.has(g.id)) byId.set(g.id, g);
    }
    const merged = Array.from(byId.values()).sort(
      (a, b) => new Date(a.due).getTime() - new Date(b.due).getTime(),
    );
    try {
      window.localStorage.setItem(key, JSON.stringify(merged));
    } catch {
      // ignore
    }
    const now = Date.now();
    const dueCards = merged.filter((c) => new Date(c.due).getTime() <= now);
    setUsingLocalMode(true);
    setCards(dueCards.length > 0 ? dueCards : merged);
    setDueCount(dueCards.length);
    setTotalCount(merged.length);
  }, [domain, defaultSubject]);

  const seedRemoteDeck = useCallback(async () => {
    const seeds = generateAutomaticFlashcardsForDomain(domain, defaultSubject, 10);
    if (seeds.length === 0) return false;
    setSyncingAuto(true);
    let createdAny = false;
    try {
      for (const seed of seeds.slice(0, 8)) {
        const res = await fetch('/api/educacao/fsrs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'create',
            cardKey: seed.cardKey,
            domain: seed.domain,
            subject: seed.subject,
            front: seed.front,
            back: seed.back,
          }),
        });
        if (res.ok) createdAny = true;
        else if (res.status === 401 || res.status === 403) break;
      }
    } catch {
      return false;
    } finally {
      setSyncingAuto(false);
    }
    return createdAny;
  }, [domain, defaultSubject]);

  const loadCards = useCallback(
    async (allowAutoSeed = true) => {
      setLoading(true);
      try {
        await flushOfflineFsrsQueue();
        setOfflinePending(readPendingFsrsQueue().length);
        const res = await fetch(`/api/educacao/fsrs?domain=${encodeURIComponent(domain)}`, {
          cache: 'no-store',
        });
        if (!res.ok) {
          loadLocalCards();
          return;
        }
        const data = (await res.json()) as {
          ok?: boolean;
          cards?: FsrsCardItem[];
          dueCount?: number;
          total?: number;
        };
        if (data.ok && Array.isArray(data.cards)) {
          if (data.cards.length === 0 && allowAutoSeed) {
            const seeded = await seedRemoteDeck();
            if (seeded) {
              await loadCards(false);
              return;
            }
            loadLocalCards();
            return;
          }
          const now = Date.now();
          const dueOnly = data.cards.filter((c) => new Date(c.due).getTime() <= now);
          setUsingLocalMode(false);
          setCards(dueOnly.length > 0 ? dueOnly : data.cards);
          setDueCount(dueOnly.length);
          setTotalCount(data.total ?? data.cards.length);
          return;
        }
        loadLocalCards();
      } catch {
        loadLocalCards();
      } finally {
        setLoading(false);
      }
    },
    [domain, loadLocalCards, seedRemoteDeck],
  );

  useEffect(() => {
    void loadCards(true);
    const onOnline = () => {
      void flushOfflineFsrsQueue().then((n) => {
        setOfflinePending(readPendingFsrsQueue().length);
        if (n > 0) void loadCards(false);
      });
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [loadCards]);

  const currentCard = cards[0] || null;

  const handleRate = async (rating: 'again' | 'hard' | 'good' | 'easy') => {
    if (!currentCard || submitting) return;
    setSubmitting(true);
    playFeedback(rating === 'again' ? 'press' : 'finance_confirm');

    const ratedCard = currentCard;
    setFlipped(false);

    if (usingLocalMode || ratedCard.id.startsWith('local:')) {
      const key = `${LOCAL_DECK_PREFIX}${domain}`;
      try {
        const raw = window.localStorage.getItem(key);
        const list = raw ? (JSON.parse(raw) as FsrsCardItem[]) : cards;
        const nextDue = computeLocalNextDue(rating, ratedCard.reps);
        const updated = list
          .map((c) =>
            c.id === ratedCard.id
              ? {
                  ...c,
                  due: nextDue,
                  reps: rating === 'again' ? 0 : c.reps + 1,
                  lapses: rating === 'again' ? c.lapses + 1 : c.lapses,
                }
              : c,
          )
          .sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime());
        window.localStorage.setItem(key, JSON.stringify(updated));
        const now = Date.now();
        const dueOnly = updated.filter((c) => new Date(c.due).getTime() <= now);
        setCards(dueOnly.length > 0 ? dueOnly : updated);
        setDueCount(dueOnly.length);
        setTotalCount(updated.length);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setCards((prev) => prev.slice(1));
    setDueCount((c) => Math.max(0, c - 1));

    try {
      const res = await fetch('/api/educacao/fsrs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'review', cardId: ratedCard.id, rating }),
      });
      if (!res.ok) throw new Error('offline');
      await loadCards(false);
    } catch {
      const count = enqueueOfflineFsrsReview({
        cardId: ratedCard.id,
        rating,
        reviewedAt: new Date().toISOString(),
      });
      setOfflinePending(count);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label="Revisão Espaçada Automática"
      className="rounded-2xl bg-surface dark:bg-[#101419] border border-border/70 dark:border-white/[0.08] p-4 sm:p-5 shadow-calm space-y-3.5"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-[#94DFC8]/18 border border-[#94DFC8]/35 flex items-center justify-center">
            <span className="material-symbols-outlined text-[18px] text-[#2E7D6A] dark:text-[#94DFC8]">style</span>
          </span>
          <div>
            <h3 className="text-[14px] font-semibold text-text-primary">Flashcards automáticos</h3>
            <div className="flex items-center gap-2 text-[11px] font-mono text-text-muted tabular-nums">
              <span>{dueCount} para revisar agora</span>
              <span>·</span>
              <span>{totalCount} no baralho</span>
              {offlinePending > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-[#F2CFA0]/15 text-[#9E6F32] dark:text-[#F2CFA0]">
                  {offlinePending} pendentes
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void seedRemoteDeck().then(() => loadCards(false))}
          disabled={syncingAuto || loading}
          className="px-3 py-1.5 rounded-full bg-surface-secondary dark:bg-white/[0.06] border border-border/70 hover:border-[#94DFC8]/60 text-[11.5px] font-medium text-text-secondary hover:text-text-primary transition-colors flex items-center gap-1.5 disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[14px]">autorenew</span>
          <span>{syncingAuto ? 'Atualizando...' : 'Atualizar das aulas'}</span>
        </button>
      </div>

      {loading ? (
        <div className="h-28 rounded-xl bg-surface-secondary/50 animate-pulse" />
      ) : !currentCard ? (
        <div className="rounded-xl bg-surface-secondary/35 border border-border/50 p-4 text-center text-[12.5px] text-text-secondary">
          Todos os cartões desta trilha foram revisados. Novos cartões surgem automaticamente conforme você estuda e resolve exercícios.
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence mode="wait">
            <motion.button
              key={`${currentCard.id}-${flipped ? 'back' : 'front'}`}
              type="button"
              initial={reduced ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              onClick={() => {
                playFeedback('press');
                setFlipped((f) => !f);
              }}
              className="w-full text-left rounded-2xl p-5 bg-surface-secondary/45 dark:bg-[#141A21] border border-border/65 dark:border-white/[0.08] hover:border-[#94DFC8]/50 transition-colors space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono text-text-muted">
                <span className="truncate">{currentCard.subject}</span>
                <span>{flipped ? 'Resposta' : 'Toque para revelar'}</span>
              </div>
              <p className="text-[14.5px] font-medium text-text-primary leading-relaxed">
                {flipped ? currentCard.back : currentCard.front}
              </p>
            </motion.button>
          </AnimatePresence>

          {flipped && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'again', label: 'De novo', days: currentCard.intervals?.againDays ?? 0, tone: 'bg-[#F0A8B0]/18 border-[#F0A8B0]/45 text-[#8E2B37] dark:text-[#F0A8B0]' },
                  { id: 'hard', label: 'Difícil', days: currentCard.intervals?.hardDays ?? 1, tone: 'bg-[#F2CFA0]/20 border-[#F2CFA0]/45 text-[#7A5117] dark:text-[#F2CFA0]' },
                  { id: 'good', label: 'Bom', days: currentCard.intervals?.goodDays ?? 3, tone: 'bg-[#94DFC8]/20 border-[#94DFC8]/45 text-[#1B502C] dark:text-[#94DFC8]' },
                  { id: 'easy', label: 'Fácil', days: currentCard.intervals?.easyDays ?? 7, tone: 'bg-[#9ACBF5]/20 border-[#9ACBF5]/45 text-[#1E4B73] dark:text-[#9ACBF5]' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleRate(opt.id)}
                  className={`px-3 py-2 rounded-xl border text-center transition-all hover:opacity-95 disabled:opacity-50 ${opt.tone}`}
                >
                  <span className="block text-[12px] font-semibold">{opt.label}</span>
                  <span className="block text-[10px] font-mono opacity-80">{formatDaysLabel(opt.days)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
