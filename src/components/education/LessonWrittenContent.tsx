'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { TrackDefinition } from './types';
import { getTrackAccent } from './trackAccent';
import { getRealModuleLesson } from './admRealLessons';
import { AdmProducaoUnitLab } from './labs/AdmProducaoLabs';
import { AdmDemandaUnitLab } from './labs/AdmDemandaLabs';
import { AdmFinancasUnitLab } from './labs/AdmFinancasLabs';
import { AdmPsicologiaUnitLab } from './labs/AdmPsicologiaLabs';
import { InteractiveTransversaisLab } from './InteractiveTransversaisLab';
import { InteractiveBiologyEcologyLab } from './InteractiveBiologyEcologyLab';
import { InteractiveWaveBlock } from './InteractiveWaveBlock';
import { InteractiveEnemElectromagneticSpectrum } from './InteractiveEnemElectromagneticSpectrum';
import { InteractiveEnglishBlock } from './InteractiveEnglishBlock';
import { InteractiveEnglishTimelineGrammar } from './InteractiveEnglishTimelineGrammar';
import { AnimatedIcon } from '@/components/ui/AnimatedIcon';
import { playFeedback } from '@/lib/audioFeedback';

interface LessonWrittenContentProps {
  trackDef: TrackDefinition;
  activeModuleId?: string | null;
  onAskTutor: () => void;
}

/**
 * Aula Escrita Dinâmica & Interativa (Camada 1 + Camada 2):
 * - Barra viva de progresso de leitura no topo
 * - Pontos essenciais clicáveis ("Entendi ✓") com progresso de domínio
 * - Comparações em modo Active Recall (clique para revelar / testar memória)
 * - Fórmulas com termos clicáveis
 * - Micro-checkpoint relâmpago (1 pergunta real no meio da aula com feedback sonoro)
 * - Mini-flashcards interativos na própria leitura
 * - Simulador SVG 60fps específico para cada uma das 5 disciplinas de ADM!
 */
