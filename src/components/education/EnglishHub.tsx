'use client';

import React, { useState } from 'react';
import { TrackDefinition, TrackModuleItem } from './types';
import { CompletedActivityList } from './CompletedActivityList';
import { FsrsReviewDeck } from './FsrsReviewDeck';
import { EnglishDiagnosticV2 } from './EnglishDiagnosticV2';
import { EnglishShadowingStudio } from './EnglishShadowingStudio';
import { UnifiedTrackScheduleView } from './UnifiedTrackScheduleView';
import { getTrackAccent } from './trackAccent';
import { useEducationPanel } from '@/context/EducationPanelContext';

interface EnglishHubProps {
  trackDef: TrackDefinition;
  trackItems: TrackModuleItem[];
  onStartModule?: (moduleId: string) => void;
}

const LESSON_STATUS_ICON: Record<string, string> = {
  completed: 'check',
  current: 'play_arrow',
  locked: 'lock',
};

/**
 * Hub de Inglês — a unidade principal do curso é o MÓDULO, não a "sessão do dia".
 * Cada módulo expõe suas aulas (Aula 01, 02...) com status próprio. O módulo em progresso
 * abre expandido por padrão; os demais ficam recolhidos, mas continuam navegáveis via <details>.
 * Flashcards deliberadamente NÃO aparecem aqui — são uma capacidade à parte, acessada dentro do
 * fluxo da aula, para não competir visualmente com a hierarquia de módulos.
 */
