'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useEducationPanel } from '@/context/EducationPanelContext';
import { useMedusaChat } from '@/context/MedusaChatContext';
import { useEscapeKey } from '@/lib/useEscapeKey';
import { TRACK_DEFINITIONS } from './educationFixtures';
import { playFeedback } from '@/lib/audioFeedback';

const REVISION_STORAGE_KEY = 'medusa_revisions_completed_v1';

interface SavedRevisionRecord {
  itemId: string;
  title: string;
  score: number;
  total: number;
  reinforcedCards: string[];
  reviewedAt: string;
}

/**
 * Revisão Interativa Real (sem vídeo):
 * - Resumo direto + exemplo prático + pontos marcados na aula
 * - Flashcards interativos (virar + marcar "Domino" / "Reforçar")
 * - Quiz prático com feedback imediato e pontuação salva no histórico
 * - Conexão direta com a Medusa IA para aprofundar os pontos marcados
 */
export function LessonReviewModal() {
  const { reviewModalItem, closeReviewModal, currentTrack } = useEducationPanel();
  const { openChat } = useMedusaChat();
  useEscapeKey(Boolean(reviewModalItem), closeReviewModal);

  const [tab, setTab] = useState<'resumo' | 'flashcards' | 'quiz'>('resumo');
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [cardRatings, setCardRatings] = useState<Record<number, 'good' | 'reinforce'>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
  const [savedRevision, setSavedRevision] = useState<SavedRevisionRecord | null>(null);
  const [savedBookmarks, setSavedBookmarks] = useState<string[]>([]);

  const trackDef = TRACK_DEFINITIONS[currentTrack];

  // Reset de estado sempre que abrir outro item de revisão
  useEffect(() => {
    if (!reviewModalItem) return;
    setTab('resumo');
    setCardIndex(0);
    setCardFlipped(false);
    setCardRatings({});
    setQuizAnswers({});

    try {
      const revRaw = localStorage.getItem(REVISION_STORAGE_KEY);
      if (revRaw) {
        const list = JSON.parse(revRaw) as SavedRevisionRecord[];
        const found = Array.isArray(list) ? list.find((r) => r.itemId === reviewModalItem.id) : null;
        setSavedRevision(found || null);
      } else {
        setSavedRevision(null);
      }

      const bmRaw = localStorage.getItem('medusa_study_bookmarks_v1');
      if (bmRaw) {
        const bmList = JSON.parse(bmRaw) as Array<{ label?: string }>;
        setSavedBookmarks(
          Array.isArray(bmList)
            ? bmList
                .map((b) => b.label)
                .filter((x): x is string => Boolean(x))
                .slice(0, 4)
            : [],
        );
      }
    } catch {}
  }, [reviewModalItem]);

  const flashcards = useMemo(() => {
    const fromSummary = trackDef.summaryPoints.map((p) => ({
      front: p.title,
      back: p.text,
    }));
    const fromVocab = (trackDef.vocabulary || []).slice(0, 3).map((v) => ({
      front: `${v.term} — o que significa e como usar?`,
      back: `${v.translation}. Exemplo: "${v.example}"`,
    }));
    return fromVocab.length > 0 ? [...fromSummary, ...fromVocab] : fromSummary;
  }, [trackDef]);

  const quizQuestions = useMemo(() => trackDef.exerciseQuestions.slice(0, 4), [trackDef]);

  const answeredCount = Object.keys(quizAnswers).length;
  const correctCount = quizQuestions.filter((q) => quizAnswers[q.id] === q.correctOptionId).length;
  const quizFinished = quizQuestions.length > 0 && answeredCount === quizQuestions.length;

  useEffect(() => {
    if (!quizFinished || !reviewModalItem) return;
    const reinforced = Object.entries(cardRatings)
      .filter(([, rating]) => rating === 'reinforce')
      .map(([idx]) => flashcards[Number(idx)]?.front)
      .filter((x): x is string => Boolean(x));

    const record: SavedRevisionRecord = {
      itemId: reviewModalItem.id,
      title: reviewModalItem.title,
      score: correctCount,
      total: quizQuestions.length,
      reinforcedCards: reinforced,
      reviewedAt: new Date().toLocaleDateString('pt-BR'),
    };
    setSavedRevision(record);
    try {
      const raw = localStorage.getItem(REVISION_STORAGE_KEY);
      const prev: SavedRevisionRecord[] = raw ? JSON.parse(raw) : [];
      const next = [record, ...prev.filter((r) => r.itemId !== record.itemId)].slice(0, 30);
      localStorage.setItem(REVISION_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }, [quizFinished, reviewModalItem, correctCount, quizQuestions.length, cardRatings, flashcards]);

  if (!reviewModalItem || typeof document === 'undefined') return null;

  const activeCard = flashcards[cardIndex];
  const exampleBlock = trackDef.writtenLesson?.blocks.find(
    (b) => b.type === 'example' || b.type === 'application',
  );
  const formulaBlock = trackDef.writtenLesson?.blocks.find((b) => b.type === 'formula');

  const handleOpenInAI = () => {
    const toReinforce = Object.entries(cardRatings)
      .filter(([, r]) => r === 'reinforce')
      .map(([idx]) => flashcards[Number(idx)]?.front)
      .filter(Boolean);
    const missedQuestions = quizQuestions
      .filter((q) => quizAnswers[q.id] && quizAnswers[q.id] !== q.correctOptionId)
      .map((q) => q.topic);

    closeReviewModal();
    openChat({
      prompt: `Quero revisar "${reviewModalItem.title}" (${reviewModalItem.subtitle}) com foco prático.${
        toReinforce.length > 0 ? `\nFlashcards que marquei para reforçar: ${toReinforce.join('; ')}.` : ''
      }${missedQuestions.length > 0 ? `\nTópicos que errei no quiz agora: ${missedQuestions.join('; ')}.` : ''}\nMe passe 2 exemplos rápidos aplicados ao dia a dia e 2 perguntas novas para eu testar.`,
      autoSend: true,
    });
  };

  return createPortal(
    <div
      id="lesson-review-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Revisão interativa da aula"
      className="modal-backdrop-enter fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-5 bg-black/55 backdrop-blur-sm"
      onClick={closeReviewModal}
    >
      <div
        id="lesson-review-modal"
        onClick={(e) => e.stopPropagation()}
        className="modal-pop-enter w-full max-w-2xl max-h-[88vh] bg-surface rounded-2xl border border-border/80 shadow-island flex flex-col overflow-hidden"
      >
        {/* Cabeçalho */}
        <div className="p-5 pb-3.5 border-b border-border/60 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-medusa-primary/20 border border-medusa-primary/40 flex items-center justify-center text-[#18534B] dark:text-[#71DBD2] flex-shrink-0">
              <span className="material-symbols-outlined text-[19px]">bolt</span>
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-mono uppercase tracking-wider text-medusa-primary font-semibold">
                  Revisão Rápida · {reviewModalItem.subtitle}
                </span>
                {savedRevision && (
                  <span className="text-[10px] font-mono px-2 py-0.2 rounded-full bg-medusa-support/15 text-[#1B502C] dark:text-medusa-support border border-medusa-support/35">
                    Último quiz: {savedRevision.score}/{savedRevision.total} ({savedRevision.reviewedAt})
                  </span>
                )}
              </div>
              <h3 className="text-[16px] font-bold text-text-primary tracking-tight leading-snug mt-0.5">
                {reviewModalItem.title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            id="btn-close-review-modal"
            onClick={closeReviewModal}
            aria-label="Fechar"
            className="btn-interactive p-1.5 rounded-full text-text-muted hover:text-text-primary hover:bg-surface-secondary flex-shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Navegação da Revisão (3 abas diretas, sem vídeo) */}
        <div className="px-5 pt-3 pb-2 shrink-0">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-surface-secondary/70 border border-border/60">
            {(
              [
                { id: 'resumo', label: 'Resumo & Exemplo', icon: 'auto_stories' },
                { id: 'flashcards', label: `Flashcards (${flashcards.length})`, icon: 'style' },
                { id: 'quiz', label: `Quiz (${answeredCount}/${quizQuestions.length})`, icon: 'quiz' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  playFeedback('navigation');
                  setTab(t.id);
                }}
                className={`py-1.5 px-2 rounded-lg text-[12px] font-medium transition-colors duration-150 border flex items-center justify-center gap-1.5 ${
                  tab === t.id
                    ? 'bg-surface text-text-primary font-semibold shadow-subtle border-border/60'
                    : 'border-transparent text-text-muted hover:text-text-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]">{t.icon}</span>
                <span className="truncate">{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Corpo rolável */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-4">
          {/* ABA 1: RESUMO DIRETO & EXEMPLO */}
          {tab === 'resumo' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {trackDef.summaryPoints.map((pt) => (
                  <div
                    key={pt.id}
                    className="p-3.5 rounded-xl bg-surface-secondary/55 border border-border/60 flex flex-col gap-1.5"
                  >
                    <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-text-primary">
                      <span className="material-symbols-outlined text-[16px] text-medusa-primary">
                        {pt.icon}
                      </span>
                      <span>{pt.title}</span>
                    </div>
                    <p className="text-[12px] text-text-secondary leading-relaxed">{pt.text}</p>
                  </div>
                ))}
              </div>

              {formulaBlock?.formula && (
                <div className="p-4 rounded-xl bg-medusa-primary/10 border border-medusa-primary/35 flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-medusa-primary font-bold">
                    {formulaBlock.title}
                  </span>
                  <div className="text-[15px] font-mono font-bold text-text-primary">
                    {formulaBlock.formula}
                  </div>
                  {formulaBlock.formulaLabel && (
                    <span className="text-[11.5px] text-text-secondary">{formulaBlock.formulaLabel}</span>
                  )}
                </div>
              )}

              {exampleBlock && (
                <div className="p-4 rounded-xl bg-surface-secondary/45 border border-border/60 space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted font-bold">
                    Exemplo Prático · {exampleBlock.title}
                  </span>
                  <p className="text-[12.5px] text-text-secondary leading-relaxed">{exampleBlock.body}</p>
                </div>
              )}

              {savedBookmarks.length > 0 && (
                <div className="p-3.5 rounded-xl bg-surface-secondary/40 border border-border/50 space-y-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-medusa-primary font-bold">
                    Pontos que você marcou nas aulas
                  </span>
                  <ul className="list-disc pl-4 space-y-1 text-[12px] text-text-secondary">
                    {savedBookmarks.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          {/* ABA 2: FLASHCARDS INTERATIVOS */}
          {tab === 'flashcards' && activeCard && (
            <div className="flex flex-col items-center gap-4 py-2">
              <div className="w-full flex items-center justify-between text-[11px] font-mono text-text-muted">
                <span>
                  Card {cardIndex + 1} de {flashcards.length}
                </span>
                <span>Clique no cartão para virar</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  playFeedback('toggle');
                  setCardFlipped((f) => !f);
                }}
                className={`w-full min-h-[190px] p-6 rounded-2xl border text-left transition-colors duration-150 flex flex-col justify-between gap-4 ${
                  cardFlipped
                    ? 'bg-medusa-primary/12 border-medusa-primary/50'
                    : 'bg-surface-secondary/65 border-border/70 hover:border-medusa-primary/45'
                }`}
              >
                <span className="text-[10px] font-mono uppercase tracking-wider text-medusa-primary font-semibold">
                  {cardFlipped ? 'Resposta / Conceito' : 'Pergunta / Tópico'}
                </span>
                <p className="text-[15px] font-semibold text-text-primary leading-relaxed">
                  {cardFlipped ? activeCard.back : activeCard.front}
                </p>
                <span className="text-[11px] font-mono text-text-muted">
                  {cardFlipped ? 'Toque para voltar à frente' : 'Toque para revelar a resposta'}
                </span>
              </button>

              <div className="w-full flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCardFlipped(false);
                      setCardIndex((i) => (i > 0 ? i - 1 : flashcards.length - 1));
                    }}
                    className="px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] text-text-secondary hover:text-text-primary"
                  >
                    ← Anterior
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCardFlipped(false);
                      setCardIndex((i) => (i + 1) % flashcards.length);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] text-text-secondary hover:text-text-primary"
                  >
                    Próximo →
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playFeedback('press');
                      setCardRatings((prev) => ({ ...prev, [cardIndex]: 'reinforce' }));
                      setCardFlipped(false);
                      setCardIndex((i) => (i + 1) % flashcards.length);
                    }}
                    className={`px-3 py-1.5 rounded-xl border text-[12px] font-medium ${
                      cardRatings[cardIndex] === 'reinforce'
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                        : 'bg-surface border-border/70 text-text-secondary hover:border-amber-500/50'
                    }`}
                  >
                    Reforçar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playFeedback('success');
                      setCardRatings((prev) => ({ ...prev, [cardIndex]: 'good' }));
                      setCardFlipped(false);
                      setCardIndex((i) => (i + 1) % flashcards.length);
                    }}
                    className={`px-3 py-1.5 rounded-xl border text-[12px] font-semibold ${
                      cardRatings[cardIndex] === 'good'
                        ? 'bg-medusa-support/25 border-medusa-support text-[#1B502C] dark:text-medusa-support'
                        : 'bg-medusa-primary/15 border-medusa-primary/45 text-text-primary hover:bg-medusa-primary/25'
                    }`}
                  >
                    Domino ✓
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ABA 3: QUIZ PRÁTICO */}
          {tab === 'quiz' && (
            <div className="space-y-4">
              {quizFinished && (
                <div className="p-3.5 rounded-xl bg-medusa-support/15 border border-medusa-support/45 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[13px] font-bold text-text-primary">
                      Revisão concluída: {correctCount}/{quizQuestions.length} acertos ({Math.round((correctCount / quizQuestions.length) * 100)}%)
                    </div>
                    <p className="text-[11.5px] text-text-secondary">
                      Resultado salvo no seu histórico de revisões.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuizAnswers({})}
                    className="px-3 py-1 rounded-lg bg-surface border border-border/70 text-[11.5px] font-medium text-text-primary"
                  >
                    Refazer
                  </button>
                </div>
              )}

              {quizQuestions.map((q, idx) => {
                const chosen = quizAnswers[q.id];
                const isCorrect = chosen === q.correctOptionId;
                return (
                  <div
                    key={q.id}
                    className="p-4 rounded-xl bg-surface-secondary/50 border border-border/60 space-y-2.5"
                  >
                    <div className="text-[10px] font-mono uppercase tracking-wider text-medusa-primary font-semibold">
                      Questão {idx + 1} · {q.topic}
                    </div>
                    <p className="text-[13px] font-medium text-text-primary leading-relaxed">{q.question}</p>
                    <div className="space-y-1.5">
                      {q.options.map((opt) => {
                        const selected = chosen === opt.id;
                        const rightOption = opt.id === q.correctOptionId;
                        let style =
                          'bg-surface border-border/70 text-text-secondary hover:border-medusa-primary/50 hover:text-text-primary';
                        if (chosen) {
                          if (rightOption) {
                            style = 'bg-medusa-support/15 border-medusa-support text-text-primary font-medium';
                          } else if (selected) {
                            style = 'bg-rose-500/15 border-rose-500/60 text-text-primary';
                          } else {
                            style = 'bg-surface/50 border-border/40 text-text-muted opacity-70';
                          }
                        }
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={Boolean(chosen)}
                            onClick={() => {
                              setQuizAnswers((prev) => ({ ...prev, [q.id]: opt.id }));
                              playFeedback(opt.id === q.correctOptionId ? 'learning_correct' : 'learning_error');
                            }}
                            className={`w-full text-left p-2.5 rounded-xl border text-[12px] transition-colors flex items-start gap-2 ${style}`}
                          >
                            <span className="font-mono font-bold text-medusa-primary shrink-0">{opt.letter})</span>
                            <span>{opt.text}</span>
                          </button>
                        );
                      })}
                    </div>
                    {chosen && (
                      <div
                        className={`p-2.5 rounded-lg text-[11.5px] leading-relaxed border ${
                          isCorrect
                            ? 'bg-medusa-support/10 border-medusa-support/35 text-text-secondary'
                            : 'bg-amber-500/10 border-amber-500/35 text-text-secondary'
                        }`}
                      >
                        <strong className="text-text-primary">{isCorrect ? 'Correto: ' : 'Atenção: '}</strong>
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Rodapé */}
        <div className="p-4 border-t border-border/60 flex items-center justify-between gap-2 flex-wrap shrink-0 bg-surface-secondary/30">
          <button
            type="button"
            onClick={handleOpenInAI}
            className="px-3.5 py-2 rounded-full bg-medusa-primary/15 border border-medusa-primary/45 text-[12px] font-semibold text-text-primary hover:bg-medusa-primary/25 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[15px] text-medusa-primary">auto_awesome</span>
            <span>Treinar mais com Medusa IA</span>
          </button>

          <button
            type="button"
            id="btn-review-modal-close-action"
            onClick={closeReviewModal}
            className="btn-interactive bg-medusa-primary hover:opacity-95 text-[#1C2420] px-5 py-2 rounded-full text-[12.5px] font-semibold transition-opacity"
          >
            Concluir Revisão
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