export function LessonWrittenContent({ trackDef, activeModuleId, onAskTutor }: LessonWrittenContentProps) {
  const accent = getTrackAccent(trackDef.id);
  const writtenLesson = trackDef.writtenLesson;
  const realModule = getRealModuleLesson(activeModuleId);

  const scrollRef = useRef<HTMLDivElement>(null);
  const [readProgress, setReadProgress] = useState(0);
  const [masteredPointIds, setMasteredPointIds] = useState<string[]>([]);
  const [recallMode, setRecallMode] = useState(false);
  const [revealedCards, setRevealedCards] = useState<Record<string, boolean>>({});
  const [checkpointChoice, setCheckpointChoice] = useState<string | null>(null);
  const [activeFormulaToken, setActiveFormulaToken] = useState<string | null>(null);
  const [flippedFlashcards, setFlippedFlashcards] = useState<Record<number, boolean>>({});

  // Reset limpo ao trocar de módulo/aula
  useEffect(() => {
    setReadProgress(0);
    setMasteredPointIds([]);
    setRecallMode(false);
    setRevealedCards({});
    setCheckpointChoice(null);
    setActiveFormulaToken(null);
    setFlippedFlashcards({});
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [activeModuleId, trackDef.lesson.topic]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) {
      setReadProgress(100);
      return;
    }
    setReadProgress(Math.min(100, Math.round((el.scrollTop / maxScroll) * 100)));
  };

  const checkpointQuestion = useMemo(() => {
    const list = realModule?.exercises?.length ? realModule.exercises : trackDef.exerciseQuestions;
    return list?.[0] ?? null;
  }, [realModule?.exercises, trackDef.exerciseQuestions]);

  const previewFlashcards = useMemo(() => {
    if (realModule?.flashcards?.length) return realModule.flashcards.slice(0, 3);
    return [];
  }, [realModule?.flashcards]);

  if (!writtenLesson) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 p-8 text-center">
        <AnimatedIcon name="auto_stories" size={28} className="text-text-muted" />
        <p className="text-[12px] text-text-muted max-w-xs">
          O conteúdo escrito desta aula ainda não foi produzido. Volte para &quot;Vídeo&quot; ou &quot;Vídeo + Aula&quot;.
        </p>
      </div>
    );
  }

  const isFaculdade = trackDef.id === 'faculdade';
  const isVestibular = trackDef.id === 'vestibular';
  const isIngles = trackDef.id === 'ingles';

  // Roteamento 1-para-1 por UNIDADE (zero repetição genérica entre aulas da mesma matéria!)
  const disciplineCode = realModule?.disciplineCode || 'ADM-PROD';
  const renderFaculdadeLab = () => {
    if (!isFaculdade) return null;
    if (disciplineCode === 'ADM-DEMANDA' || activeModuleId?.startsWith('dem-')) {
      return <AdmDemandaUnitLab moduleId={activeModuleId} />;
    }
    if (disciplineCode === 'ADM-FIN' || activeModuleId?.startsWith('fin-')) {
      return <AdmFinancasUnitLab moduleId={activeModuleId} />;
    }
    if (disciplineCode === 'ADM-PSIC' || activeModuleId?.startsWith('psic-')) {
      return <AdmPsicologiaUnitLab moduleId={activeModuleId} />;
    }
    if (disciplineCode === 'ADM-TRANSV' || activeModuleId?.startsWith('transv-')) {
      return <InteractiveTransversaisLab />;
    }
    return <AdmProducaoUnitLab moduleId={activeModuleId} />;
  };

  const togglePointMastered = (id: string) => {
    playFeedback('toggle');
    setMasteredPointIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const totalPoints = trackDef.summaryPoints.length;
  const masteredCount = masteredPointIds.length;

  return (
    <div ref={scrollRef} onScroll={handleScroll} id="lesson-written-content" className="flex-1 overflow-y-auto w-full relative">
      {/* Barra Viva de Progresso de Leitura (Sticky no topo da aula escrita) */}
      <div className="sticky top-0 z-20 bg-surface/95 backdrop-blur-md border-b border-border/60 px-4 sm:px-8 py-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <span className="text-[10.5px] font-mono font-bold text-medusa-primary tabular-nums shrink-0">
            {readProgress}%
          </span>
          <div className="h-1.5 flex-1 max-w-xs rounded-full bg-surface-secondary overflow-hidden">
            <div
              className="h-full rounded-full bg-medusa-primary transition-all duration-200"
              style={{ width: `${Math.max(4, readProgress)}%` }}
            />
          </div>
          {totalPoints > 0 && (
            <span className="text-[10.5px] font-mono text-text-muted hidden sm:inline whitespace-nowrap">
              {masteredCount}/{totalPoints} conceitos dominados
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setRecallMode((v) => !v);
            setRevealedCards({});
            playFeedback('toggle');
          }}
          className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
            recallMode
              ? 'bg-medusa-primary text-[#1C2420] border-medusa-primary'
              : 'bg-surface-secondary border-border/70 text-text-secondary hover:text-text-primary'
          }`}
          title="Oculta respostas das comparações para você testar sua memória antes de revelar"
        >
          <span className="material-symbols-outlined text-[13px]">{recallMode ? 'visibility' : 'psychology'}</span>
          <span>{recallMode ? 'Modo Teste Ativo' : 'Testar Memória'}</span>
        </button>
      </div>

      <article className="py-6 px-4 sm:px-8 max-w-4xl mx-auto flex flex-col gap-7">
        {/* 1. Cabeçalho Editorial da Aula */}
        <header className="stagger-item flex flex-col gap-3.5 border-b border-border/60 pb-5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-wider ${accent.text}`}>
              {trackDef.lesson.discipline}
            </span>
            <span className="text-text-muted/40">•</span>
            <span className="text-[11px] font-mono text-text-muted">{trackDef.lesson.estimatedDuration}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary leading-tight">
            {trackDef.lesson.topic}
          </h1>

          {realModule?.sourceVerification && (
            <div className="inline-flex items-center gap-1.5 w-fit px-2.5 py-1 rounded-full bg-surface-secondary/80 border border-border/70 text-[11px] font-mono text-text-secondary">
              <span className="material-symbols-outlined text-[14px] text-medusa-primary">verified</span>
              <span>{realModule.sourceVerification}</span>
            </div>
          )}

          <p className="text-[14.5px] sm:text-[15.5px] text-text-secondary leading-relaxed font-normal">
            {writtenLesson.intro}
          </p>

          {/* Analogia simples do dia a dia */}
          {realModule?.simpleAnalogy && (
            <div className="p-4 rounded-2xl bg-medusa-primary/10 border border-medusa-primary/35 flex flex-col gap-1.5 transition-transform duration-200 hover:-translate-y-0.5">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-medusa-primary font-bold">
                <span className="material-symbols-outlined text-[15px]">lightbulb</span>
                <span>Para entender em 15 segundos (na prática)</span>
              </div>
              <p className="text-[13.5px] text-text-primary leading-relaxed">{realModule.simpleAnalogy}</p>
            </div>
          )}
        </header>

        {/* 2. Mapa Interativo dos Pontos Principais (Clique para marcar "Entendi ✓") */}
        {trackDef.summaryPoints.length > 0 && (
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-text-muted">
                Pontos Essenciais · Clique no card quando dominar
              </span>
              <span className="text-[10.5px] font-mono text-medusa-primary font-semibold">
                {masteredCount}/{totalPoints} ✓
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {trackDef.summaryPoints.map((pt) => {
                const isDone = masteredPointIds.includes(pt.id);
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => togglePointMastered(pt.id)}
                    className={`text-left p-3.5 rounded-xl border flex flex-col gap-1.5 transition-all duration-200 hover:-translate-y-0.5 ${
                      isDone
                        ? 'bg-medusa-primary/12 border-medusa-primary/60 shadow-subtle'
                        : 'bg-surface-secondary/50 border-border/60 hover:border-medusa-primary/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <div className="flex items-center gap-1.5 text-[13px] font-bold text-text-primary">
                        <span className="material-symbols-outlined text-[16px] text-medusa-primary">{pt.icon}</span>
                        <span>{pt.title}</span>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 transition-colors ${
                          isDone
                            ? 'bg-medusa-primary border-medusa-primary text-[#1C2420]'
                            : 'border-border/70 text-transparent'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[13px]">check</span>
                      </span>
                    </div>
                    <p className="text-[12.5px] text-text-secondary leading-relaxed">{pt.text}</p>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 3. Fundamento Conceitual Explicado em Detalhe */}
        {writtenLesson.blocks
          .filter((b) => b.type === 'concept')
          .map((block) => (
            <section
              key={block.id}
              className="flex flex-col gap-2.5 pl-4 border-l-2 border-medusa-primary/60 bg-surface-secondary/20 py-3 pr-4 rounded-r-xl"
            >
              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-medusa-primary">
                Explicação Completa
              </span>
              <h2 className="text-lg font-bold text-text-primary">{block.title}</h2>
              <p className="text-[14px] text-text-secondary leading-relaxed">{block.body}</p>
            </section>
          ))}

        {/* 4. Laboratório Visual Interativo 60fps (Sob Medida por Disciplina!) */}
        {(isFaculdade || isVestibular || isIngles) && (
          <section aria-label="Laboratório Visual Interativo" className="flex flex-col gap-5">
            {renderFaculdadeLab()}
            {isVestibular && (
              <>
                {activeModuleId === 'enem-mod-5' ? (
                  <InteractiveBiologyEcologyLab />
                ) : (
                  <>
                    <InteractiveBiologyEcologyLab />
                    <InteractiveWaveBlock />
                    <InteractiveEnemElectromagneticSpectrum />
                  </>
                )}
              </>
            )}
            {isIngles && (
              <>
                <InteractiveEnglishBlock />
                <InteractiveEnglishTimelineGrammar />
              </>
            )}
          </section>
        )}

        {/* 5. Fórmula / Estrutura-Chave com Termos Clicáveis */}
        {writtenLesson.blocks
          .filter((b) => b.type === 'formula')
          .map((block) => {
            const parts = (block.formula || '')
              .split(/[=÷×·+\-]/g)
              .map((s) => s.trim())
              .filter((s) => s.length >= 2 && s.length <= 28)
              .slice(0, 5);
            return (
              <section key={block.id} className="flex flex-col gap-3 bg-surface-secondary/40 p-5 rounded-2xl border border-border/60">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-medusa-primary/20 text-[#18534B] dark:text-[#71DBD2] flex items-center justify-center text-[14px]">
                    <AnimatedIcon name="functions" size={15} />
                  </span>
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-text-primary">
                    {block.title}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-surface border border-border font-mono text-[16px] sm:text-[17px] font-bold text-medusa-primary tracking-wide shadow-subtle flex items-baseline justify-between flex-wrap gap-2">
                  <span>{block.formula}</span>
                  {block.formulaLabel && (
                    <span className="text-[11.5px] font-sans font-normal text-text-muted">{block.formulaLabel}</span>
                  )}
                </div>

                {parts.length > 1 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10.5px] font-mono text-text-muted">Clique nos termos:</span>
                    {parts.map((tok) => (
                      <button
                        key={tok}
                        type="button"
                        onClick={() => {
                          setActiveFormulaToken((prev) => (prev === tok ? null : tok));
                          playFeedback('toggle');
                        }}
                        className={`px-2.5 py-0.5 rounded-lg text-[11px] font-mono border transition-colors ${
                          activeFormulaToken === tok
                            ? 'bg-medusa-primary text-[#1C2420] border-medusa-primary font-bold'
                            : 'bg-surface border-border/70 text-text-secondary hover:text-text-primary'
                        }`}
                      >
                        {tok}
                      </button>
                    ))}
                  </div>
                )}

                <p className="text-[13.5px] text-text-secondary leading-relaxed">{block.body}</p>
              </section>
            );
          })}

        {/* 6. Exemplos Práticos & Comparações Interativas (Active Recall) */}
        {writtenLesson.blocks
          .filter((b) => ['example', 'application', 'comparison'].includes(b.type))
          .map((block) => (
            <section key={block.id} className="flex flex-col gap-2.5">
              <span className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-text-muted">
                {block.type === 'application'
                  ? 'No Trabalho Real'
                  : block.type === 'comparison'
                    ? recallMode
                      ? 'Comparação · Clique em cada card para revelar'
                      : 'Comparação Direta'
                    : 'Exemplo Prático'}
              </span>
              <h3 className="text-base font-bold text-text-primary">{block.title}</h3>
              <p className="text-[13.5px] text-text-secondary leading-relaxed">{block.body}</p>

              {block.items && block.items.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                  {block.items.map((item) => {
                    const cardKey = `${block.id}-${item.label}`;
                    const isHidden = recallMode && !revealedCards[cardKey];
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          setRevealedCards((prev) => ({ ...prev, [cardKey]: !prev[cardKey] }));
                          playFeedback('toggle');
                        }}
                        className={`text-left p-3.5 rounded-xl border flex flex-col gap-1.5 shadow-subtle transition-all duration-200 hover:-translate-y-0.5 ${
                          isHidden
                            ? 'bg-surface-secondary/70 border-dashed border-medusa-primary/50'
                            : 'bg-surface border-border/70 hover:border-medusa-primary/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 w-full">
                          <span className={`text-[10.5px] font-mono font-bold uppercase tracking-wider ${accent.text}`}>
                            {item.label}
                          </span>
                          {recallMode && (
                            <span className="text-[10px] font-mono text-text-muted">
                              {isHidden ? 'Clique p/ revelar' : 'Revelado ✓'}
                            </span>
                          )}
                        </div>
                        <span className={`text-[13px] leading-relaxed transition-opacity ${isHidden ? 'blur-sm select-none opacity-40' : 'text-text-secondary'}`}>
                          {item.text}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          ))}

        {/* 6B. Micro-Checkpoint Relâmpago (10 segundos no meio da aula!) */}
        {checkpointQuestion && (
          <section className="p-5 rounded-2xl bg-surface border border-medusa-primary/40 shadow-calm flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-medusa-primary font-bold">
                <span className="material-symbols-outlined text-[16px]">bolt</span>
                <span>Checkpoint Relâmpago (10s) · Teste se fixou!</span>
              </div>
              {checkpointChoice && (
                <span
                  className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full ${
                    checkpointChoice === checkpointQuestion.correctOptionId
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35'
                      : 'bg-amber-500/15 text-amber-400 border border-amber-500/35'
                  }`}
                >
                  {checkpointChoice === checkpointQuestion.correctOptionId ? 'Acertou de primeira! ✓' : 'Quase! Veja a explicação'}
                </span>
              )}
            </div>

            <p className="text-[13.5px] font-semibold text-text-primary leading-relaxed">{checkpointQuestion.question}</p>

            <div className="grid grid-cols-1 gap-2">
              {checkpointQuestion.options.map((opt) => {
                const picked = checkpointChoice === opt.id;
                const isCorrect = opt.id === checkpointQuestion.correctOptionId;
                let style = 'bg-surface-secondary/50 border-border/70 text-text-secondary hover:border-medusa-primary/50 hover:text-text-primary';
                if (checkpointChoice) {
                  if (isCorrect) style = 'bg-emerald-500/15 border-emerald-500/60 text-text-primary font-semibold';
                  else if (picked) style = 'bg-rose-500/15 border-rose-500/60 text-text-primary';
                  else style = 'bg-surface-secondary/30 border-border/40 text-text-muted opacity-70';
                }
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={Boolean(checkpointChoice)}
                    onClick={() => {
                      setCheckpointChoice(opt.id);
                      playFeedback(isCorrect ? 'success' : 'error');
                    }}
                    className={`text-left px-3.5 py-2.5 rounded-xl border text-[12.5px] transition-all flex items-start gap-2.5 ${style}`}
                  >
                    <span className="font-mono font-bold text-medusa-primary shrink-0">{opt.letter})</span>
                    <span>{opt.text}</span>
                  </button>
                );
              })}
            </div>

            {checkpointChoice && (
              <div className="p-3 rounded-xl bg-surface-secondary/70 border border-border/60 text-[12.5px] text-text-secondary leading-relaxed animate-fadeRise">
                <strong className="text-text-primary">Por quê? </strong>
                {checkpointQuestion.explanation}
              </div>
            )}
          </section>
        )}

        {/* 6C. Mini-Flashcards Viráveis na própria Aula Escrita */}
        {previewFlashcards.length > 0 && (
          <section className="flex flex-col gap-3">
            <span className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-text-muted">
              Flashcards Rápidos desta Unidade · Clique para virar
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {previewFlashcards.map((fc, idx) => {
                const flipped = Boolean(flippedFlashcards[idx]);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setFlippedFlashcards((prev) => ({ ...prev, [idx]: !prev[idx] }));
                      playFeedback('toggle');
                    }}
                    className={`p-4 rounded-xl border text-left transition-all duration-200 hover:-translate-y-0.5 min-h-[120px] flex flex-col justify-between gap-2 ${
                      flipped
                        ? 'bg-medusa-primary/15 border-medusa-primary/60'
                        : 'bg-surface border-border/70 hover:border-medusa-primary/40'
                    }`}
                  >
                    <span className="text-[10px] font-mono uppercase font-bold text-medusa-primary">
                      {flipped ? 'Resposta ✓' : `Pergunta #${idx + 1} · Virar`}
                    </span>
                    <p className="text-[12.5px] text-text-primary leading-relaxed font-medium">
                      {flipped ? fc.back : fc.front}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 7. Dica de Prova / Verificação */}
        {realModule?.examTip && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/35 flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-amber-400 font-bold">
              <span className="material-symbols-outlined text-[15px]">school</span>
              <span>
                {isVestibular
                  ? 'Pegadinha e padrão real de cobrança no ENEM'
                  : isIngles
                    ? 'Ponto crítico de avaliação (Cambridge EGP / CEFR)'
                    : 'O que costuma cair na Prova A1 / A2'}
              </span>
            </div>
            <p className="text-[13px] text-text-primary leading-relaxed">{realModule.examTip}</p>
          </div>
        )}

        {/* 8. Ação Direta com a Medusa IA Unificada */}
        <div className="stagger-item flex items-center justify-between gap-4 flex-wrap p-5 rounded-2xl bg-surface border border-border/70 shadow-calm">
          <div className="space-y-1 max-w-md">
            <span className="text-[10px] font-mono uppercase tracking-wider text-medusa-primary font-bold flex items-center gap-1.5">
              <AnimatedIcon name="tutor" size={14} />
              Quer mais exemplos ou simplificar algum trecho?
            </span>
            <p className="text-[12.5px] text-text-secondary leading-relaxed">
              Peça à Medusa IA para explicar do seu jeito, dar exemplos do dia a dia ou montar perguntas extras sobre este tema.
            </p>
          </div>
          <button
            type="button"
            id="btn-ask-tutor-from-lesson"
            onClick={onAskTutor}
            className={`btn-interactive flex items-center gap-2 px-5 py-2.5 rounded-full text-[12.5px] font-semibold ${accent.solidBg} ${accent.solidText} shadow-subtle focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none flex-shrink-0 hover:opacity-95`}
          >
            <AnimatedIcon name="tutor" size={16} interactive />
            <span>Perguntar à Medusa IA</span>
          </button>
        </div>
      </article>
    </div>
  );
}
