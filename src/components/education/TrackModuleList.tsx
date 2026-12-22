'use client';

import React from 'react';
import { TrackModuleItem } from './types';
import { TrackAccentClasses } from './trackAccent';

interface TrackModuleListProps {
  title: string;
  domainLabel: string;
  items: TrackModuleItem[];
  accent: TrackAccentClasses;
  onSelectModule?: (item: TrackModuleItem) => void;
  onReviewModule?: (item: TrackModuleItem) => void;
}

/**
 * Lista clicável de aulas/módulos — cada unidade pode ser aberta diretamente no Modo Aula
 * ou revisada em tela cheia.
 */
export function TrackModuleList({
  title,
  domainLabel,
  items,
  accent,
  onSelectModule,
  onReviewModule,
}: TrackModuleListProps) {
  return (
    <section aria-label={title} className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-mono font-medium uppercase tracking-widest text-text-muted">
            {title}
          </span>
          <div className="h-px bg-border/60 w-16" />
        </div>
        <span className="text-[11px] font-mono text-text-muted">{domainLabel}</span>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {items.map((item, idx) => {
          const isItemCompleted = item.status === 'completed';
          const isItemActive = item.status === 'in_progress';

          return (
            <div
              key={item.id}
              role={onSelectModule ? 'button' : undefined}
              tabIndex={onSelectModule ? 0 : undefined}
              onClick={() => onSelectModule?.(item)}
              onKeyDown={(e) => {
                if (onSelectModule && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onSelectModule(item);
                }
              }}
              className={`group p-4 sm:p-5 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                onSelectModule ? 'cursor-pointer hover:-translate-y-0.5 hover:border-medusa-primary/60' : ''
              } ${
                isItemActive
                  ? `bg-surface ${accent.activeBorder} shadow-calm`
                  : isItemCompleted
                    ? 'bg-surface/80 border-border/60 hover:bg-surface'
                    : 'bg-surface/60 border-border/50 hover:bg-surface'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-[11px] font-mono font-bold flex-shrink-0 ${
                    isItemCompleted
                      ? 'bg-medusa-support/20 text-[#1B502C] dark:text-medusa-support border border-medusa-support/40'
                      : isItemActive
                        ? `${accent.softBg} ${accent.text} border ${accent.softBorder}`
                        : 'bg-surface-secondary text-text-secondary border border-border/60'
                  }`}
                >
                  {isItemCompleted ? (
                    <span className="material-symbols-outlined text-[16px]">check</span>
                  ) : (
                    `0${idx + 1}`
                  )}
                </div>

                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-mono text-text-muted">{item.code}</span>
                    <span className="text-text-muted/40">•</span>
                    <span className="text-[11px] font-mono text-text-secondary">{item.date}</span>
                  </div>
                  <h4 className="text-[14px] font-semibold text-text-primary tracking-tight group-hover:text-medusa-primary transition-colors">
                    {item.title}
                  </h4>
                </div>
              </div>

              <div className="flex items-center gap-2.5 sm:justify-end text-[11px] font-mono text-text-muted shrink-0">
                <span>{item.duration}</span>
                {isItemCompleted && onReviewModule && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onReviewModule(item);
                    }}
                    className="px-2.5 py-1 rounded-full bg-surface-secondary border border-border/70 hover:border-medusa-primary/60 text-text-primary font-medium transition-colors"
                  >
                    Revisar
                  </button>
                )}
                {onSelectModule && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectModule(item);
                    }}
                    className={`px-3 py-1 rounded-full font-semibold flex items-center gap-1 transition-opacity hover:opacity-95 ${
                      isItemActive
                        ? `${accent.solidBg} ${accent.solidText}`
                        : `${accent.softBg} ${accent.text} border ${accent.softBorder}`
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]">play_arrow</span>
                    <span>{isItemCompleted ? 'Reabrir aula' : 'Abrir aula'}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
