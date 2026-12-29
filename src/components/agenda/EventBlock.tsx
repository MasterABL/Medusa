/**
 * Medusa — Event Block
 *
 * Renderiza um item na timeline proporcional da Agenda (Dia ou Semana).
 * Aplica os tokens da paleta de 24 cores pastel nos 3 temas.
 * Exibe metadados de domínio, tipo, flexibilidade e tags de conflito com duração calculada.
 */

'use client';

import React from 'react';
import { AgendaCategory, AgendaItem, TimeConflict } from '@/types/agenda';
import { useShell } from '@/context/ShellContext';
import { getPastelThemeStyle } from './palette';

interface EventBlockProps {
  item: AgendaItem;
  category?: AgendaCategory;
  conflict?: TimeConflict;
  isSelected?: boolean;
  onClick?: () => void;
  onDoubleClick?: () => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  onPointerDown?: (e: React.PointerEvent) => void;
  isDragging?: boolean;
  style?: React.CSSProperties;
  compact?: boolean;
  isNarrow?: boolean;
}

// Limpa apenas prefixos redundantes sem listas hardcoded — truncagem real via CSS ellipsis!
function formatAdaptiveTitle(title: string, compact?: boolean, isNarrow?: boolean, isShort?: boolean): string {
  if (!title) return '';
  if (!compact && !isNarrow && !isShort) return title;
  return title
    .trim()
    .replace(/^(Estudo|Trabalho)\s*[:—-]\s*/i, '')
    .replace(/^Revisão\s*—\s*/i, 'Rev. ');
}

function formatAdaptiveTime(startTime?: string, endTime?: string, compact?: boolean, isNarrow?: boolean, isShort?: boolean): string {
  if (!startTime) return '';
  if (compact || isNarrow || isShort) {
    if (endTime) {
      const sH = startTime.split(':')[0];
      const eH = endTime.split(':')[0];
      if (startTime.endsWith(':00') && endTime.endsWith(':00')) {
        return `${Number(sH)}h–${Number(eH)}h`;
      }
      return `${startTime}–${endTime}`;
    }
    return startTime;
  }
  return `${startTime}${endTime ? ` — ${endTime}` : ''}`;
}

