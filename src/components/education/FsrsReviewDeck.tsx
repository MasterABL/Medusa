'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { playFeedback } from '@/lib/audioFeedback';
import {
  enqueueOfflineFsrsReview,
  flushOfflineFsrsQueue,
  readPendingFsrsQueue,
} from '@/lib/education/fsrsOfflineQueue';

interface FsrsCardItem {
  id: string;
  domain: string;
  subject: string;
  front: string;
  back: string;
  due: string;
  reps: number;
  lapses: number;
  intervals?: {
    againDays: number;
    hardDays: number;
    goodDays: number;
    easyDays: number;
  };
}

interface FsrsReviewDeckProps {
  domain: 'faculdade' | 'enem' | 'ingles';
  defaultSubject: string;
}

function formatDaysLabel(days: number): string {
  if (!Number.isFinite(days) || days <= 0) return 'Hoje';
  if (days === 1) return '1 dia';
  return `${days} dias`;
}

export function FsrsReviewDeck({ domain, defaultSubject }: FsrsReviewDeckProps) {
  const reduced = useReducedMotion();
  const [cards, setCards] = useState<FsrsCardItem[]>([]);
  const [dueCount, setDueCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [offlinePending, setOfflinePending] = useState(0);

  // Quick add card
  const [adding, setAdding] = useState(false);
  const [frontDraft, setFrontDraft] = useState('');
  const [backDraft, setBackDraft] = useState('');
  const [subjectDraft, setSubjectDraft] = useState(defaultSubject);

  const loadCards = useCallback(async () => {
    setLoading(true);
    try {
      await flushOfflineFsrsQueue();
      setOfflinePending(readPendingFsrsQueue().length);
      const res = await fetch(`/api/educacao/fsrs?domain=${encodeURIComponent(domain)}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { ok?: boolean; cards?: FsrsCardItem[]; dueCount?: number };
      if (data.ok && Array.isArray(data.cards)) {
        setCards(data.cards);
        setDueCount(data.dueCount ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [domain]);

  useEffect(() => {
    void loadCards();
    const onOnline = () => {
      void flushOfflineFsrsQueue().then((n) => {
        setOfflinePending(readPendingFsrsQueue().length);
        if (n > 0) void loadCards();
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

    // Optimistic advance
    const ratedCard = currentCard;
    setFlipped(false);
    setCards((prev) => prev.slice(1));
    setDueCount((c) => Math.max(0, c - 1));

    try {
      const res = await fetch('/api/educacao/fsrs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'review', cardId: ratedCard.id, rating }),
      });
      if (!res.ok) throw new Error('offline');
      await loadCards();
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

  const handleCreateCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!frontDraft.trim() || !backDraft.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/educacao/fsrs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          domain,
          subject: subjectDraft.trim() || defaultSubject,
          front: frontDraft.trim(),
          back: backDraft.trim(),
        }),
      });
      if (res.ok) {
        playFeedback('action');
        setFrontDraft('');
        setBackDraft('');
        setAdding(false);
        await loadCards();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label="Revisão Espaçada FSRS"
      className="rounded-2xl bg-surface dark:bg-[#101419] border border-border/75 dark:border-white/[0.08] p-4 sm:p-5 shadow-calm space-y-4"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-[#94DFC8]/15 border border-[#94DFC8]/30 flex items-center justify-center">
            <span className="material-symbols-outlined text-[18px] text-[#2E7D6A] dark:text-[#94DFC8]">style</span>
          </span>
          <div>
            <h3 className="text-[14.5px] font-semibold text-text-primary">Revisão Espaçada · FSRS</h3>
            <div className="flex items-center gap-2 text-[11px] font-mono text-text-muted">
              <span>{dueCount} para revisar agora</span>
              <span>·</span>
              <span>{cards.length} no baralho</span>
              {offlinePending > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-[#F2CFA0]/15 text-[#9E6F32] dark:text-[#F2CFA0]">
                  {offlinePending} offline
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="px-3 py-1.5 rounded-xl bg-surface-secondary dark:bg-white/[0.06] border border-border/70 hover:border-[#94DFC8]/60 text-[12px] font-semibold text-text-primary transition-colors"
        >
          {adding ? 'Fechar' : '+ Novo cartão'}
        </button>
      </div>

      <AnimatePresence>
        {adding && (
          <motion.form
            initial={reduced ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={reduced ? undefined : { opacity: 0, height: 0 }}
            onSubmit={handleCreateCard}
            className="overflow-hidden rounded-xl bg-surface-secondary/50 border border-border/60 p-3.5 space-y-2.5"
          >
            <input
              type="text"
              value={subjectDraft}
              onChange={(e) => setSubjectDraft(e.target.value)}
              placeholder="Disciplina / Tema"
              className="w-full px-3 py-1.5 rounded-lg bg-surface border border-border/70 text-[12px] text-text-primary"
            />
            <input
              type="text"
              value={frontDraft}
              onChange={(e) => setFrontDraft(e.target.value)}
              placeholder="Pergunta (frente do cartão)"
              required
              className="w-full px-3 py-2 rounded-lg bg-surface border border-border/70 text-[12.5px] text-text-primary"
            />
            <textarea
              value={backDraft}
              onChange={(e) => setBackDraft(e.target.value)}
              placeholder="Resposta clara (verso do cartão)"
              rows={2}
              required
              className="w-full px-3 py-2 rounded-lg bg-surface border border-border/70 text-[12.5px] text-text-primary resize-none"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-1.5 rounded-lg bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold"
              >
                Salvar cartão
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {loading ? (
        <div className="h-28 rounded-xl bg-surface-secondary/50 animate-pulse" />
      ) : !currentCard ? (
        <div className="rounded-xl bg-surface-secondary/35 border border-border/50 p-5 text-center text-[12.5px] text-text-secondary">
          Nenhum cartão nesta trilha ainda. Clique em <strong>+ Novo cartão</strong> para criar seu primeiro.
        </div>
      ) : (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              playFeedback('press');
              setFlipped((f) => !f);
            }}
            className="w-full text-left rounded-2xl p-5 bg-surface-secondary/45 dark:bg-[#141A21] border border-border/65 dark:border-white/[0.08] hover:border-[#94DFC8]/50 transition-colors space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono text-text-muted">
              <span className="px-2 py-0.5 rounded-md bg-[#9ACBF5]/15 text-[#3B74A6] dark:text-[#9ACBF5]">
                {currentCard.subject}
              </span>
              <span>{flipped ? 'Verso · toque para voltar' : 'Toque para ver a resposta'}</span>
            </div>

            <div className="text-[14.5px] font-semibold text-text-primary leading-snug">
              {currentCard.front}
            </div>

            {flipped && (
              <motion.div
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="pt-3 mt-2 border-t border-border/60 text-[13px] text-text-secondary leading-relaxed"
              >
                {currentCard.back}
              </motion.div>
            )}
          </button>

          {flipped && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleRate('again')}
                className="py-2 px-3 rounded-xl bg-[#F0A8B0]/15 border border-[#F0A8B0]/35 text-[#B95C68] dark:text-[#F0A8B0] text-[12px] font-semibold flex flex-col items-center"
              >
                <span>Errei</span>
                <span className="text-[10px] font-mono opacity-80">
                  {formatDaysLabel(currentCard.intervals?.againDays ?? 0)}
                </span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleRate('hard')}
                className="py-2 px-3 rounded-xl bg-[#F2CFA0]/15 border border-[#F2CFA0]/35 text-[#9E6F32] dark:text-[#F2CFA0] text-[12px] font-semibold flex flex-col items-center"
              >
                <span>Difícil</span>
                <span className="text-[10px] font-mono opacity-80">
                  {formatDaysLabel(currentCard.intervals?.hardDays ?? 1)}
                </span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleRate('good')}
                className="py-2 px-3 rounded-xl bg-[#94DFC8]/18 border border-[#94DFC8]/40 text-[#2E7D6A] dark:text-[#94DFC8] text-[12px] font-semibold flex flex-col items-center"
              >
                <span>Bom</span>
                <span className="text-[10px] font-mono opacity-80">
                  {formatDaysLabel(currentCard.intervals?.goodDays ?? 3)}
                </span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleRate('easy')}
                className="py-2 px-3 rounded-xl bg-[#9ACBF5]/15 border border-[#9ACBF5]/35 text-[#3B74A6] dark:text-[#9ACBF5] text-[12px] font-semibold flex flex-col items-center"
              >
                <span>Fácil</span>
                <span className="text-[10px] font-mono opacity-80">
                  {formatDaysLabel(currentCard.intervals?.easyDays ?? 6)}
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
