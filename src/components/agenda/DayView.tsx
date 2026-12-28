/**
 * Medusa — Day View
 *
 * Visão operacional principal da Agenda (06:00 às 23:00).
 * Grid vertical proporcional com marcadores de hora, faixa all-day e deadlines,
 * blocos de evento/foco/rotina, indicador temporal Now, cálculo de tempo livre
 * e alertas visuais de conflito com duração real.
 */

'use client';

import React from 'react';
import { AgendaCategory, AgendaItem, TimeConflict } from '@/types/agenda';
import { EventBlock } from './EventBlock';
import { FreeTimeSlot } from './FreeTimeSlot';
import { NowIndicator } from './NowIndicator';
import {
  calculateFreeTimeSlots,
  detectTimeConflicts,
  layoutConflictColumns,
  parseTimeToMinutes,
} from './agendaHelpers';
import { formatDateISO } from './agendaFixtures';
import { isBrtToday } from './agendaHelpers';
import { useShell } from '@/context/ShellContext';
import { getPastelThemeStyle } from './palette';
import { playFeedback } from '@/lib/audioFeedback';

interface DayViewProps {
  currentDate: Date;
  items: AgendaItem[];
  categories: AgendaCategory[];
  selectedItemId?: string | null;
  onSelectItem: (item: AgendaItem) => void;
  onDoubleClickItem?: (item: AgendaItem) => void;
  onContextMenu?: (item: AgendaItem) => void;
  onRescheduleItem?: (itemId: string, newDate: string, newStartTime: string, newEndTime: string) => void;
  onSelectSlot?: (startTime: string, endTime: string) => void;
}