export function EventBlock({
  item,
  category,
  conflict,
  isSelected,
  onClick,
  onDoubleClick,
  onContextMenu,
  onPointerDown,
  isDragging = false,
  style,
  compact = false,
  isNarrow = false,
}: EventBlockProps) {
  const { theme } = useShell();
  const colorStyle = getPastelThemeStyle(item.colorId, theme);

  const getDomainIcon = (domain: string) => {
    switch (domain) {
      case 'education':
        return 'menu_book';
      case 'body':
        return 'fitness_center';
      case 'finance':
        return 'account_balance_wallet';
      case 'work':
        return 'business_center';
      case 'personal':
        return 'person';
      default:
        return 'event';
    }
  };

  const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
  const duration = item.durationMinutes ?? (item.startTime && item.endTime ? minutes(item.endTime) - minutes(item.startTime) : 0);
  const isMicro = compact && duration > 0 && duration <= 15;
  const isShort = compact && duration > 0 && duration <= 45;

  return (
    <button
      type="button"
      id={`agenda-item-${item.id}`}
      data-agenda-item="true"
      data-event-id={item.id}
      data-color-id={item.colorId}
      data-status={item.status}
      data-micro={isMicro}
      data-narrow={isNarrow}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (onContextMenu) {
          onContextMenu(e);
        } else if (onClick) {
          onClick();
        }
      }}
      onPointerDown={onPointerDown}
      style={{
        ...style,
        minHeight: isMicro ? '28px' : style?.minHeight,
        backgroundColor: colorStyle.bg,
        borderColor: isSelected ? colorStyle.accent : colorStyle.border,
        color: colorStyle.text,
      }}
      aria-pressed={isSelected}
      aria-label={`${item.title}, ${item.startTime || 'Dia todo'} às ${
        item.endTime || ''
      }, Estado ${item.status === 'completed' ? 'concluído' : item.status === 'cancelled' ? 'cancelado' : 'agendado'}, Categoria ${category?.name || 'Geral'}${
        conflict ? `, Conflito de horário: ${conflict.durationLabel}` : ''
      }`}
      title={`${item.title} (${item.startTime || 'Dia todo'}${item.endTime ? ` — ${item.endTime}` : ''})`}
      className={`absolute inset-0 w-full h-full z-10 text-left rounded-xl border transition-all duration-160 select-none overflow-hidden group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
        isDragging
          ? 'opacity-30 border-dashed border-2 ring-1 ring-medusa-primary pointer-events-none'
          : ''
      } ${
        isShort || isNarrow ? 'p-1 sm:p-1.5' : compact ? 'p-1.5 sm:p-2' : 'p-2 sm:p-2.5'
      } ${
        isSelected
          ? 'ring-2 ring-medusa-primary shadow-calm z-30'
          : 'shadow-subtle hover:shadow-calm hover:brightness-[0.97] hover:z-20'
      } ${item.status === 'completed' ? 'opacity-85' : ''}`}
    >
      {/* Barra de destaque lateral */}
      <div
        className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl transition-all"
        style={{ backgroundColor: colorStyle.accent }}
      />

      <div className="flex flex-col h-full justify-between pl-1 min-w-0">
        {isMicro ? (
          /* Eventos curtos (<=15 min): em coluna estreita (isNarrow) prioriza 100% da largura para o título sem depender de hover */
          <div className="flex items-center gap-1 min-w-0 h-full pr-0.5">
            {item.startTime && !isNarrow && (
              <span className="font-mono text-[8.5px] tabular-nums opacity-80 shrink-0">{item.startTime}</span>
            )}
            <span className="orbita-event-micro-title text-[9.5px] font-semibold truncate min-w-0 flex-1 leading-tight" style={{ color: colorStyle.text }}>
              {formatAdaptiveTitle(item.title, true, true, true)}
            </span>
            {conflict && (
              <span
                className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"
                title={`Conflito: ${conflict.durationLabel}`}
              />
            )}
          </div>
        ) : (
        /* Topo do Bloco: Horário, Alerta e Título */
        <div className="flex flex-col min-w-0 flex-1 overflow-hidden group-hover:overflow-visible">
          {/* Linha de Horário e Status */}
          {compact && item.startTime && (
            <div className="flex items-center justify-between gap-1 pb-0.5 min-w-0">
              <span
                className={`font-mono tabular-nums leading-none tracking-tight block truncate ${
                  isNarrow || isShort
                    ? 'text-[8.5px] sm:text-[9px] opacity-80 group-hover:opacity-100 group-hover:font-semibold'
                    : 'text-[9px] sm:text-[9.5px] opacity-80'
                }`}
              >
                <span className={isShort ? 'group-hover:hidden' : ''}>
                  {formatAdaptiveTime(item.startTime, item.endTime, compact, isNarrow, isShort)}
                </span>
                {isShort && (
                  <span className="hidden group-hover:inline">
                    {item.startTime}–{item.endTime || ''}
                  </span>
                )}
              </span>

              {/* Ponto discreto blush no topo direito em colunas estreitas (nunca sobrepõe horário!) */}
              {conflict && (
                isNarrow ? (
                  <span
                    className="w-2 h-2 rounded-full bg-rose-500 flex-shrink-0"
                    title={`Conflito: ${conflict.durationLabel}`}
                  />
                ) : (
                  <span
                    className="flex items-center gap-0.5 text-[8.5px] font-mono font-bold text-rose-700 dark:text-rose-300 bg-rose-500/15 border border-rose-400/30 px-1 py-0.2 rounded shadow-subtle flex-shrink-0"
                    title={`Conflito: ${conflict.durationLabel}`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                    <span className="text-[8px] leading-none">{conflict.durationLabel}</span>
                  </span>
                )
              )}
            </div>
          )}

          {/* Título do Evento (ellipsis limpo, nunca parte palavras no meio!) */}
          <div className="flex items-start justify-between gap-1 min-w-0">
            <span
              className={`font-semibold tracking-tight transition-colors ${item.status === 'completed' ? 'line-through decoration-current/60' : ''} ${
                isShort
                  ? 'text-[10px] sm:text-[10.5px] leading-tight truncate max-w-full block'
                  : isNarrow
                  ? 'text-[10px] sm:text-[10.5px] leading-snug truncate max-w-full block'
                  : compact
                  ? 'text-[10.5px] sm:text-[11px] leading-snug line-clamp-2 max-w-full'
                  : 'text-[12px] sm:text-[13px] leading-snug truncate max-w-full block'
              }`}
              style={{ color: colorStyle.text }}
            >
              {formatAdaptiveTitle(item.title, compact, isNarrow, isShort)}
            </span>
            {item.status === 'completed' && <span aria-hidden="true" className="material-symbols-outlined text-[12px] font-bold shrink-0">check</span>}

            {/* Ícone de Domínio APENAS quando NÃO for compact (ex: Day View) */}
            {!compact && (
              <span
                className="material-symbols-outlined flex-shrink-0 opacity-70 text-[14px] sm:text-[16px]"
                title={item.domain}
              >
                {getDomainIcon(item.domain)}
              </span>
            )}
          </div>

          {/* Badge de categoria revelado na expansão de evento curto */}
          {compact && (
            <div className="flex items-center gap-1 pt-1 opacity-90">
              <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: colorStyle.accent }} />
              <span className="text-[8.5px] sm:text-[9px] font-mono uppercase tracking-wider truncate opacity-75">
                {category?.name || item.domain}
              </span>
            </div>
          )}

          {/* Horário & Duração quando NÃO compact (Day View) */}
          {!compact && (
            <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] opacity-85 font-mono tracking-tight pt-0.5 tabular-nums">
              {item.allDay ? (
                <span>Dia todo</span>
              ) : (
                <>
                  <span>
                    {item.startTime} — {item.endTime}
                  </span>
                  {item.durationMinutes && (
                    <span className="opacity-60">
                      · {Math.floor(item.durationMinutes / 60) > 0 ? `${Math.floor(item.durationMinutes / 60)}h` : ''}
                      {item.durationMinutes % 60 > 0 ? ` ${item.durationMinutes % 60}m` : ''}
                    </span>
                  )}
                </>
              )}
            </div>
          )}
        </div>
        )}

        {/* Rodapé do Bloco: Categoria e Alerta de Conflito APENAS para Day View (não compact) */}
        {!compact && (
          <div className="flex items-center justify-between gap-1 mt-0.5 overflow-hidden flex-shrink-0">
            <span
              className="text-[9px] sm:text-[10px] uppercase font-mono tracking-wider px-1.5 py-0.5 rounded-full border border-current/20 truncate"
              style={{ backgroundColor: colorStyle.subtle }}
            >
              {category?.name || item.domain}
            </span>

            {conflict && (
              <span
                className="flex items-center gap-1 text-[9px] sm:text-[10px] font-mono font-semibold text-rose-700 dark:text-rose-300 bg-rose-500/15 border border-rose-400/30 px-1.5 py-0.5 rounded-full shadow-subtle flex-shrink-0 animate-pulse"
                title={`Sobreposição de ${conflict.durationLabel} com outro compromisso`}
              >
                <span className="material-symbols-outlined text-[11px]">warning</span>
                <span>{conflict.durationLabel}</span>
              </span>
            )}
          </div>
        )}
      </div>
    </button>
  );
}
