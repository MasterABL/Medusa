/**
 * Medusa — Month View
 *
 * Visão macro em grid mensal (7 colunas x 6 semanas).
 * Apresenta distribuição dos compromissos, prazos e rotinas com badges coloridas
 * e indicador de overflow (+N). Ao clicar em uma data, direciona para o Day View.
 */

'use client';

import React, { useState } from 'react';
import { AgendaCategory, AgendaItem } from '@/types/agenda';
import { getMonthDays, WEEK_DAY_NAMES } from './agendaHelpers';
import { formatDateISO } from './agendaFixtures';
import { getTodayBrtIso } from '@/lib/dateBrt';
import { useShell } from '@/context/ShellContext';
import { getPastelThemeStyle } from './palette';
import { NATIONAL_HOLIDAYS_MAP } from '@/fixtures/medusaRealSeed';

interface MonthViewProps {
  currentDate: Date;
  items: AgendaItem[];
  categories: AgendaCategory[];
  onSelectDate: (date: Date) => void;
  onSelectItem: (item: AgendaItem) => void;
}

export function MonthView({
  currentDate,
  items,
  categories: _categories,
  onSelectDate,
  onSelectItem,
}: MonthViewProps) {
  const { theme } = useShell();
  const [expandedDate, setExpandedDate] = useState<string | null>(null);
  const monthCells = getMonthDays(currentDate);

  const daysHeader = [
    WEEK_DAY_NAMES[1], // Seg
    WEEK_DAY_NAMES[2], // Ter
    WEEK_DAY_NAMES[3], // Qua
    WEEK_DAY_NAMES[4], // Qui
    WEEK_DAY_NAMES[5], // Sex
    WEEK_DAY_NAMES[6], // Sáb
    WEEK_DAY_NAMES[0], // Dom
  ];

  const todayStr = getTodayBrtIso();
  const selectedDateStr = formatDateISO(currentDate);

  return (
    <div className="orbita-month bg-surface border border-border/70 flex flex-col">
      {/* Cabeçalho dos Dias da Semana */}
      <div className="grid grid-cols-7 border-b border-border/70 pb-2 text-center">
        {daysHeader.map((d) => (
          <div
            key={d.short}
            className="text-[11px] sm:text-[12px] font-mono uppercase tracking-wider text-text-muted font-medium"
          >
            {d.short}
          </div>
        ))}
      </div>

      {/* Grid de Células do Mês */}
      <div className="orbita-month-grid grid grid-cols-7">
        {monthCells.map((cell, idx) => {
          const cellDateStr = formatDateISO(cell.date);
          const isToday = cellDateStr === todayStr;
          const isSelected = cellDateStr === selectedDateStr;
          const isCurrentMonth = cell.isCurrentMonth;
          const dayItems = items.filter((it) => it.date === cellDateStr);

          // Feriado ou exame oficial do dia
          const holidayName = NATIONAL_HOLIDAYS_MAP[cellDateStr];
          const isEnemExamDay = cellDateStr === '2026-11-08' || cellDateStr === '2026-11-15';
          const hasExam = isEnemExamDay || dayItems.some((it) => it.title.includes('ENEM') || it.title.includes('Prova'));

          // Máximo 2 pílulas por célula para estética minimalista calma
          const MAX_VISIBLE = 2;
          const visibleItems = expandedDate === cellDateStr ? dayItems : dayItems.slice(0, MAX_VISIBLE);
          const overflowCount = Math.max(0, dayItems.length - MAX_VISIBLE);

          return (
            <div
              key={idx}
              data-date={cellDateStr}
              className={`orbita-month-cell min-w-0 min-h-[88px] sm:min-h-[108px] p-1.5 sm:p-2 rounded-xl border text-left flex flex-col justify-between transition-all duration-160 ${
                isSelected
                  ? 'ring-2 ring-medusa-primary border-medusa-primary/60 bg-surface-elevated shadow-subtle'
                  : isCurrentMonth
                  ? 'bg-surface border-border/60 hover:border-border hover:bg-surface-secondary/40 shadow-subtle'
                  : 'bg-surface-secondary/20 border-border/30 opacity-40 hover:opacity-70'
              }`}
            >
              {/* Topo da Célula: Número do Dia + Indicador Sutil de Feriado/Exame */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => onSelectDate(cell.date)} aria-label={`Selecionar ${cell.date.getDate()} de ${cell.date.toLocaleDateString('pt-BR', { month: 'long' })}`} className={`text-[11px] sm:text-[12px] font-mono font-bold w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                      isToday
                        ? 'bg-medusa-primary text-[#1C2420] shadow-sm'
                        : isSelected
                        ? 'bg-[#18534B]/15 text-[#18534B] dark:text-medusa-primary'
                        : 'text-text-secondary'
                    }`}
                  >
                    {cell.date.getDate()}
                  </button>

                  {/* Indicador de Feriado ou Exame */}
                  {hasExam ? (
                    <span
                      title={isEnemExamDay ? 'Exame Oficial ENEM 2026' : 'Prova Oficial / Prazo Fatal'}
                      className="w-1.5 h-1.5 rounded-full bg-[#E11D48] flex-shrink-0 animate-pulse"
                    />
                  ) : holidayName ? (
                    <span
                      title={`Feriado: ${holidayName}`}
                      className="w-1.5 h-1.5 rounded-full bg-[#EA580C] flex-shrink-0"
                    />
                  ) : null}
                </div>

                {dayItems.length > 0 && (
                  <span className="text-[10px] font-mono text-text-muted hidden sm:inline tabular-nums">
                    {dayItems.length}
                  </span>
                )}
              </div>

              {/* Lista Compacta de no máximo 2 Pílulas Pastéis com ponto semântico */}
              <div className="flex flex-col gap-1 min-w-0 overflow-hidden my-1 flex-1 justify-start">
                {visibleItems.map((item) => {
                  const colorStyle = getPastelThemeStyle(item.colorId, theme);

                  return (
                    <button
                      type="button"
                      key={item.id}
                      data-status={item.status}
                      aria-label={`${item.title}, ${item.status === 'completed' ? 'concluído' : item.status === 'cancelled' ? 'cancelado' : 'agendado'}`}
                      onClick={() => onSelectItem(item)}
                      title={`${item.title} (${item.startTime || 'Dia todo'}) · ${item.status === 'completed' ? 'concluído' : item.status === 'cancelled' ? 'cancelado' : 'agendado'}`}
                      style={{
                        backgroundColor: colorStyle.bg,
                        borderColor: colorStyle.border,
                        color: colorStyle.text,
                      }}
                      className={`text-[10px] font-medium px-1.5 py-0.5 rounded border truncate flex items-center gap-1 hover:brightness-95 transition-all shadow-subtle group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${item.status === 'completed' ? 'opacity-85 line-through' : ''}`}
                    >
                      {item.status === 'completed' ? <span aria-hidden="true" className="material-symbols-outlined text-[11px] shrink-0 font-bold">check</span> : <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: colorStyle.accent }} />}
                      <span className="truncate">{item.title}</span>
                    </button>
                  );
                })}

                {/* Badge de Overflow (+N mais) */}
                {overflowCount > 0 && (
                  <button type="button" onClick={(event) => { event.stopPropagation(); setExpandedDate(expandedDate === cellDateStr ? null : cellDateStr); }} aria-expanded={expandedDate === cellDateStr} aria-label={`${expandedDate === cellDateStr ? 'Ocultar' : `Mostrar ${overflowCount}`} mais compromissos de ${cell.date.toLocaleDateString('pt-BR')}`} className="text-[9px] font-mono font-semibold text-text-secondary px-1.5 py-0.5 rounded bg-surface-subtle self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring hover:bg-surface-secondary">
                    {expandedDate === cellDateStr ? 'Mostrar menos' : `+${overflowCount} mais`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