export function DayView({
  currentDate,
  items,
  categories,
  selectedItemId,
  onSelectItem,
  onDoubleClickItem,
  onContextMenu,
  onRescheduleItem,
  onSelectSlot,
}: DayViewProps) {
  const { theme, triggerIslandNotification } = useShell();
  const dateStr = formatDateISO(currentDate);
  const isToday = isBrtToday(currentDate);

  // Horários operacionais: 06:00 às 23:00 (17 horas total = 1020 minutos)
  const START_HOUR = 6;
  const END_HOUR = 23;
  const TOTAL_HOURS = END_HOUR - START_HOUR;
  const TOTAL_MINUTES = TOTAL_HOURS * 60;

  // Estado de Arrastar e Soltar no Dia (Drag & Drop)
  const [dragState, setDragState] = React.useState<{
    item: AgendaItem;
    startTime: string;
    endTime: string;
    duration: number;
    clampedMin: number;
    hasConflict: boolean;
    conflictTitle?: string;
  } | null>(null);

  const dragRef = React.useRef<{
    item: AgendaItem;
    startX: number;
    startY: number;
    duration: number;
    isDragging: boolean;
  } | null>(null);

  const handlePointerDown = React.useCallback(
    (e: React.PointerEvent, item: AgendaItem) => {
      if (e.button !== 0 || item.allDay || !item.startTime || !item.endTime) return;
      const startMin = parseTimeToMinutes(item.startTime);
      const endMin = parseTimeToMinutes(item.endTime);
      const duration = item.durationMinutes || (endMin - startMin);

      dragRef.current = {
        item,
        startX: e.clientX,
        startY: e.clientY,
        duration,
        isDragging: false,
      };

      const handlePointerMove = (moveEv: PointerEvent) => {
        if (!dragRef.current) return;
        const dist = Math.hypot(moveEv.clientX - dragRef.current.startX, moveEv.clientY - dragRef.current.startY);
        if (dist <= 6 && !dragRef.current.isDragging) return;

        dragRef.current.isDragging = true;

        const timelineEl = document.getElementById('day-view-timeline-area');
        if (!timelineEl) return;
        const rect = timelineEl.getBoundingClientRect();

        const relY = Math.min(rect.height, Math.max(0, moveEv.clientY - rect.top));
        const minuteFromStart = (relY / rect.height) * TOTAL_MINUTES;
        const snappedMin = Math.round(minuteFromStart / 15) * 15;
        const maxStart = TOTAL_MINUTES - dragRef.current.duration;
        const clampedMin = Math.max(0, Math.min(maxStart, snappedMin));

        const startHourMin = START_HOUR * 60 + clampedMin;
        const endHourMin = startHourMin + dragRef.current.duration;
        const targetStartTime = `${String(Math.floor(startHourMin / 60)).padStart(2, '0')}:${String(startHourMin % 60).padStart(2, '0')}`;
        const targetEndTime = `${String(Math.floor(endHourMin / 60)).padStart(2, '0')}:${String(endHourMin % 60).padStart(2, '0')}`;

        const dayItems = items.filter(
          (it) => it.date === dateStr && it.id !== item.id && !it.id.startsWith(item.id) && it.startTime && it.endTime
        );
        const overlap = dayItems.find(
          (it) => it.startTime! < targetEndTime && targetStartTime < it.endTime!
        );

        setDragState({
          item,
          startTime: targetStartTime,
          endTime: targetEndTime,
          duration: dragRef.current.duration,
          clampedMin,
          hasConflict: Boolean(overlap),
          conflictTitle: overlap?.title,
        });
      };

      const handlePointerUp = (upEv: PointerEvent) => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('pointercancel', handlePointerUp);

        if (dragRef.current?.isDragging && onRescheduleItem) {
          const timelineEl = document.getElementById('day-view-timeline-area');
          if (timelineEl) {
            const rect = timelineEl.getBoundingClientRect();
            const relY = Math.min(rect.height, Math.max(0, upEv.clientY - rect.top));
            const minuteFromStart = (relY / rect.height) * TOTAL_MINUTES;
            const snappedMin = Math.round(minuteFromStart / 15) * 15;
            const maxStart = TOTAL_MINUTES - dragRef.current.duration;
            const clampedMin = Math.max(0, Math.min(maxStart, snappedMin));

            const startHourMin = START_HOUR * 60 + clampedMin;
            const endHourMin = startHourMin + dragRef.current.duration;
            const targetStartTime = `${String(Math.floor(startHourMin / 60)).padStart(2, '0')}:${String(startHourMin % 60).padStart(2, '0')}`;
            const targetEndTime = `${String(Math.floor(endHourMin / 60)).padStart(2, '0')}:${String(endHourMin % 60).padStart(2, '0')}`;

            onRescheduleItem(dragRef.current.item.id, dateStr, targetStartTime, targetEndTime);
            triggerIslandNotification({
              title: 'Evento Movido',
              desc: `${targetStartTime}–${targetEndTime}`,
              badge: 'Agenda',
              state: 'success',
              durationMs: 2000,
            });
            playFeedback('ready');
          }
        }
        dragRef.current = null;
        setDragState(null);
      };

      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);
    },
    [dateStr, items, onRescheduleItem, triggerIslandNotification, TOTAL_MINUTES, START_HOUR]
  );

  // Filtrar itens do dia
  const dayItems = items.filter((it) => it.date === dateStr);

  // Separar All-Day / Deadlines dos itens agendados na timeline
  const allDayAndDeadlines = dayItems.filter(
    (it) => it.allDay || it.kind === 'deadline' || !it.startTime
  );

  const timedItems = dayItems.filter(
    (it) => !it.allDay && it.kind !== 'deadline' && it.startTime && it.endTime
  );

  // Detecção de conflitos no dia (para badges/tooltip de duração)
  const conflicts = detectTimeConflicts(dayItems);

  // Colunas de composição para 1..N eventos concorrentes (ver agendaHelpers.ts —
  // achado de auditoria: a versão anterior só tratava o caso binário de 2 eventos com
  // deslocamentos fixos em px, quebrando legibilidade com 3+ eventos concorrentes).
  const conflictColumns = layoutConflictColumns(dayItems);

  // Cálculo de intervalos livres (>= 30 min)
  const freeSlots = calculateFreeTimeSlots(dayItems, START_HOUR, END_HOUR);

  // Lista de horas para as linhas do grid
  const hours = Array.from({ length: TOTAL_HOURS + 1 }, (_, i) => START_HOUR + i);
  const HOUR_ROW_PX = 64;
  const GRID_HEIGHT_PX = TOTAL_HOURS * HOUR_ROW_PX;

  const dayHeaderLabel = currentDate.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  });

  // Encontra o conflito associado a um item específico (se houver)
  const getItemConflict = (item: AgendaItem): TimeConflict | undefined => {
    return conflicts.find(
      (c) => c.itemA.id === item.id || c.itemB.id === item.id
    );
  };

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* Faixa Superior: All-Day & Deadlines */}
      {allDayAndDeadlines.length > 0 && (
        <div className="bg-surface rounded-2xl border border-border/70 p-3.5 sm:p-4 shadow-subtle flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[10.5px] font-mono uppercase tracking-wider text-text-muted flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[14px]">flag</span>
              <span>Dia Todo &amp; Prazos ({allDayAndDeadlines.length})</span>
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap pt-0.5">
            {allDayAndDeadlines.map((item) => {
              const colorStyle = getPastelThemeStyle(item.colorId, theme);
              const isSelected = selectedItemId === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectItem(item)}
                  onDoubleClick={() => onDoubleClickItem?.(item)}
                  style={{
                    backgroundColor: colorStyle.bg,
                    borderColor: isSelected ? colorStyle.accent : colorStyle.border,
                    color: colorStyle.text,
                  }}
                  className={`btn-interactive px-3 py-1.5 rounded-xl border text-[11.5px] sm:text-[12px] font-medium flex items-center gap-2 shadow-subtle transition-all ${
                    isSelected ? 'ring-2 ring-medusa-primary shadow-calm' : ''
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">
                    {item.kind === 'deadline' ? 'flag' : 'event'}
                  </span>
                  <span className="font-semibold">{item.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Redesign Modo Dia: Tabela limpa em 2 colunas dedicadas (Horário | Eventos), alinhada igual Semana/Mês */}
      <div className="bg-surface rounded-2xl border border-border/70 shadow-calm overflow-hidden">
        {/* Cabeçalho fixo de 2 colunas */}
        <div className="grid grid-cols-[64px_1fr] sm:grid-cols-[80px_1fr] border-b border-border/70 bg-surface-secondary/50">
          <div className="px-2 py-2.5 text-[10.5px] font-mono uppercase tracking-wider text-text-muted text-right border-r border-border/60">
            Hora
          </div>
          <div className="px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  isToday ? 'bg-[#94DFC8] living-pulse' : 'bg-border-strong'
                }`}
              />
              <span className="text-[13px] font-semibold text-text-primary capitalize truncate">
                {dayHeaderLabel}
              </span>
              {isToday && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#94DFC8]/25 text-[#2E7D6A] dark:text-[#94DFC8]">
                  Hoje
                </span>
              )}
            </div>
            <span className="text-[11px] font-mono text-text-muted shrink-0">
              {timedItems.length === 0
                ? 'Dia livre'
                : timedItems.length === 1
                  ? '1 compromisso'
                  : `${timedItems.length} compromissos`}
            </span>
          </div>
        </div>

        {/* Corpo em 2 colunas com altura exata (64px/hora) para alinhamento pixel-perfeito */}
        <div className="grid grid-cols-[64px_1fr] sm:grid-cols-[80px_1fr] overflow-x-hidden">
          {/* Coluna 1: Horários */}
          <div
            className="relative border-r border-border/60 bg-surface-secondary/20 select-none pointer-events-none"
            style={{ height: `${GRID_HEIGHT_PX}px` }}
          >
            {hours.slice(0, -1).map((hour, idx) => (
              <div
                key={hour}
                style={{ top: `${idx * HOUR_ROW_PX}px`, height: `${HOUR_ROW_PX}px` }}
                className="absolute left-0 right-0 pr-2.5 pt-1 text-[11px] font-mono text-text-muted text-right tabular-nums border-b border-border/30"
              >
                {String(hour).padStart(2, '0')}:00
              </div>
            ))}
          </div>

          {/* Coluna 2: Eventos alinhados exatamente com as faixas de hora */}
          <div
            id="day-view-timeline-area"
            className="relative"
            style={{ height: `${GRID_HEIGHT_PX}px` }}
          >
            {/* Linhas Horizontais de Cada Hora */}
            {hours.slice(0, -1).map((hour, idx) => (
              <div
                key={hour}
                style={{ top: `${idx * HOUR_ROW_PX}px`, height: `${HOUR_ROW_PX}px` }}
                className="absolute left-0 right-0 border-b border-border/35 pointer-events-none"
              >
                <div
                  style={{ top: `${HOUR_ROW_PX / 2}px` }}
                  className="absolute left-0 right-0 border-t border-dashed border-border/20"
                />
              </div>
            ))}

            {/* Indicadores Discretos de Tempo Livre (>= 30 min) */}
            {freeSlots.map((slot) => {
              const slotStart = parseTimeToMinutes(slot.start);
              const slotEnd = parseTimeToMinutes(slot.end);
              const topPercent =
                ((slotStart - START_HOUR * 60) / TOTAL_MINUTES) * 100;
              const heightPercent = (slot.durationMinutes / TOTAL_MINUTES) * 100;

              return (
                <FreeTimeSlot
                  key={`free-${slot.start}-${slot.end}`}
                  slot={slot}
                  topPercent={topPercent}
                  heightPercent={heightPercent}
                  onSelectSlot={onSelectSlot}
                />
              );
            })}

            {/* Indicador Fantasma de Arrastar (Ghost Candidate) no Dia */}
            {dragState && (
              <div
                id="day-drag-ghost"
                style={{
                  top: `${(dragState.clampedMin / TOTAL_MINUTES) * 100}%`,
                  height: `${Math.max(3.5, (dragState.duration / TOTAL_MINUTES) * 100)}%`,
                  minHeight: '34px',
                }}
                className={`absolute left-2 right-2 z-40 rounded-xl border-2 border-dashed p-2 flex items-center justify-between shadow-calm pointer-events-none transition-all duration-75 animate-in fade-in ${
                  dragState.hasConflict
                    ? 'bg-rose-500/25 border-rose-500 text-rose-900 dark:text-rose-100 ring-2 ring-rose-400/40'
                    : 'bg-medusa-primary/25 border-medusa-primary text-text-primary ring-2 ring-medusa-primary/40'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-mono font-bold">
                    {dragState.startTime}–{dragState.endTime}
                  </span>
                  <span className="text-[12px] font-semibold truncate">
                    {dragState.item.title}
                  </span>
                </div>
                {dragState.hasConflict && (
                  <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[9.5px] font-mono font-semibold flex-shrink-0">
                    <span className="material-symbols-outlined !text-[11px]">warning</span>
                    <span>Conflito{dragState.conflictTitle ? `: ${dragState.conflictTitle}` : ''}</span>
                  </span>
                )}
              </div>
            )}

            {/* Eventos e Blocos Posicionados Proporcionalmente */}
            {timedItems.map((item, idx) => {
              const startMin = parseTimeToMinutes(item.startTime!);
              const duration =
                item.durationMinutes ||
                parseTimeToMinutes(item.endTime!) - startMin;

              const topPercent =
                ((startMin - START_HOUR * 60) / TOTAL_MINUTES) * 100;
              const heightPercent = Math.max(3.5, (duration / TOTAL_MINUTES) * 100);

              const cat = categories.find((c) => c.id === item.categoryId);
              const conflict = getItemConflict(item);
              const isSelected = selectedItemId === item.id;
              const isBeingDragged = dragState?.item.id === item.id;

              const colInfo = conflictColumns.get(item.id) || { colIndex: 0, colCount: 1 };
              const { colIndex, colCount } = colInfo;
              const gapPercent = colCount > 1 ? 1.5 : 0;
              const columnWidthPercent = (100 - gapPercent * (colCount - 1)) / colCount;
              const leftPercent = colIndex * (columnWidthPercent + gapPercent);
              const isNarrowColumn = colCount >= 3;

              return (
                <div
                  key={item.id}
                  style={{
                    top: `${topPercent}%`,
                    height: `${heightPercent}%`,
                  }}
                  className="absolute left-1 sm:left-2 right-1 sm:right-2 transition-all duration-200"
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: `${leftPercent}%`,
                      width: `${columnWidthPercent}%`,
                      zIndex: isSelected ? 40 : isBeingDragged ? 5 : 10 + colIndex,
                    }}
                  >
                    <EventBlock
                      item={item}
                      category={cat}
                      conflict={conflict}
                      isSelected={isSelected}
                      isDragging={isBeingDragged}
                      onClick={() => onSelectItem(item)}
                      onDoubleClick={() => onDoubleClickItem?.(item)}
                      onContextMenu={() => (onContextMenu ? onContextMenu(item) : onSelectItem(item))}
                      onPointerDown={(e) => handlePointerDown(e, item)}
                      compact={isNarrowColumn}
                      style={{ width: '100%', height: '100%' }}
                    />
                  </div>
                </div>
              );
            })}

            {/* Now Indicator Dinâmico (somente visível se a data for hoje) */}
            {isToday && (
              <NowIndicator
                dayStartHour={START_HOUR}
                totalHours={TOTAL_HOURS}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
