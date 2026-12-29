/**
 * Medusa — Agenda Header
 *
 * Cabeçalho de navegação temporal e controle de visualizações.
 * Suporta Dia, Semana, Mês e Lista, botão Hoje, adição rápida, atalhos de teclado
 * e badge explícita de honestidade do estado local.
 */

'use client';

import { m } from 'framer-motion';
import { useSystemReducedMotion } from '@/lib/useSystemReducedMotion';
import { motionSpring } from '@/lib/medusaMotion';

import React, { useEffect } from 'react';
import { AgendaDomain, AgendaViewMode } from '@/types/agenda';
import { formatPeriodLabel, getWeekDays } from './agendaHelpers';

interface AgendaHeaderProps {
  currentDate: Date;
  viewMode: AgendaViewMode;
  onChangeViewMode: (mode: AgendaViewMode) => void;
  onPrevDate: () => void;
  onNextDate: () => void;
  onToday: () => void;
  onOpenAddDrawer: () => void;
  onOpenCategoryModal: () => void;
  filtersOpen?: boolean;
  onToggleFilters?: () => void;
  selectedDomain?: AgendaDomain | 'all';
}

export function AgendaHeader({
  currentDate,
  viewMode,
  onChangeViewMode,
  onPrevDate,
  onNextDate,
  onToday,
  onOpenAddDrawer,
  onOpenCategoryModal,
  filtersOpen = false,
  onToggleFilters,
  selectedDomain = 'all',
}: AgendaHeaderProps) {
  const reduced = useSystemReducedMotion();
  const periodLabel = formatPeriodLabel(currentDate, viewMode);
  const week = viewMode === 'semana' ? getWeekDays(currentDate) : null;
  const shortDate = (day: Date) => day.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  const visiblePeriod = week ? `${shortDate(week[0])} – ${shortDate(week[6])}` : periodLabel;

  // Suporte a atalhos de teclado (t = hoje, setas = anterior/próximo, 1-4 = modos)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.key.toLowerCase() === 't') {
        e.preventDefault();
        onToday();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onPrevDate();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onNextDate();
      } else if (e.key === '1') {
        onChangeViewMode('semana');
      } else if (e.key === '2') {
        onChangeViewMode('dia');
      } else if (e.key === '3') {
        onChangeViewMode('mes');
      } else if (e.key === '4') {
        onChangeViewMode('lista');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onToday, onPrevDate, onNextDate, onChangeViewMode]);

  return (
    <header className="orbita-agenda-header flex flex-col gap-2 pb-3 border-b border-border/60">
      <div className="orbita-agenda-toolbar flex flex-wrap items-center justify-between gap-2">
        {/* Bloco de Navegação Temporal */}
        <div className="orbita-agenda-period flex items-center gap-2 sm:gap-3 flex-wrap">
          <div className="flex items-center gap-1 bg-surface border border-border/70 rounded-xl p-1 shadow-subtle">
            <button
              type="button"
              onClick={onPrevDate}
              aria-label="Período anterior"
              title="Período anterior (Seta para a esquerda)"
              className="btn-interactive p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-secondary transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
            </button>

            <button
              type="button"
              onClick={onToday}
              aria-label="Ir para Hoje"
              title="Ir para o dia atual (Tecla T)"
              className="btn-interactive px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium text-text-primary hover:bg-surface-secondary transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
            >
              Hoje
            </button>

            <button
              type="button"
              onClick={onNextDate}
              aria-label="Próximo período"
              title="Próximo período (Seta para a direita)"
              className="btn-interactive p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-secondary transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </button>
          </div>

          <h1 aria-label={periodLabel} title={periodLabel} className="text-lg sm:text-2xl font-bold tracking-tight text-text-primary select-none capitalize">
            {visiblePeriod}
          </h1>
        </div>

        {/* Bloco de Ações e Modos de Visualização (Semana em primeiro + Filtros integrado no cabeçalho!) */}
        <div className="orbita-agenda-controls flex items-center gap-2 flex-wrap self-start sm:self-center">
          <div
            role="tablist"
            aria-label="Modo de visualização da agenda"
            className="orbita-agenda-modes flex items-center bg-surface border border-border/70 rounded-xl p-1 shadow-subtle"
          >
            {[
              { id: 'semana', label: 'Semana' },
              { id: 'dia', label: 'Dia' },
              { id: 'mes', label: 'Mês' },
              { id: 'lista', label: 'Lista' },
            ].map((v) => {
              const isActive = viewMode === v.id;
              return (
                <button
                  key={v.id}
                  id={`btn-view-${v.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onChangeViewMode(v.id as AgendaViewMode)}
                  className={`motion-nav-item relative px-2.5 py-1 rounded-lg text-[11.5px] font-medium transition-colors duration-75 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none ${
                    isActive
                      ? 'text-text-primary font-semibold'
                      : 'text-text-muted hover:text-text-primary hover:bg-surface-secondary/50'
                  }`}
                >
                  {isActive && <m.span aria-hidden="true" layoutId={reduced ? undefined : 'agenda-view-selection'} transition={motionSpring.precise} className="motion-selection" />}
                  <span>{v.label}</span>
                </button>
              );
            })}
          </div>

          {onToggleFilters && (
            <button
              type="button"
              onClick={onToggleFilters}
              aria-expanded={filtersOpen}
              aria-label="Filtrar agenda por domínio"
              className={`p-2 rounded-xl border text-[12px] font-medium shadow-subtle flex items-center gap-1.5 transition-colors duration-75 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none ${
                filtersOpen || selectedDomain !== 'all'
                  ? 'bg-surface-elevated border-medusa-primary/60 text-text-primary'
                  : 'bg-surface border-border/70 text-text-secondary hover:text-text-primary'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">filter_list</span>
              <span className="inline">Filtros</span>
              {selectedDomain !== 'all' && (
                <span className="w-1.5 h-1.5 rounded-full bg-medusa-primary" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCategoryModal}
            title="Gerenciar categorias e paleta de cores"
            aria-label="Gerenciar categorias e cores"
            className="p-2 rounded-xl bg-surface border border-border/70 hover:border-border text-text-secondary hover:text-text-primary shadow-subtle flex items-center gap-1.5 text-[12px] font-medium transition-colors duration-75 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
          >
            <span className="material-symbols-outlined text-[16px]">palette</span>
            <span className="inline">Cores</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddDrawer}
            aria-label="Adicionar compromisso à agenda"
            className="orbita-agenda-add px-3 py-2 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold hover:brightness-105 shadow-calm flex items-center gap-1 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none transition-colors duration-75"
          >
            <span className="material-symbols-outlined text-[17px]">add</span>
            <span>Adicionar</span>
          </button>
        </div>
      </div>
    </header>
  );
}
