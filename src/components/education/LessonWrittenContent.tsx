'use client';

import React from 'react';
import { TrackDefinition } from './types';
import { getTrackAccent } from './trackAccent';
import { getRealModuleLesson } from './admRealLessons';
import { InteractiveOperationsLab } from './InteractiveOperationsLab';
import { InteractiveBiologyEcologyLab } from './InteractiveBiologyEcologyLab';
import { InteractiveWaveBlock } from './InteractiveWaveBlock';
import { InteractiveEnemElectromagneticSpectrum } from './InteractiveEnemElectromagneticSpectrum';
import { InteractiveEnglishBlock } from './InteractiveEnglishBlock';
import { InteractiveEnglishTimelineGrammar } from './InteractiveEnglishTimelineGrammar';
import { AnimatedIcon } from '@/components/ui/AnimatedIcon';

interface LessonWrittenContentProps {
  trackDef: TrackDefinition;
  activeModuleId?: string | null;
  onAskTutor: () => void;
}

/**
 * Aula Escrita Completa e Didática:
 * - Linguagem clara, direta e acessível (sem "academicês" travado) + termos técnicos explicados
 * - Analogia do dia a dia + Dica de Prova A1/A2
 * - Todos os pontos importantes dos PDFs reais + exemplos concretos + laboratório interativo quando aplicável
 */
export function LessonWrittenContent({ trackDef, activeModuleId, onAskTutor }: LessonWrittenContentProps) {
  const accent = getTrackAccent(trackDef.id);
  const writtenLesson = trackDef.writtenLesson;
  const realModule = getRealModuleLesson(activeModuleId);

  if (!writtenLesson) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 p-8 text-center">
        <AnimatedIcon name="auto_stories" size={28} className="text-text-muted" />
        <p className="text-[12px] text-text-muted max-w-xs">
          O conteúdo escrito desta aula ainda não foi produzido. Volte para &quot;Aula&quot; ou &quot;Aula + Resumo&quot;.
        </p>
      </div>
    );
  }

  const isFaculdade = trackDef.id === 'faculdade';
  const isVestibular = trackDef.id === 'vestibular';
  const isIngles = trackDef.id === 'ingles';
  const showOpsLab = isFaculdade && (realModule ? Boolean(realModule.showOperationsLab) : true);

  return (
    <div id="lesson-written-content" className="flex-1 overflow-y-auto w-full">
      <article className="py-6 px-4 sm:px-8 max-w-4xl mx-auto flex flex-col gap-7">
        {/* 1. Cabeçalho Editorial da Aula */}
        <header className="stagger-item flex flex-col gap-3.5 border-b border-border/60 pb-5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-wider ${accent.text}`}>
              {trackDef.lesson.discipline}
            </span>
            <span className="text-text-muted/40">•</span>
            <span className="text-[11px] font-mono text-text-muted">
              {trackDef.lesson.estimatedDuration}
            </span>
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
            <div className="p-4 rounded-2xl bg-medusa-primary/10 border border-medusa-primary/35 flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-medusa-primary font-bold">
                <span className="material-symbols-outlined text-[15px]">lightbulb</span>
                <span>Para entender em 15 segundos (na prática)</span>
              </div>
              <p className="text-[13.5px] text-text-primary leading-relaxed">
                {realModule.simpleAnalogy}
              </p>
            </div>
          )}
        </header>

        {/* 2. Mapa Rápido dos Pontos Principais */}
        {trackDef.summaryPoints.length > 0 && (
          <section className="flex flex-col gap-3">
            <span className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-text-muted">
              Pontos Essenciais desta Unidade
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {trackDef.summaryPoints.map((pt) => (
                <div
                  key={pt.id}
                  className="p-3.5 rounded-xl bg-surface-secondary/50 border border-border/60 flex flex-col gap-1.5"
                >
                  <div className="flex items-center gap-1.5 text-[13px] font-bold text-text-primary">
                    <span className="material-symbols-outlined text-[16px] text-medusa-primary">{pt.icon}</span>
                    <span>{pt.title}</span>
                  </div>
                  <p className="text-[12.5px] text-text-secondary leading-relaxed">{pt.text}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 3. Fundamento Conceitual Explicado em Detalhe */}
        {writtenLesson.blocks
          .filter((b) => b.type === 'concept')
          .map((block) => (
            <section key={block.id} className="flex flex-col gap-2.5 pl-4 border-l-2 border-medusa-primary/60">
              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-medusa-primary">
                Explicação Completa
              </span>
              <h2 className="text-lg font-bold text-text-primary">{block.title}</h2>
              <p className="text-[14px] text-text-secondary leading-relaxed">{block.body}</p>
            </section>
          ))}

        {/* 4. Laboratório Interativo (quando aplicável à unidade) */}
        {(showOpsLab || isVestibular || isIngles) && (
          <section aria-label="Laboratório Interativo" className="flex flex-col gap-5">
            {showOpsLab && <InteractiveOperationsLab />}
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

        {/* 5. Fórmula / Estrutura-Chave */}
        {writtenLesson.blocks
          .filter((b) => b.type === 'formula')
          .map((block) => (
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
                  <span className="text-[11.5px] font-sans font-normal text-text-muted">
                    {block.formulaLabel}
                  </span>
                )}
              </div>

              <p className="text-[13.5px] text-text-secondary leading-relaxed">{block.body}</p>
            </section>
          ))}

        {/* 6. Exemplos Práticos & Comparações */}
        {writtenLesson.blocks
          .filter((b) => ['example', 'application', 'comparison'].includes(b.type))
          .map((block) => (
            <section key={block.id} className="flex flex-col gap-2.5">
              <span className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-text-muted">
                {block.type === 'application'
                  ? 'No Trabalho Real'
                  : block.type === 'comparison'
                    ? 'Comparação Direta'
                    : 'Exemplo Prático'}
              </span>
              <h3 className="text-base font-bold text-text-primary">{block.title}</h3>
              <p className="text-[13.5px] text-text-secondary leading-relaxed">{block.body}</p>

              {block.items && block.items.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                  {block.items.map((item) => (
                    <div
                      key={item.label}
                      className="p-3.5 rounded-xl bg-surface border border-border/70 flex flex-col gap-1 shadow-subtle"
                    >
                      <span className={`text-[10.5px] font-mono font-bold uppercase tracking-wider ${accent.text}`}>
                        {item.label}
                      </span>
                      <span className="text-[13px] text-text-secondary leading-relaxed">{item.text}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}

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
