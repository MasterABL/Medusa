'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useEducationPanel } from '@/context/EducationPanelContext';
import { useMedusaChat } from '@/context/MedusaChatContext';
import { useShell } from '@/context/ShellContext';
import { useEscapeKey } from '@/lib/useEscapeKey';
import { TRACK_DEFINITIONS } from './educationFixtures';
import { getRealModuleLesson } from './admRealLessons';
import { markModuleDeadlineDone } from './studyDeadlines';
import { playFeedback } from '@/lib/audioFeedback';
import {
  evaluateMasteryVerification,
  inferDomainFromModuleId,
  recordErrorFlashcard,
} from '@/lib/education/autoFlashcards';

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
 * Experiência de Revisão em Tela Cheia (~30 min: 15 min Guia + Flashcards / 15 min Exercícios):
 * - Ocupa a tela inteira (igual ao Modo Aula, nunca uma janelinha apertada!)
 * - Puxa o conteúdo real exato do módulo clicado (PDFs reais da Cruzeiro do Sul)
 * - NÃO mostra lista de pontos marcados na tela: envia esses pontos SILENCIOSAMENTE para a Medusa IA
 * - Marca o prazo da revisão como concluído ao finalizar e reage na Dynamic Island!
 */
export function LessonReviewModal() {
  const { reviewModalItem, closeReviewModal, currentTrack } = useEducationPanel();
  const { openChat } = useMedusaChat();
  const { triggerIslandNotification } = useShell();
  useEscapeKey(Boolean(reviewModalItem), closeReviewModal);

  const [stage, setStage] = useState<'guia' | 'exercicios'>('guia');
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [cardRatings, setCardRatings] = useState<Record<number, 'good' | 'reinforce'>>({});
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
  const [masteryCheckOpen, setMasteryCheckOpen] = useState(false);
  const [masteryStep, setMasteryStep] = useState(0);
  const [masteryAnswers, setMasteryAnswers] = useState<Record<number, string>>({});
  const [masteryConfirmed, setMasteryConfirmed] = useState<boolean | null>(null);
  const [extraQuestions, setExtraQuestions] = useState<typeof trackDef.exerciseQuestions>([]);
  const [questionDifficulty, setQuestionDifficulty] = useState<'facil' | 'medio' | 'dificil'>('medio');
  const [generatingQuestions, setGeneratingQuestions] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [savedRevision, setSavedRevision] = useState<SavedRevisionRecord | null>(null);
  const [silentBookmarks, setSilentBookmarks] = useState<string[]>([]);

  const DIFFICULTY_PRESETS = {
    facil: { label: 'Fácil', count: 3 },
    medio: { label: 'Médio', count: 5 },
    dificil: { label: 'Difícil', count: 7 },
  } as const;

  const trackDef = TRACK_DEFINITIONS[currentTrack];
  const realModule = getRealModuleLesson(reviewModalItem?.id);

  useEffect(() => {
    if (!reviewModalItem) return;
    setStage('guia');
    setCardIndex(0);
    setCardFlipped(false);
    setCardRatings({});
    setQuizIndex(0);
    setQuizAnswers({});
    setMasteryCheckOpen(false);
    setMasteryStep(0);
    setMasteryAnswers({});
    setMasteryConfirmed(null);
    setExtraQuestions([]);
    setGenerationError(null);

    try {
      const revRaw = localStorage.getItem(REVISION_STORAGE_KEY);
      if (revRaw) {
        const list = JSON.parse(revRaw) as SavedRevisionRecord[];
        const found = Array.isArray(list) ? list.find((r) => r.itemId === reviewModalItem.id) : null;
        setSavedRevision(found || null);
      } else {
        setSavedRevision(null);
      }

      // Pontos marcados na aula são lidos SILENCIOSAMENTE apenas como insumo para a Medusa IA
      const bmRaw = localStorage.getItem('medusa_study_bookmarks_v1');
      if (bmRaw) {
        const bmList = JSON.parse(bmRaw) as Array<{ label?: string }>;
        setSilentBookmarks(
          Array.isArray(bmList)
            ? bmList
                .map((b) => b.label)
                .filter((x): x is string => Boolean(x))
                .slice(0, 6)
            : [],
        );
      }
    } catch {}
  }, [reviewModalItem]);

  const summaryPoints = useMemo(
    () => (realModule ? realModule.summaryPoints : trackDef.summaryPoints),
    [realModule, trackDef.summaryPoints],
  );

  const writtenBlocks = useMemo(
    () => (realModule ? realModule.writtenLesson.blocks : trackDef.writtenLesson?.blocks || []),
    [realModule, trackDef.writtenLesson],
  );

  const flashcards = useMemo(() => {
    if (realModule && realModule.flashcards.length > 0) return realModule.flashcards;
    const fromSummary = trackDef.summaryPoints.map((p) => ({ front: p.title, back: p.text }));
    const fromVocab = (trackDef.vocabulary || []).slice(0, 3).map((v) => ({
      front: `${v.term} — o que significa e como usar?`,
      back: `${v.translation}. Exemplo: "${v.example}"`,
    }));
    return fromVocab.length > 0 ? [...fromSummary, ...fromVocab] : fromSummary;
  }, [realModule, trackDef]);

  const baseQuizQuestions = useMemo(
    () => (realModule ? realModule.exercises : trackDef.exerciseQuestions),
    [realModule, trackDef.exerciseQuestions],
  );

  const quizQuestions = useMemo(
    () => [...baseQuizQuestions, ...extraQuestions],
    [baseQuizQuestions, extraQuestions],
  );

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
    markModuleDeadlineDone(reviewModalItem.id);
    playFeedback('completion');
    triggerIslandNotification({
      title: 'Revisão concluída',
      desc: `${reviewModalItem.title.slice(0, 34)} · ${correctCount}/${quizQuestions.length}`,
      badge: `${Math.round((correctCount / quizQuestions.length) * 100)}%`,
      state: 'success',
      durationMs: 5500,
    });
    try {
      const raw = localStorage.getItem(REVISION_STORAGE_KEY);
      const prev: SavedRevisionRecord[] = raw ? JSON.parse(raw) : [];
      const next = [record, ...prev.filter((r) => r.itemId !== record.itemId)].slice(0, 30);
      localStorage.setItem(REVISION_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }, [quizFinished, reviewModalItem, correctCount, quizQuestions.length, cardRatings, flashcards, triggerIslandNotification]);

  if (!reviewModalItem || typeof document === 'undefined') return null;

  const activeCard = flashcards[cardIndex];
  const silentBookmarkContext =
    silentBookmarks.length > 0
      ? `Pontos marcados pelo aluno anteriormente nas aulas (use internamente para direcionar exemplos/questões, sem listar mecanicamente): ${silentBookmarks.join(' | ')}`
      : undefined;

  const handleAskAIQuestions = async () => {
    if (generatingQuestions || !reviewModalItem) return;
    setGeneratingQuestions(true);
    setGenerationError(null);

    const preset = DIFFICULTY_PRESETS[questionDifficulty];
    const toReinforce = Object.entries(cardRatings)
      .filter(([, r]) => r === 'reinforce')
      .map(([idx]) => flashcards[Number(idx)]?.front)
      .filter(Boolean);
    const missed = quizQuestions
      .filter((q) => quizAnswers[q.id] && quizAnswers[q.id] !== q.correctOptionId)
      .map((q) => q.topic);

    const prompt = `Gere EXATAMENTE ${preset.count} questões inéditas de múltipla escolha de nível ${preset.label} sobre "${reviewModalItem.title}" em português do Brasil.
REGRAS OBRIGATÓRIAS:
1) Retorne APENAS um array JSON válido (sem markdown, sem texto antes ou depois).
2) Cada item deve ter: {"topic":"string curta","question":"enunciado claro","options":[{"id":"a","label":"..."},{"id":"b","label":"..."},{"id":"c","label":"..."},{"id":"d","label":"..."}],"correctOptionId":"a|b|c|d","explanation":"gabarito comentado curto"}.
3) ANTI-VIÉS: TODAS as 4 alternativas devem ter tamanhos parecidos (entre 45 e 95 caracteres cada). NUNCA deixe a alternativa correta sistematicamente mais longa ou mais detalhada que as incorretas. Varie a letra correta entre a, b, c e d.
${toReinforce.length > 0 ? `Foque nos conceitos para reforçar: ${toReinforce.join('; ')}.` : ''}
${missed.length > 0 ? `Reforce os temas que o aluno errou antes: ${missed.join('; ')}.` : ''}`;

    try {
      const res = await fetch('/api/ia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'auto',
          prompt,
          context: silentBookmarkContext,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; text?: string; error?: string };
      if (!res.ok || !data.ok || !data.text) {
        throw new Error(data.error || 'A IA não conseguiu gerar perguntas agora.');
      }

      const raw = data.text.trim();
      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      if (!jsonMatch) throw new Error('Resposta fora do formato de questões.');
      const parsed = JSON.parse(jsonMatch[0]) as Array<{
        topic?: string;
        question?: string;
        options?: Array<{ id?: string; letter?: string; label?: string; text?: string }>;
        correctOptionId?: string;
        explanation?: string;
        confusionDiagnosis?: string;
      }>;

      const baseId = 900 + extraQuestions.length * 20;
      const letters = ['A', 'B', 'C', 'D'] as const;
      const valid = (Array.isArray(parsed) ? parsed : [])
        .filter((q) => q?.question && Array.isArray(q.options) && q.options.length >= 2 && q.correctOptionId)
        .map((q, i) => ({
          id: baseId + i + 1,
          topic: String(q.topic || `${preset.label} · IA`).slice(0, 60),
          question: String(q.question),
          options: q.options!.slice(0, 4).map((o, oi) => ({
            id: String(o.id || letters[oi].toLowerCase()),
            letter: letters[oi],
            text: String(o.text || o.label || ''),
          })),
          correctOptionId: String(q.correctOptionId),
          explanation: String(q.explanation || 'Confira o conceito-chave da aula.'),
          confusionDiagnosis: String(
            q.confusionDiagnosis || 'Reveja a diferença entre os conceitos centrais desta unidade.',
          ),
        }));

      if (valid.length === 0) throw new Error('Nenhuma questão válida retornada.');

      setExtraQuestions((prev) => [...prev, ...valid]);
      playFeedback('success');
      triggerIslandNotification({
        title: `+${valid.length} perguntas adicionadas`,
        desc: `Nível ${preset.label} · integradas nesta mesma tela`,
        state: 'success',
        durationMs: 4000,
      });
    } catch (err) {
      setGenerationError(err instanceof Error ? err.message : 'Falha ao gerar novas perguntas.');
      playFeedback('error');
    } finally {
      setGeneratingQuestions(false);
    }
  };

  return createPortal(
    <div
      id="lesson-review-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Revisão completa em tela cheia"
      className="fixed inset-0 z-[80] bg-background text-text-primary flex flex-col overflow-hidden animate-in fade-in duration-150"
    >
      {/* Topo Fixo Full-Screen */}
      <header className="border-b border-border/70 bg-surface/95 backdrop-blur-md px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-medusa-primary/20 border border-medusa-primary/40 flex items-center justify-center text-[#18534B] dark:text-[#71DBD2] shrink-0">
            <span className="material-symbols-outlined text-[20px]">bolt</span>
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10.5px] font-mono uppercase tracking-wider text-medusa-primary font-semibold">
                Sessão de Revisão (~30 min) · {reviewModalItem.subtitle}
              </span>
              {savedRevision && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-medusa-support/15 text-[#1B502C] dark:text-medusa-support border border-medusa-support/35">
                  Último resultado: {savedRevision.score}/{savedRevision.total} ({savedRevision.reviewedAt})
                </span>
              )}
            </div>
            <h1 className="text-[16px] sm:text-[18px] font-bold text-text-primary tracking-tight truncate">
              {reviewModalItem.title}
            </h1>
            {realModule?.sourceVerification && (
              <p className="text-[10.5px] font-mono text-text-muted truncate">
                {realModule.sourceVerification}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleAskAIQuestions}
            className="hidden sm:flex px-3.5 py-1.5 rounded-full bg-medusa-primary/15 border border-medusa-primary/45 text-[12px] font-semibold text-text-primary hover:bg-medusa-primary/25 items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[15px] text-medusa-primary">auto_awesome</span>
            <span>+3 questões com IA</span>
          </button>
          <button
            type="button"
            id="btn-close-review-modal"
            onClick={closeReviewModal}
            className="px-3.5 py-1.5 rounded-full bg-surface-secondary border border-border/70 hover:border-border text-[12px] font-medium text-text-secondary hover:text-text-primary flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
            <span>Sair</span>
          </button>
        </div>
      </header>

      {/* Navegação das 2 Etapas (15 min + 15 min) */}
      <div className="border-b border-border/60 bg-surface-secondary/35 px-4 sm:px-8 py-2.5 shrink-0">
        <div className="max-w-5xl mx-auto grid grid-cols-2 gap-2 p-1 rounded-2xl bg-surface border border-border/70">
          <button
            type="button"
            onClick={() => {
              playFeedback('navigation');
              setStage('guia');
            }}
            className={`py-2 px-3 rounded-xl text-[12.5px] font-semibold transition-colors duration-150 border flex items-center justify-center gap-2 ${
              stage === 'guia'
                ? 'bg-medusa-primary/15 text-text-primary border-medusa-primary/45'
                : 'border-transparent text-text-muted hover:text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[16px] text-medusa-primary">menu_book</span>
            <span>1. Guia &amp; Flashcards (~15 min)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playFeedback('navigation');
              setStage('exercicios');
            }}
            className={`py-2 px-3 rounded-xl text-[12.5px] font-semibold transition-colors duration-150 border flex items-center justify-center gap-2 ${
              stage === 'exercicios'
                ? 'bg-medusa-primary/15 text-text-primary border-medusa-primary/45'
                : 'border-transparent text-text-muted hover:text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[16px] text-medusa-primary">quiz</span>
            <span>
              2. Bateria de Exercícios ({answeredCount}/{quizQuestions.length} · ~15 min)
            </span>
          </button>
        </div>
      </div>

      {/* Área Principal Ampla (Tela Cheia) */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
        <div className="max-w-5xl mx-auto flex flex-col gap-8 pb-12">
          {/* ================= ETAPA 1: GUIA COMPLETO + ANALOGIA + FLASHCARDS (~15 MIN) ================= */}
          {stage === 'guia' && (
            <>
              {realModule?.simpleAnalogy && (
                <div className="p-5 rounded-2xl bg-medusa-primary/10 border border-medusa-primary/35 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-medusa-primary font-bold">
                    <span className="material-symbols-outlined text-[16px]">lightbulb</span>
                    <span>Ideia Central em Linguagem Simples</span>
                  </div>
                  <p className="text-[14.5px] text-text-primary leading-relaxed">{realModule.simpleAnalogy}</p>
                </div>
              )}

              {/* Pontos-Chave Estruturados */}
              <section className="space-y-3">
                <h2 className="text-[12px] font-mono uppercase tracking-wider text-text-muted font-bold">
                  Mapa Completo dos Conceitos
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {summaryPoints.map((pt) => (
                    <div
                      key={pt.id}
                      className="p-4 rounded-2xl bg-surface border border-border/70 flex flex-col gap-1.5 shadow-subtle"
                    >
                      <div className="flex items-center gap-2 text-[14px] font-bold text-text-primary">
                        <span className="material-symbols-outlined text-[18px] text-medusa-primary">
                          {pt.icon}
                        </span>
                        <span>{pt.title}</span>
                      </div>
                      <p className="text-[13px] text-text-secondary leading-relaxed">{pt.text}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Explicações, Fórmulas e Exemplos Práticos */}
              <section className="space-y-4">
                {writtenBlocks.map((block) => (
                  <div
                    key={block.id}
                    className="p-5 rounded-2xl bg-surface border border-border/70 space-y-2.5"
                  >
                    <h3 className="text-[15px] font-bold text-text-primary">{block.title}</h3>
                    {block.formula && (
                      <div className="p-3.5 rounded-xl bg-medusa-primary/10 border border-medusa-primary/35 font-mono text-[15px] font-bold text-medusa-primary">
                        {block.formula}
                        {block.formulaLabel && (
                          <span className="block text-[11.5px] font-sans font-normal text-text-secondary mt-1">
                            {block.formulaLabel}
                          </span>
                        )}
                      </div>
                    )}
                    <p className="text-[13.5px] text-text-secondary leading-relaxed">{block.body}</p>
                    {block.items && block.items.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        {block.items.map((it) => (
                          <div
                            key={it.label}
                            className="p-3.5 rounded-xl bg-surface-secondary/55 border border-border/60 space-y-1"
                          >
                            <div className="text-[11px] font-mono font-bold uppercase text-medusa-primary">
                              {it.label}
                            </div>
                            <div className="text-[12.5px] text-text-secondary leading-relaxed">{it.text}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </section>

              {realModule?.examTip && (
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/35 space-y-1">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-amber-400 font-bold">
                    Dica de Prova A1 / A2
                  </div>
                  <p className="text-[13.5px] text-text-primary leading-relaxed">{realModule.examTip}</p>
                </div>
              )}

              {/* Flashcards de Fixação Ativa */}
              {activeCard && (
                <section className="p-5 rounded-2xl bg-surface border border-border/70 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10.5px] font-mono uppercase tracking-wider text-medusa-primary font-bold">
                        Flashcards de Memória Ativa
                      </span>
                      <h3 className="text-[15px] font-bold text-text-primary">
                        Teste sua memória antes dos exercícios ({cardIndex + 1}/{flashcards.length})
                      </h3>
                    </div>
                    <span className="text-[11px] font-mono text-text-muted">Clique no cartão para virar</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playFeedback('toggle');
                      setCardFlipped((f) => !f);
                    }}
                    className={`w-full min-h-[170px] p-6 rounded-2xl border text-left transition-colors duration-150 flex flex-col justify-between gap-3 ${
                      cardFlipped
                        ? 'bg-medusa-primary/12 border-medusa-primary/50'
                        : 'bg-surface-secondary/60 border-border/70 hover:border-medusa-primary/45'
                    }`}
                  >
                    <span className="text-[10px] font-mono uppercase tracking-wider text-medusa-primary font-semibold">
                      {cardFlipped ? 'Resposta direta' : 'Pergunta'}
                    </span>
                    <p className="text-[16px] font-semibold text-text-primary leading-relaxed">
                      {cardFlipped ? activeCard.back : activeCard.front}
                    </p>
                    <span className="text-[11px] font-mono text-text-muted">
                      {cardFlipped ? 'Clique para voltar à pergunta' : 'Clique para revelar a resposta'}
                    </span>
                  </button>

                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCardFlipped(false);
                          setCardIndex((i) => (i > 0 ? i - 1 : flashcards.length - 1));
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] text-text-secondary hover:text-text-primary"
                      >
                        ← Anterior
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCardFlipped(false);
                          setCardIndex((i) => (i + 1) % flashcards.length);
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] text-text-secondary hover:text-text-primary"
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
                        className={`px-3.5 py-1.5 rounded-xl border text-[12px] font-medium ${
                          cardRatings[cardIndex] === 'reinforce'
                            ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                            : 'bg-surface border-border/70 text-text-secondary hover:border-amber-500/50'
                        }`}
                      >
                        Preciso reforçar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playFeedback('success');
                          setCardRatings((prev) => ({ ...prev, [cardIndex]: 'good' }));
                          setCardFlipped(false);
                          setCardIndex((i) => (i + 1) % flashcards.length);
                        }}
                        className={`px-3.5 py-1.5 rounded-xl border text-[12px] font-semibold ${
                          cardRatings[cardIndex] === 'good'
                            ? 'bg-medusa-support/25 border-medusa-support text-[#1B502C] dark:text-medusa-support'
                            : 'bg-medusa-primary/15 border-medusa-primary/45 text-text-primary hover:bg-medusa-primary/25'
                        }`}
                      >
                        Domino </button>
                    </div>
                  </div>
                </section>
              )}

              <div className="flex items-center justify-between gap-3 flex-wrap">
                <button
                  type="button"
                  id="btn-already-mastered-check"
                  onClick={() => {
                    playFeedback('action');
                    setMasteryCheckOpen((v) => !v);
                    setMasteryStep(0);
                    setMasteryAnswers({});
                    setMasteryConfirmed(null);
                  }}
                  className="px-4 py-2.5 rounded-full bg-surface-secondary border border-border/70 hover:border-[#94DFC8] text-[12.5px] font-semibold text-text-primary flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px] text-[#2E7D6A] dark:text-[#94DFC8]">verified</span>
                  <span>{masteryConfirmed ? 'Domínio comprovado' : 'Já domino (verificar em 3 perguntas)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playFeedback('navigation');
                    setQuizIndex(0);
                    setStage('exercicios');
                  }}
                  className="px-6 py-3 rounded-full bg-medusa-primary text-[#1C2420] text-[13.5px] font-bold hover:opacity-95 flex items-center gap-2 shadow-subtle"
                >
                  <span>Avançar para os Exercícios (1 por vez)</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              </div>

              {masteryCheckOpen && quizQuestions.length > 0 && (() => {
                const checkQuestions = quizQuestions.slice(0, Math.min(3, quizQuestions.length));
                const currentCheckQ = checkQuestions[masteryStep] || checkQuestions[0];
                const chosenCheck = masteryAnswers[currentCheckQ.id];
                const allCheckAnswered = checkQuestions.every((q) => Boolean(masteryAnswers[q.id]));
                const checkCorrect = checkQuestions.filter((q) => masteryAnswers[q.id] === q.correctOptionId).length;
                const evalResult = allCheckAnswered
                  ? evaluateMasteryVerification(checkCorrect, checkQuestions.length)
                  : null;
                return (
                  <section
                    id="mastery-verification-card"
                    className="p-5 rounded-2xl bg-surface border border-[#94DFC8]/45 space-y-4 shadow-calm"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <span className="text-[10.5px] font-mono uppercase tracking-wider text-[#2E7D6A] dark:text-[#94DFC8] font-bold">
                          Verificação rápida · Pergunta {masteryStep + 1} de {checkQuestions.length}
                        </span>
                        <h3 className="text-[14.5px] font-semibold text-text-primary">
                          Confirme que você já domina este tema
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setMasteryCheckOpen(false)}
                        className="text-[11.5px] text-text-muted hover:text-text-primary"
                      >
                        Fechar
                      </button>
                    </div>

                    {evalResult ? (
                      <div
                        className={`p-4 rounded-xl border space-y-2 ${
                          evalResult.passed
                            ? 'bg-[#94DFC8]/18 border-[#94DFC8]/50'
                            : 'bg-[#F2CFA0]/20 border-[#F2CFA0]/50'
                        }`}
                      >
                        <p className="text-[14px] font-semibold text-text-primary">
                          {evalResult.passed
                            ? `Domínio confirmado (${evalResult.correctCount}/${evalResult.totalCount} acertos)`
                            : `Ainda vale revisar (${evalResult.correctCount}/${evalResult.totalCount} — mínimo ${evalResult.requiredToPass})`}
                        </p>
                        <p className="text-[12.5px] text-text-secondary">
                          {evalResult.passed
                            ? 'Você provou domínio real do conteúdo. Esta aula foi marcada como revisada.'
                            : 'As perguntas erradas já entraram nos seus flashcards automáticos para revisão espaçada.'}
                        </p>
                        {evalResult.passed && (
                          <button
                            type="button"
                            onClick={() => {
                              setMasteryConfirmed(true);
                              if (reviewModalItem?.id) markModuleDeadlineDone(reviewModalItem.id);
                              setMasteryCheckOpen(false);
                              playFeedback('success');
                            }}
                            className="px-4 py-1.5 rounded-full bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold"
                          >
                            Concluir como dominado
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-[14px] font-medium text-text-primary leading-relaxed">
                          {currentCheckQ.question}
                        </p>
                        <div className="space-y-2">
                          {currentCheckQ.options.map((opt) => {
                            const selected = chosenCheck === opt.id;
                            const isRight = opt.id === currentCheckQ.correctOptionId;
                            let cls =
                              'bg-surface-secondary/50 border-border/70 text-text-secondary hover:border-[#94DFC8] hover:text-text-primary';
                            if (chosenCheck) {
                              if (isRight) cls = 'bg-[#94DFC8]/20 border-[#94DFC8] text-text-primary font-medium';
                              else if (selected) cls = 'bg-[#F0A8B0]/20 border-[#F0A8B0] text-text-primary';
                              else cls = 'opacity-50 border-border/40 text-text-muted';
                            }
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                disabled={Boolean(chosenCheck)}
                                onClick={() => {
                                  setMasteryAnswers((prev) => ({ ...prev, [currentCheckQ.id]: opt.id }));
                                  const ok = opt.id === currentCheckQ.correctOptionId;
                                  playFeedback(ok ? 'learning_correct' : 'learning_error');
                                  if (!ok) {
                                    recordErrorFlashcard({
                                      domain: inferDomainFromModuleId(reviewModalItem?.id || currentTrack),
                                      subject: currentCheckQ.topic || reviewModalItem?.title || trackDef.name,
                                      front: currentCheckQ.question,
                                      back: currentCheckQ.explanation,
                                    });
                                  }
                                }}
                                className={`w-full text-left p-3 rounded-xl border text-[13px] transition-colors flex items-start gap-2 ${cls}`}
                              >
                                <span className="font-mono font-bold shrink-0">{opt.letter})</span>
                                <span>{opt.text}</span>
                              </button>
                            );
                          })}
                        </div>
                        {chosenCheck && masteryStep < checkQuestions.length - 1 && (
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => setMasteryStep((s) => s + 1)}
                              className="px-4 py-1.5 rounded-full bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold"
                            >
                              Próxima pergunta →
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                );
              })()}
            </>
          )}

          {/* ================= ETAPA 2: BATERIA DE EXERCÍCIOS PRÁTICOS (~15 MIN) ================= */}
          {stage === 'exercicios' && (
            <div className="space-y-5">
              {/* Seletor adaptativo de dificuldade (Fácil 3 / Médio 5 / Difícil 7) + Gerar na mesma tela */}
              <div className="p-4 rounded-2xl bg-surface border border-border/70 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted mr-1">
                    Dificuldade:
                  </span>
                  {(['facil', 'medio', 'dificil'] as const).map((lvl) => {
                    const p = DIFFICULTY_PRESETS[lvl];
                    const active = questionDifficulty === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setQuestionDifficulty(lvl)}
                        className={`px-3 py-1 rounded-full text-[11.5px] font-medium border transition-colors ${
                          active
                            ? 'bg-[#94DFC8]/25 border-[#94DFC8] text-[#1C2420] dark:text-[#94DFC8] font-semibold'
                            : 'bg-surface-secondary/50 border-border/60 text-text-secondary hover:text-text-primary'
                        }`}
                      >
                        {p.label} · {p.count}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  disabled={generatingQuestions}
                  onClick={() => void handleAskAIQuestions()}
                  className="px-4 py-1.5 rounded-full bg-medusa-primary text-[#1C2420] text-[12px] font-semibold flex items-center gap-1.5 disabled:opacity-60"
                >
                  <span className={`material-symbols-outlined text-[15px] ${generatingQuestions ? 'animate-spin' : ''}`}>
                    {generatingQuestions ? 'progress_activity' : 'add_circle'}
                  </span>
                  <span>
                    {generatingQuestions
                      ? 'Gerando perguntas...'
                      : `Gerar mais ${DIFFICULTY_PRESETS[questionDifficulty].count} perguntas`}
                  </span>
                </button>
              </div>

              {generationError && (
                <div className="px-4 py-2.5 rounded-xl bg-[#F0A8B0]/15 border border-[#F0A8B0]/45 text-[12px] text-[#B95C68] dark:text-[#F0A8B0]">
                  {generationError}
                </div>
              )}

              {quizFinished && (
                <div className="p-5 rounded-2xl bg-medusa-support/15 border border-medusa-support/45 flex items-center justify-between gap-4 flex-wrap">
                  <div className="space-y-1">
                    <div className="text-[16px] font-bold text-text-primary">
                      Revisão concluída: {correctCount}/{quizQuestions.length} acertos (
                      {Math.round((correctCount / quizQuestions.length) * 100)}%)
                    </div>
                    <p className="text-[13px] text-text-secondary">
                      Prazo marcado como cumprido e resultado salvo no seu histórico.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setQuizAnswers({})}
                      className="px-4 py-2 rounded-full bg-surface border border-border/70 text-[12px] font-medium text-text-primary"
                    >
                      Refazer bateria
                    </button>
                    <button
                      type="button"
                      disabled={generatingQuestions}
                      onClick={() => void handleAskAIQuestions()}
                      className="px-4 py-2 rounded-full bg-medusa-primary text-[#1C2420] text-[12px] font-semibold disabled:opacity-60"
                    >
                      {generatingQuestions
                        ? 'Gerando...'
                        : `Gerar +${DIFFICULTY_PRESETS[questionDifficulty].count} perguntas (${DIFFICULTY_PRESETS[questionDifficulty].label})`}
                    </button>
                  </div>
                </div>
              )}

              {quizQuestions.length > 0 && (() => {
                const safeIdx = Math.min(quizIndex, quizQuestions.length - 1);
                const q = quizQuestions[safeIdx];
                const chosen = quizAnswers[q.id];
                const isCorrect = chosen === q.correctOptionId;
                return (
                  <div
                    key={q.id}
                    className="p-5 sm:p-6 rounded-2xl bg-surface border border-border/70 space-y-4 shadow-subtle"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-medusa-primary font-semibold">
                        Questão {safeIdx + 1} de {quizQuestions.length} · {q.topic}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {quizQuestions.map((item, idx) => {
                          const ans = quizAnswers[item.id];
                          const right = ans && ans === item.correctOptionId;
                          const dotCls = ans
                            ? right
                              ? 'bg-[#94DFC8] text-[#14221E] border-[#94DFC8]'
                              : 'bg-[#F0A8B0] text-[#3B1218] border-[#F0A8B0]'
                            : idx === safeIdx
                              ? 'bg-text-primary text-surface border-text-primary'
                              : 'bg-surface-secondary text-text-muted border-border/60';
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setQuizIndex(idx)}
                              className={`w-6 h-6 rounded-full border text-[11px] font-mono font-semibold transition-all ${dotCls}`}
                              title={`Ir para questão ${idx + 1}`}
                            >
                              {idx + 1}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <p className="text-[15px] font-semibold text-text-primary leading-relaxed">{q.question}</p>

                    <div className="space-y-2.5">
                      {q.options.map((opt) => {
                        const selected = chosen === opt.id;
                        const rightOption = opt.id === q.correctOptionId;
                        let style =
                          'bg-surface-secondary/50 border-border/70 text-text-secondary hover:border-medusa-primary/60 hover:text-text-primary';
                        if (chosen) {
                          if (rightOption) {
                            style = 'bg-medusa-support/15 border-medusa-support text-text-primary font-medium';
                          } else if (selected) {
                            style = 'bg-rose-500/15 border-rose-500/60 text-text-primary';
                          } else {
                            style = 'bg-surface/40 border-border/40 text-text-muted opacity-65';
                          }
                        }
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={Boolean(chosen)}
                            onClick={() => {
                              setQuizAnswers((prev) => ({ ...prev, [q.id]: opt.id }));
                              const ok = opt.id === q.correctOptionId;
                              playFeedback(ok ? 'learning_correct' : 'learning_error');
                              if (!ok) {
                                recordErrorFlashcard({
                                  domain: inferDomainFromModuleId(reviewModalItem?.id || currentTrack),
                                  subject: q.topic || reviewModalItem?.title || trackDef.name,
                                  front: q.question,
                                  back: q.explanation,
                                });
                              }
                            }}
                            className={`w-full text-left p-3.5 rounded-xl border text-[13px] transition-colors flex items-start gap-2.5 ${style}`}
                          >
                            <span className="font-mono font-bold text-medusa-primary shrink-0">{opt.letter})</span>
                            <span>{opt.text}</span>
                          </button>
                        );
                      })}
                    </div>

                    {chosen && (
                      <div
                        className={`p-3.5 rounded-xl text-[12.5px] leading-relaxed border space-y-1 ${
                          isCorrect
                            ? 'bg-medusa-support/10 border-medusa-support/35 text-text-secondary'
                            : 'bg-amber-500/10 border-amber-500/35 text-text-secondary'
                        }`}
                      >
                        <div>
                          <strong className="text-text-primary">{isCorrect ? 'Correto: ' : 'Explicação: '}</strong>
                          {q.explanation}
                        </div>
                        {!isCorrect && q.confusionDiagnosis && (
                          <div className="text-[12px] text-amber-300/90">
                            <strong>Pegadinha comum:</strong> {q.confusionDiagnosis}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-border/50">
                      <button
                        type="button"
                        disabled={safeIdx === 0}
                        onClick={() => setQuizIndex((i) => Math.max(0, i - 1))}
                        className="px-3.5 py-1.5 rounded-full bg-surface-secondary border border-border/70 text-[12px] font-medium text-text-secondary hover:text-text-primary disabled:opacity-40"
                      >
                        ← Anterior
                      </button>
                      <button
                        type="button"
                        disabled={safeIdx >= quizQuestions.length - 1}
                        onClick={() => {
                          playFeedback('navigation');
                          setQuizIndex((i) => Math.min(quizQuestions.length - 1, i + 1));
                        }}
                        className="px-4 py-1.5 rounded-full bg-medusa-primary text-[#1C2420] text-[12px] font-semibold disabled:opacity-40"
                      >
                        Próxima questão →
                      </button>
                    </div>
                  </div>
                );
              })()}

              <div className="flex items-center justify-between gap-3 pt-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setStage('guia')}
                  className="px-4 py-2 rounded-full bg-surface-secondary border border-border/70 text-[12.5px] font-medium text-text-secondary hover:text-text-primary"
                >
                  ← Voltar ao Guia &amp; Flashcards
                </button>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleAskAIQuestions}
                    className="px-4 py-2.5 rounded-full bg-medusa-primary/15 border border-medusa-primary/45 text-[12.5px] font-semibold text-text-primary hover:bg-medusa-primary/25 flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px] text-medusa-primary">auto_awesome</span>
                    <span>Gerar +3 questões com Medusa IA</span>
                  </button>
                  <button
                    type="button"
                    id="btn-review-modal-close-action"
                    onClick={closeReviewModal}
                    className="px-5 py-2.5 rounded-full bg-medusa-primary text-[#1C2420] text-[13px] font-bold hover:opacity-95"
                  >
                    Finalizar Revisão
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>,
    document.body,
  );
}
