'use client';

import React from 'react';
import { TrackDefinition } from './types';
import { getTrackAccent } from './trackAccent';
import { InteractiveOperationsLab } from './InteractiveOperationsLab';
import { InteractiveWaveBlock } from './InteractiveWaveBlock';
import { InteractiveEnemElectromagneticSpectrum } from './InteractiveEnemElectromagneticSpectrum';
import { InteractiveEnglishBlock } from './InteractiveEnglishBlock';
import { InteractiveEnglishTimelineGrammar } from './InteractiveEnglishTimelineGrammar';
import { AnimatedIcon } from '@/components/ui/AnimatedIcon';

interface LessonWrittenContentProps {
  trackDef: TrackDefinition;
  onAskTutor: () => void;
}

/**
 * Aula Escrita Unificada (Modo Resumo) — visão única completa e direta,
 * com laboratório interativo real da disciplina e conexão direta com a Medusa IA.
 */
export function LessonWrittenContent({ trackDef, onAskTutor }: LessonWrittenContentProps) {
  const accent = getTrackAccent(trackDef.id);
  const writtenLesson = trackDef.writtenLesson;

  if (!writtenLesson) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 p-8 text-center">
        <AnimatedIcon name="auto_stories" size={28} className="text-text-muted" />
        <p className="text-[12px] text-text-muted max-w-xs">
          O resumo escrito desta trilha ainda não foi produzido. Volte para &quot;Aula&quot; ou &quot;Aula + Resumo&quot;.
        </p>
      </div>
    );
  }

  const isFaculdade = trackDef.id === 'faculdade';
  const isVestibular = trackDef.id === 'vestibular';
  const isIngles = trackDef.id === 'ingles';
  const primaryHighlight = writtenLesson.explanationModes?.essencial;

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

          <p className="text-[14px] sm:text-[15px] text-text-secondary leading-relaxed font-normal">
            {writtenLesson.intro}
          </p>

          {primaryHighlight && (
            <div className="p-3.5 rounded-xl bg-surface-secondary/45 border border-border/60 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-medusa-primary" />
                <span className="text-[12px] font-bold text-text-primary">
                  {primaryHighlight.conceptSummary}
                </span>
              </div>
              <p className="text-[12.5px] text-text-secondary leading-relaxed">
                {primaryHighlight.keyTakeaway}
              </p>
              {primaryHighlight.depthNotes && primaryHighlight.depthNotes.length > 0 && (
                <div className="flex flex-col gap-1 pt-1 border-t border-border/40">
                  {primaryHighlight.depthNotes.map((note, idx) => (
                    <div key={idx} className="flex items-start gap-1.5 text-[11.5px] text-text-muted">
                      <span className="text-medusa-primary font-bold">•</span>
                      <span>{note}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </header>

        {/* 2. Fundamento Conceitual */}
        {writtenLesson.blocks.find((b) => b.type === 'concept') && (
          <section className="flex flex-col gap-2.5 pl-4 border-l-2 border-medusa-primary/60">
            <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-medusa-primary">
              Fundamento Central
            </span>
            <h2 className="text-lg font-bold text-text-primary">
              {writtenLesson.blocks.find((b) => b.type === 'concept')?.title}
            </h2>
            <p className="text-[13.5px] text-text-secondary leading-relaxed">
              {writtenLesson.blocks.find((b) => b.type === 'concept')?.body}
            </p>
          </section>
        )}

        {/* 3. Laboratório Interativo da Trilha */}
        <section aria-label="Laboratório Interativo" className="flex flex-col gap-5">
          {isFaculdade && <InteractiveOperationsLab />}
          {isVestibular && (
            <>
              <InteractiveWaveBlock />
              <InteractiveEnemElectromagneticSpectrum />
            </>
          )}
          {isIngles && (
            <>
              <InteractiveEnglishBlock />
              <InteractiveEnglishTimelineGrammar />
            </>
          )}
        </section>

        {/* 4. Fórmula / Estrutura-Chave */}
        {writtenLesson.blocks.find((b) => b.type === 'formula') && (
          <section className="flex flex-col gap-3 bg-surface-secondary/40 p-5 rounded-2xl border border-border/60">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-medusa-primary/20 text-[#18534B] dark:text-[#71DBD2] flex items-center justify-center text-[14px]">
                <AnimatedIcon name="functions" size={15} />
              </span>
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-text-primary">
                {writtenLesson.blocks.find((b) => b.type === 'formula')?.title}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-surface border border-border font-mono text-[17px] font-bold text-medusa-primary tracking-wide shadow-subtle flex items-baseline justify-between flex-wrap gap-2">
              <span>{writtenLesson.blocks.find((b) => b.type === 'formula')?.formula}</span>
              <span className="text-[11px] font-sans font-normal text-text-muted">
                {writtenLesson.blocks.find((b) => b.type === 'formula')?.formulaLabel}
              </span>
            </div>

            <p className="text-[13px] text-text-secondary leading-relaxed">
              {writtenLesson.blocks.find((b) => b.type === 'formula')?.body}
            </p>
          </section>
        )}

        {/* 5. Exemplos Práticos & Comparações */}
        {writtenLesson.blocks
          .filter((b) => ['example', 'application', 'comparison'].includes(b.type))
          .map((block) => (
            <section key={block.id} className="flex flex-col gap-2.5">
              <span className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-text-muted">
                {block.type === 'application'
                  ? 'Aplicação Prática'
                  : block.type === 'comparison'
                    ? 'Análise Comparativa'
                    : 'Exemplo Prático'}
              </span>
              <h3 className="text-base font-semibold text-text-primary">{block.title}</h3>
              <p className="text-[13px] text-text-secondary leading-relaxed">{block.body}</p>

              {block.items && block.items.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                  {block.items.map((item) => (
                    <div
                      key={item.label}
                      className="p-3.5 rounded-xl bg-surface border border-border/70 flex flex-col gap-1 shadow-subtle"
                    >
                      <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${accent.text}`}>
                        {item.label}
                      </span>
                      <span className="text-[12.5px] text-text-secondary leading-relaxed">{item.text}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}

        {/* 6. Ação Direta com a Medusa IA Unificada */}
        <div className="stagger-item flex items-center justify-between gap-4 flex-wrap p-5 rounded-2xl bg-surface border border-border/70 shadow-calm">
          <div className="space-y-1 max-w-md">
            <span className="text-[10px] font-mono uppercase tracking-wider text-medusa-primary font-bold flex items-center gap-1.5">
              <AnimatedIcon name="tutor" size={14} />
              Ficou alguma dúvida nesta aula?
            </span>
            <p className="text-[12.5px] text-text-secondary leading-relaxed">
              A Medusa IA já tem o contexto desta disciplina e pode dar mais exemplos, resolver exercícios ou criar uma revisão rápida.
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
