'use client';

import React from 'react';
import { AgendaDomain } from '@/types/agenda';

interface AgendaFiltersProps {
  selectedDomain: AgendaDomain | 'all';
  onSelectDomain: (domain: AgendaDomain | 'all') => void;
  countsByDomain?: Record<string, number>;
  showRoutine?: boolean;
  onToggleRoutine?: (show: boolean) => void;
}

const FILTER_OPTIONS: { id: AgendaDomain | 'all'; label: string; icon: string }[] = [
  { id: 'all', label: 'Todos', icon: 'grid_view' },
  { id: 'education', label: 'Estudo', icon: 'school' },
  { id: 'work', label: 'TOPPAN', icon: 'business_center' },
  { id: 'finance', label: 'Finanças', icon: 'account_balance_wallet' },
  { id: 'body', label: 'Bem-estar', icon: 'water_drop' },
  { id: 'personal', label: 'Pessoal', icon: 'favorite' },
];

export function AgendaFilters({
  selectedDomain,
  onSelectDomain,
  countsByDomain,
  showRoutine = true,
  onToggleRoutine,
}: AgendaFiltersProps) {
  return (
    <nav
      aria-label="Filtros por domínio"
      className="orbita-agenda-filters summary-item-rise flex items-center justify-between gap-2.5 flex-wrap px-3 py-2.5 rounded-2xl bg-surface/95 border border-border/70 shadow-subtle"
    >
      <div className="flex items-center gap-1.5 flex-wrap">
        {FILTER_OPTIONS.map((opt) => {
          const isActive = selectedDomain === opt.id;
          const count = countsByDomain ? countsByDomain[opt.id] : undefined;

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectDomain(opt.id)}
              aria-pressed={isActive}
              data-filter={opt.id}
              className={`px-2.5 py-1 rounded-full text-[11.5px] font-medium flex items-center gap-1 transition-colors duration-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                isActive
                  ? 'bg-surface-elevated text-text-primary border border-medusa-primary/60 shadow-subtle font-semibold'
                  : 'text-text-muted hover:text-text-primary hover:bg-surface-secondary/70 border border-transparent'
              }`}
            >
              <span className="material-symbols-outlined text-[14px] opacity-80">
                {opt.icon}
              </span>
              <span>{opt.label}</span>
              {count !== undefined && count > 0 && (
                <span className="text-[10px] font-mono px-1.5 rounded-full bg-surface-subtle text-text-muted">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        {selectedDomain !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectDomain('all')}
            className="text-[11px] text-text-muted hover:text-text-primary"
          >
            Limpar
          </button>
        )}

        {onToggleRoutine && (
          <label className="flex items-center gap-1.5 text-[11.5px] text-text-muted cursor-pointer select-none pl-2 border-l border-border/60">
            <input
              type="checkbox"
              checked={showRoutine}
              onChange={(e) => onToggleRoutine(e.target.checked)}
              className="rounded text-medusa-primary focus:ring-focus-ring w-3.5 h-3.5"
            />
            <span>Rotina diária</span>
          </label>
        )}
      </div>
    </nav>
  );
}
