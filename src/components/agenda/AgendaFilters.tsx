'use client';

import React, { useState } from 'react';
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
  const [open, setOpen] = useState(false);
  const activeOption = FILTER_OPTIONS.find((f) => f.id === selectedDomain) || FILTER_OPTIONS[0];

  return (
    <div className="w-full flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="btn-interactive px-3 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] font-medium text-text-secondary hover:text-text-primary flex items-center gap-1.5 shadow-subtle"
        >
          <span className="material-symbols-outlined text-[16px]">filter_list</span>
          <span>Filtros</span>
          {selectedDomain !== 'all' && (
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-medusa-primary/20 text-text-primary font-semibold">
              {activeOption.label}
            </span>
          )}
          <span className="material-symbols-outlined text-[15px]">
            {open ? 'expand_less' : 'expand_more'}
          </span>
        </button>

        {selectedDomain !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectDomain('all')}
            className="text-[11.5px] text-text-muted hover:text-text-primary"
          >
            Limpar filtro
          </button>
        )}
      </div>

      {open && (
        <nav
          aria-label="Filtros por domínio"
          className="summary-item-rise flex items-center justify-between gap-3 flex-wrap p-3 rounded-2xl bg-surface/90 border border-border/70 shadow-subtle"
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
                  className={`btn-interactive px-3 py-1.5 rounded-full text-[12px] font-medium flex items-center gap-1.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                    isActive
                      ? 'bg-surface-elevated text-text-primary border border-medusa-primary/60 shadow-subtle font-semibold'
                      : 'text-text-muted hover:text-text-primary hover:bg-surface-secondary/70 border border-transparent'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px] opacity-80">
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
        </nav>
      )}
    </div>
  );
}
