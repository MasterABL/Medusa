'use client';

import React, { useEffect, useState } from 'react';
import { openDockedAIChat } from '@/lib/aiPanelBus';
import { playFeedback } from '@/lib/audioFeedback';

interface EnemQuestionRow {
  id: string;
  year: number;
  question_index: number;
  discipline: string;
  title: string;
  context: string | null;
  alternatives_intro: string | null;
  alternatives: Array<{ letter: string; text: string; isCorrect: boolean }>;
  correct_alternative: string;
}

interface GrammarIssue {
  message: string;
  shortMessage: string;
  replacements: string[];
  ruleCategory: string;
  contextText: string;
}

interface DiffSegment {
  type: 'equal' | 'added' | 'removed';
  value: string;
}

export function EnemRealPracticePanel({ mode }: { mode?: 'questoes' | 'redacao' } = {}) {
  const [localTab, setSubTab] = useState<'questoes' | 'redacao'>('questoes');
  const subTab = mode ?? localTab;

  // Questões reais ENEM
  const [questions, setQuestions] = useState<EnemQuestionRow[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [loadingQ, setLoadingQ] = useState(true);
  const [chosen, setChosen] = useState<string | null>(null);
  const [savedToFsrs, setSavedToFsrs] = useState(false);

  // Redação 900+ (LanguageTool + Diff visual)
  const [essayText, setEssayText] = useState('');
  const [revisedText, setRevisedText] = useState('');
  const [showDiffInput, setShowDiffInput] = useState(false);
  const [checkingEssay, setCheckingEssay] = useState(false);
  const [issues, setIssues] = useState<GrammarIssue[]>([]);
  const [diffSegments, setDiffSegments] = useState<DiffSegment[] | null>(null);
  const [checkedOnce, setCheckedOnce] = useState(false);

  useEffect(() => {
    if (subTab !== 'questoes') return;
    let alive = true;
    setLoadingQ(true);
    fetch('/api/educacao/enem?limit=20', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d: { ok?: boolean; questions?: EnemQuestionRow[] }) => {
        if (alive && d.ok && Array.isArray(d.questions)) {
          setQuestions(d.questions);
        }
      })
      .catch(() => { if (alive) setQuestions([]); })
      .finally(() => {
        if (alive) setLoadingQ(false);
      });
    return () => {
      alive = false;
    };
  }, [subTab]);

  const activeQ = questions[qIdx] || null;

  const handleChoose = (letter: string) => {
    if (!activeQ || chosen) return;
    setChosen(letter);
    playFeedback(letter === activeQ.correct_alternative ? 'finance_confirm' : 'error');
  };

  const handleSaveErrorToFsrs = async () => {
    if (!activeQ) return;
    const correctAlt = activeQ.alternatives.find((a) => a.letter === activeQ.correct_alternative);
    const res = await fetch('/api/educacao/fsrs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create',
        domain: 'enem',
        subject: `ENEM ${activeQ.year} · ${activeQ.discipline}`,
        front: `${activeQ.title}: ${activeQ.alternatives_intro || activeQ.context?.slice(0, 180) || ''}`,
        back: `Gabarito ${activeQ.correct_alternative}: ${correctAlt?.text || ''}`,
      }),
    });
    if (res.ok) {
      setSavedToFsrs(true);
      playFeedback('action');
    }
  };

  const handleCheckEssay = async () => {
    if (!essayText.trim()) return;
    setCheckingEssay(true);
    playFeedback('press');
    try {
      const res = await fetch('/api/educacao/redacao/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: essayText,
          revisedText: showDiffInput && revisedText.trim() ? revisedText : undefined,
          language: 'pt-BR',
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        grammar?: { issues?: GrammarIssue[] };
        diff?: { segments?: DiffSegment[] } | null;
      };
      if (data.ok) {
        setIssues(data.grammar?.issues || []);
        setDiffSegments(data.diff?.segments || null);
        setCheckedOnce(true);
        playFeedback('upload_ready');
      }
    } finally {
      setCheckingEssay(false);
    }
  };

  return (
    <section
      aria-label={subTab === 'questoes' ? 'Questões reais do ENEM' : 'Oficina de redação'}
      className="rounded-2xl bg-surface dark:bg-[#101419] border border-border/75 dark:border-white/[0.08] p-4 sm:p-5 shadow-calm space-y-4"
    >
      {!mode && <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-surface-secondary/70 border border-border/60">
          <button
            type="button"
            onClick={() => setSubTab('questoes')}
            className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors ${
              subTab === 'questoes' ? 'bg-[#94DFC8] text-[#14221E]' : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Questões Reais ENEM ({questions.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('redacao')}
            className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors ${
              subTab === 'redacao' ? 'bg-[#94DFC8] text-[#14221E]' : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Redação · Correções sugeridas
          </button>
        </div>
      </div>}

      {subTab === 'questoes' ? (
        loadingQ ? (
          <div className="h-36 rounded-xl bg-surface-secondary/50 animate-pulse" />
        ) : !activeQ ? (
          <p className="text-[12.5px] text-text-muted">Nenhuma questão carregada ainda.</p>
        ) : (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-[#F2CFA0]/15 text-[#9E6F32] dark:text-[#F2CFA0] text-[10.5px] font-mono font-semibold">
                  {activeQ.title}
                </span>
                <span className="text-[11px] font-mono text-text-muted capitalize">
                  {activeQ.discipline.replace('-', ' ')}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={qIdx === 0}
                  onClick={() => {
                    setQIdx((i) => Math.max(0, i - 1));
                    setChosen(null);
                    setSavedToFsrs(false);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-surface-secondary border border-border/60 text-[11px] text-text-primary disabled:opacity-40"
                >
                  ← Anterior
                </button>
                <span className="text-[11px] font-mono text-text-muted">
                  {qIdx + 1}/{questions.length}
                </span>
                <button
                  type="button"
                  disabled={qIdx >= questions.length - 1}
                  onClick={() => {
                    setQIdx((i) => Math.min(questions.length - 1, i + 1));
                    setChosen(null);
                    setSavedToFsrs(false);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-surface-secondary border border-border/60 text-[11px] text-text-primary disabled:opacity-40"
                >
                  Próxima →
                </button>
              </div>
            </div>

            {activeQ.context && (
              <p className="text-[12.5px] text-text-secondary leading-relaxed whitespace-pre-line bg-surface-secondary/35 rounded-xl p-3.5 border border-border/50">
                {activeQ.context}
              </p>
            )}
            {activeQ.alternatives_intro && (
              <p className="text-[13px] font-semibold text-text-primary leading-snug">{activeQ.alternatives_intro}</p>
            )}

            <div className="space-y-2">
              {activeQ.alternatives.map((alt) => {
                const isSelected = chosen === alt.letter;
                const isCorrect = alt.letter === activeQ.correct_alternative;
                const style = !chosen
                  ? 'bg-surface-secondary/45 border-border/60 hover:border-[#94DFC8]/60'
                  : isCorrect
                    ? 'bg-[#94DFC8]/15 border-[#94DFC8]/50 text-text-primary'
                    : isSelected
                      ? 'bg-[#F0A8B0]/15 border-[#F0A8B0]/50 text-text-primary'
                      : 'bg-surface-secondary/25 border-border/40 opacity-65';

                return (
                  <button
                    key={alt.letter}
                    type="button"
                    onClick={() => handleChoose(alt.letter)}
                    className={`w-full text-left p-3 rounded-xl border text-[12.5px] flex items-start gap-2.5 transition-colors ${style}`}
                  >
                    <span className="w-6 h-6 rounded-lg bg-surface border border-border/70 font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                      {alt.letter}
                    </span>
                    <span className="leading-snug">{alt.text}</span>
                  </button>
                );
              })}
            </div>

            {chosen && (
              <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                <span
                  className={`text-[12.5px] font-semibold ${
                    chosen === activeQ.correct_alternative
                      ? 'text-[#2E7D6A] dark:text-[#94DFC8]'
                      : 'text-[#B95C68] dark:text-[#F0A8B0]'
                  }`}
                >
                  {chosen === activeQ.correct_alternative
                    ? 'Acertou!'
                    : `Gabarito oficial: letra ${activeQ.correct_alternative}`}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleSaveErrorToFsrs()}
                    className="px-3 py-1.5 rounded-lg bg-surface-secondary border border-border/70 text-[11.5px] font-medium text-text-primary hover:border-[#94DFC8]"
                  >
                    {savedToFsrs ? 'Salvo na Revisão inteligente ' : '+ Revisão inteligente'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openDockedAIChat({
                        prompt: `Explique passo a passo por que a alternativa ${activeQ.correct_alternative} é a correta nesta questão do ENEM (${activeQ.title}):\n${activeQ.context || ''}\n${activeQ.alternatives_intro || ''}`,
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#94DFC8] text-[#14221E] text-[11.5px] font-semibold"
                  >
                    Explicar com IA
                  </button>
                </div>
              </div>
            )}
          </div>
        )
      ) : (
        <div className="space-y-3.5">
          <textarea
            value={essayText}
            onChange={(e) => setEssayText(e.target.value)}
            rows={5}
            placeholder="Escreva ou cole um parágrafo da sua redação aqui para correção gramatical instantânea..."
            className="w-full p-3.5 rounded-xl bg-surface-secondary/45 dark:bg-[#141A21] border border-border/70 text-[13px] text-text-primary leading-relaxed resize-y"
          />

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label className="flex items-center gap-2 text-[12px] text-text-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={showDiffInput}
                onChange={(e) => setShowDiffInput(e.target.checked)}
                className="rounded border-border"
              />
              <span>Comparar com correções sugeridas</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!essayText.trim()}
                onClick={() =>
                  openDockedAIChat({
                    prompt: `Corrija este trecho de redação ENEM pelas 5 competências do Inep (nota estimada + versão reescrita com correções sugeridas para eu comparar):\n\n${essayText}`,
                  })
                }
                className="px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] font-medium text-text-primary disabled:opacity-40"
              >
                Avaliar C1–C5 na IA
              </button>
              <button
                type="button"
                disabled={checkingEssay || !essayText.trim()}
                onClick={() => void handleCheckEssay()}
                className="px-4 py-1.5 rounded-xl bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold disabled:opacity-50"
              >
                {checkingEssay ? 'Analisando...' : 'Corrigir agora'}
              </button>
            </div>
          </div>

          {showDiffInput && (
            <textarea
              value={revisedText}
              onChange={(e) => setRevisedText(e.target.value)}
              rows={4}
              placeholder="Cole aqui a versão revisada para destacar exatamente cada palavra adicionada ou removida..."
              className="w-full p-3.5 rounded-xl bg-surface-secondary/45 dark:bg-[#141A21] border border-[#9ACBF5]/40 text-[13px] text-text-primary leading-relaxed resize-y"
            />
          )}

          {diffSegments && diffSegments.length > 0 && (
            <div className="p-3.5 rounded-xl bg-surface-secondary/40 border border-border/60 space-y-1.5">
              <span className="text-[11px] font-mono uppercase text-text-muted">Correções sugeridas</span>
              <p className="text-[13px] leading-relaxed">
                {diffSegments.map((seg, i) => (
                  <span
                    key={i}
                    className={
                      seg.type === 'added'
                        ? 'bg-[#94DFC8]/25 text-[#14221E] dark:text-[#94DFC8] px-0.5 rounded'
                        : seg.type === 'removed'
                          ? 'bg-[#F0A8B0]/25 text-[#B95C68] dark:text-[#F0A8B0] line-through px-0.5 rounded'
                          : 'text-text-primary'
                    }
                  >
                    {seg.value}
                  </span>
                ))}
              </p>
            </div>
          )}

          {checkedOnce && (
            <div className="space-y-2">
              {issues.length === 0 ? (
                <p className="text-[12.5px] font-medium text-[#2E7D6A] dark:text-[#94DFC8]">
                  Nenhum desvio gramatical encontrado </p>
              ) : (
                issues.slice(0, 8).map((iss, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-[#F2CFA0]/[0.09] border border-[#F2CFA0]/35 text-[12px] space-y-1"
                  >
                    <div className="font-semibold text-text-primary">
                      {iss.shortMessage || iss.ruleCategory}
                    </div>
                    <p className="text-text-secondary">{iss.message}</p>
                    {iss.replacements.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                        <span className="text-[11px] text-text-muted">Sugestões:</span>
                        {iss.replacements.map((rep) => (
                          <span
                            key={rep}
                            className="px-2 py-0.5 rounded-md bg-[#94DFC8]/18 text-[#2E7D6A] dark:text-[#94DFC8] font-mono text-[11px]"
                          >
                            {rep}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