export function EnglishHub({ trackDef, trackItems, onStartModule }: EnglishHubProps) {
  const [hubTab, setHubTab] = useState<'modulos' | 'cronograma'>('modulos');
  const accent = getTrackAccent(trackDef.id);
  const { openReviewModal } = useEducationPanel();
  const lessonStatusStyle: Record<string, string> = {
    completed: 'bg-medusa-support/20 text-[#1B502C] dark:text-medusa-support border-medusa-support/40',
    current: `${accent.softBg} ${accent.text} ${accent.softBorder}`,
    locked: 'bg-surface-secondary text-text-muted border-border/60',
  };
  const modulesWithLessons = trackItems.filter((m) => m.lessons && m.lessons.length > 0);

  const allLessons = modulesWithLessons.flatMap((m) => m.lessons ?? []);
  const completedLessons = allLessons.filter((l) => l.status === 'completed').length;
  const totalLessons = allLessons.length;
  const overallPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  const history = trackDef.completedLessonsHistory ?? [];

  const completedIds = trackItems.filter((m) => m.status === 'completed').map((m) => m.id);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-1 p-1 bg-surface-secondary/70 border border-border/60 rounded-xl w-fit">
        <button
          type="button"
          id="btn-english-tab-modulos"
          onClick={() => setHubTab('modulos')}
          aria-pressed={hubTab === 'modulos'}
          className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all ${
            hubTab === 'modulos'
              ? 'bg-surface text-text-primary shadow-subtle font-semibold'
              : 'text-text-muted hover:text-text-primary'
          }`}
        >
          Módulos &amp; Aulas
        </button>
        <button
          type="button"
          id="btn-english-tab-cronograma"
          onClick={() => setHubTab('cronograma')}
          aria-pressed={hubTab === 'cronograma'}
          className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all ${
            hubTab === 'cronograma'
              ? 'bg-surface text-text-primary shadow-subtle font-semibold'
              : 'text-text-muted hover:text-text-primary'
          }`}
        >
          Cronograma
        </button>
      </div>

      {hubTab === 'cronograma' ? (
        <UnifiedTrackScheduleView
          scopeTrack="ingles"
          completedModules={completedIds}
          onOpenModule={onStartModule}
        />
      ) : (
        <div className="flex flex-col gap-8">
      <EnglishDiagnosticV2 />
      {/* ================= MÓDULOS & AULAS — HIERARQUIA DO CURSO ================= */}
      <section aria-label="Módulos & Aulas do Curso" className="flex flex-col gap-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-mono font-medium uppercase tracking-widest text-text-muted">
              Módulos &amp; Aulas · {trackDef.name}
            </span>
            <div className="h-px bg-border/60 w-16" />
          </div>
          <span className="text-[11px] font-mono text-text-muted">
            {completedLessons}/{totalLessons} aulas · {overallPercent}% do curso
          </span>
        </div>

        <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-secondary/50 border border-border/60 text-[11.5px] text-text-secondary">
          <span className="material-symbols-outlined text-[16px] text-medusa-primary shrink-0">verified</span>
          <span>
            Sequência validada pelo <strong className="text-text-primary">Cambridge English Grammar Profile (EGP)</strong> e <strong className="text-text-primary">Council of Europe CEFR (A2 → B1 → B2)</strong>. Clique em qualquer módulo para estudar ou revisar.
          </span>
        </div>

        {/* Barra de progresso geral do curso (não por sessão isolada) */}
        <div className="h-1.5 rounded-full bg-surface-secondary/80 border border-border/40 overflow-hidden">
          <div
            className={`h-full rounded-full ${accent.solidBg} transition-all duration-700 ease-out`}
            style={{ width: `${overallPercent}%` }}
          />
        </div>

        <div className="grid grid-cols-1 gap-3">
          {modulesWithLessons.map((mod) => {
            const lessons = mod.lessons ?? [];
            const modCompleted = lessons.filter((l) => l.status === 'completed').length;
            const isModCompleted = lessons.length > 0 && modCompleted === lessons.length;
            const isActiveModule = !isModCompleted && (mod.status === 'in_progress' || mod.status === 'completed');
            const resumeLesson = lessons.find((l) => l.status === 'current');

            return (
              <details
                key={mod.id}
                open={isActiveModule}
                className={`group rounded-xl border transition-all ${
                  isActiveModule
                    ? `bg-surface ${accent.activeBorder} shadow-calm`
                    : isModCompleted
                    ? 'bg-surface/70 border-border/60'
                    : 'bg-surface-secondary/40 border-border/40 opacity-80'
                }`}
              >
                <summary className="cursor-pointer list-none p-4 sm:p-5 flex items-center justify-between gap-3 select-none">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center text-[11px] font-mono font-bold flex-shrink-0 border ${
                        isModCompleted
                          ? 'bg-medusa-support/20 text-[#1B502C] dark:text-medusa-support border-medusa-support/40'
                          : isActiveModule
                          ? `${accent.softBg} ${accent.text} ${accent.softBorder}`
                          : 'bg-surface-secondary text-text-muted border-border/60'
                      }`}
                    >
                      {isModCompleted ? (
                        <span className="material-symbols-outlined text-[16px]">check</span>
                      ) : (
                        <span className="material-symbols-outlined text-[16px]">
                          {isActiveModule ? 'auto_stories' : 'lock'}
                        </span>
                      )}
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-text-muted">{mod.code}</span>
                        <span className="text-text-muted/40">•</span>
                        <span className="text-[11px] font-mono text-text-secondary">
                          {modCompleted}/{lessons.length} aulas
                        </span>
                      </div>
                      <h4 className="text-[14px] font-semibold text-text-primary tracking-tight truncate">
                        {mod.title}
                      </h4>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        openReviewModal({
                          id: mod.id,
                          title: mod.title,
                          subtitle: mod.code,
                          completedAt: mod.date,
                        });
                      }}
                      className="px-2.5 py-1 rounded-full bg-surface-secondary border border-border/70 hover:border-medusa-primary/60 text-[11px] font-mono text-text-primary transition-colors"
                    >
                      Revisar
                    </button>
                    {onStartModule && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onStartModule(mod.id);
                        }}
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 ${accent.solidBg} ${accent.solidText} hover:opacity-95`}
                      >
                        <span className="material-symbols-outlined text-[14px]">play_arrow</span>
                        <span>Abrir aula</span>
                      </button>
                    )}
                    {isActiveModule && resumeLesson && !onStartModule && (
                      <span className={`hidden sm:inline text-[11px] font-semibold ${accent.text} ${accent.softBg} px-2.5 py-0.5 rounded-full border ${accent.softBorder}`}>
                        Retomar: {resumeLesson.title}
                      </span>
                    )}
                    <span className="material-symbols-outlined text-[18px] text-text-muted transition-transform group-open:rotate-180">
                      expand_more
                    </span>
                  </div>
                </summary>

                <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-1 flex flex-col gap-1.5 border-t border-border/50">
                  {lessons.map((lesson, li) => (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => onStartModule?.(mod.id)}
                      className={`w-full text-left flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border text-[13px] transition-colors hover:border-medusa-primary/50 ${
                        lesson.status === 'current'
                          ? `${accent.softBorder} ${accent.softBg}`
                          : 'border-transparent hover:bg-surface-secondary/50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center border flex-shrink-0 ${lessonStatusStyle[lesson.status]}`}
                        >
                          <span className="material-symbols-outlined text-[12px]">
                            {LESSON_STATUS_ICON[lesson.status]}
                          </span>
                        </span>
                        <span
                          className={`truncate ${
                            lesson.status === 'locked' ? 'text-text-muted' : 'text-text-primary'
                          }`}
                        >
                          Aula {String(li + 1).padStart(2, '0')} · {lesson.title}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-text-muted flex-shrink-0">
                        {lesson.durationMinutes} min
                      </span>
                    </button>
                  ))}
                </div>
              </details>
            );
          })}
        </div>
      </section>

      {/* ================= ESTÚDIO SHADOWING + REVISÃO FSRS ================= */}
      <EnglishShadowingStudio />

      <FsrsReviewDeck domain="ingles" defaultSubject="Inglês A2/B1" />

      {/* ================= MINHAS AULAS — HISTÓRICO PARA REVISÃO ================= */}
      <CompletedActivityList
        sectionId="my-lessons-history"
        title="Minhas Aulas · Concluídas"
        accent={accent}
        items={history.map((rec) => ({
          id: rec.id,
          title: rec.title,
          subtitle: rec.moduleTitle,
          completedAt: rec.completedAt,
          durationMinutes: rec.durationMinutes,
        }))}
      />
        </div>
      )}
    </div>
  );
}
