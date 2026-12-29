'use client';

import React, { useEffect, useState } from 'react';
import { AgendaItem } from '@/types/agenda';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { formatPeriodLabel, parseTimeToMinutes, detectTimeConflicts, calculateDurationMinutes } from './agendaHelpers';
import { formatDateISO } from './agendaFixtures';
import { getTodayBrtIso } from '@/lib/dateBrt';

interface AgendaContextSummaryProps {
  currentDate: Date;
  items: AgendaItem[];
  onGoToToday: () => void;
  onOpenDayView?: () => void;
}

interface SharedTimelineTask {
  id: string;
  time: string;
  title: string;
  tag: string;
  done: boolean;
  updatedAt?: string;
  deleted?: boolean;
}

const DEFAULT_TODAY_TASKS: SharedTimelineTask[] = [];

/**
 * Painel lateral da Agenda: "Ritmo de Hoje"
 * Sincronizado com as tarefas e a hidratação da guia Hoje + compromissos do dia selecionado.
 */
export function AgendaContextSummary({
  currentDate,
  items,
  onGoToToday,
  onOpenDayView,
}: AgendaContextSummaryProps) {
  const { setActiveRoute } = useShell();

  const [tasks, setTasks] = useState<SharedTimelineTask[]>([]);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickTime, setQuickTime] = useState('16:00');

  const todayStr = getTodayBrtIso();
  const activeDateStr = formatDateISO(currentDate);
  const isToday = activeDateStr === todayStr;

  useEffect(() => {
    const loadShared = () => {
      try {
        const raw = localStorage.getItem('medusa_iahub_timeline_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setTasks(parsed.filter((t: SharedTimelineTask) => !t.deleted));
            return;
          }
        }
      } catch {}
      // Carrega tarefas reais do Google Tasks quando não há itens locais personalizados
      fetch('/api/hoje/cockpit', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          const open = d?.agenda?.openTasks;
          if (Array.isArray(open)) {
            setTasks(
              open.slice(0, 8).map((t: { id: string; title: string; due?: string | null }) => ({
                id: String(t.id),
                time: t.due ? String(t.due).slice(5, 10).split('-').reverse().join('/') : 'Hoje',
                title: String(t.title),
                tag: 'Google Tasks',
                done: false,
              })),
            );
          } else {
            setTasks(DEFAULT_TODAY_TASKS);
          }
        })
        .catch(() => setTasks(DEFAULT_TODAY_TASKS));
    };

    loadShared();
    window.addEventListener('storage', loadShared);
    window.addEventListener('medusa:sync-local', loadShared);
    return () => {
      window.removeEventListener('storage', loadShared);
      window.removeEventListener('medusa:sync-local', loadShared);
    };
  }, [todayStr]);

  const persistTasks = (next: SharedTimelineTask[]) => {
    setTasks(next);
    try {
      localStorage.setItem('medusa_iahub_timeline_v1', JSON.stringify(next));
      window.dispatchEvent(new Event('medusa:sync-local'));
    } catch {}
  };

  const toggleTask = (id: string) => {
    playFeedback('action');
    const next = tasks.map((t) =>
      t.id === id ? { ...t, done: !t.done, updatedAt: new Date().toISOString() } : t
    );
    persistTasks(next);
  };

  const addQuickTask = (e: React.FormEvent) => {
    e.preventDefault();
    const title = quickTitle.trim();
    if (!title) return;
    playFeedback('success');
    const next: SharedTimelineTask[] = [
      ...tasks,
      {
        id: `t-${Date.now()}`,
        time: quickTime || '16:00',
        title,
        tag: 'Hoje',
        done: false,
        updatedAt: new Date().toISOString(),
      },
    ];
    persistTasks(next);
    setQuickTitle('');
  };

  const dayItems = items
    .filter((it) => it.date === activeDateStr && it.status !== 'cancelled')
    .sort((a, b) => {
      const ma = a.startTime ? parseTimeToMinutes(a.startTime) : 0;
      const mb = b.startTime ? parseTimeToMinutes(b.startTime) : 0;
      return ma - mb;
    });

  const doneCount = tasks.filter((t) => t.done).length;
  const focusMinutes = dayItems.filter(it => it.kind === 'time_block' && it.startTime && it.endTime)
    .reduce((sum, it) => sum + calculateDurationMinutes(it.startTime!, it.endTime!), 0);
  const conflictCount = detectTimeConflicts(dayItems).length;

  return (
    <div className="orbita-agenda-context space-y-3">
      {/* Cabeçalho do dia */}
      <div className="orbita-agenda-summary-card space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-semibold text-text-primary">Ritmo de Hoje</span>
          {!isToday && (
            <button
              type="button"
              onClick={onGoToToday}
              className="text-[11px] font-medium text-medusa-primary hover:underline"
            >
              Voltar para Hoje
            </button>
          )}
        </div>

        <div className="text-[16px] font-bold tracking-tight text-text-primary capitalize">
          {formatPeriodLabel(currentDate, 'dia')}
        </div>

        <div className="orbita-agenda-rhythm" aria-label="Resumo dos compromissos disponíveis">
          <div><strong>{dayItems.length ? dayItems.length : '—'}</strong><span>Eventos</span></div>
          <div><strong>{dayItems.length ? `${Math.floor(focusMinutes / 60)}h ${String(focusMinutes % 60).padStart(2,'0')}m` : '—'}</strong><span>Blocos</span></div>
          <div><strong>{dayItems.length ? conflictCount : '—'}</strong><span>Conflitos</span></div>
        </div>
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              if (onOpenDayView) onOpenDayView();
              else setActiveRoute('hoje');
            }}
            className="flex-1 py-1.5 px-2.5 rounded-xl bg-medusa-primary/15 hover:bg-medusa-primary/25 text-text-primary border border-medusa-primary/35 text-[11.5px] font-medium flex items-center justify-center gap-1 transition-colors duration-75"
          >
            <span className="material-symbols-outlined text-[14px]">wb_sunny</span>
            <span>Ver dia</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveRoute('hoje')}
            className="py-1.5 px-2.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated text-text-secondary hover:text-text-primary border border-border/60 text-[11.5px] font-medium transition-colors duration-75"
          >
            Abrir Hoje
          </button>
        </div>
      </div>

      {/* Checklist interativo do Ritmo de Hoje */}
      <div className="orbita-agenda-summary-card space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11.5px] font-semibold text-text-primary">Tarefas locais (não são eventos da Agenda)</span>
          <span className="text-[11px] font-mono text-text-muted tabular-nums">
            {doneCount}/{tasks.length}
          </span>
        </div>

        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
          {tasks.map((task) => (
            <button
              key={task.id}
              type="button"
              onClick={() => toggleTask(task.id)}
              className={`w-full text-left p-2 rounded-xl border transition-colors duration-75 flex items-start gap-2.5 ${
                task.done
                  ? 'bg-surface-secondary/35 border-border/40 opacity-65'
                  : 'bg-surface-secondary/60 border-border/60 hover:border-medusa-primary/50'
              }`}
            >
              <span
                className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                  task.done
                    ? 'bg-medusa-primary border-medusa-primary text-[#1C2420]'
                    : 'border-border-strong'
                }`}
              >
                {task.done && (
                  <span className="material-symbols-outlined text-[12px] font-bold">check</span>
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div
                  className={`text-[12px] leading-snug ${
                    task.done ? 'line-through text-text-muted' : 'text-text-primary font-medium'
                  }`}
                >
                  {task.title}
                </div>
                <span className="text-[10.5px] font-mono text-text-muted">{task.time}</span>
              </div>
            </button>
          ))}
        </div>

        <form onSubmit={addQuickTask} className="flex items-center gap-1.5 pt-1">
          <input
            type="time"
            value={quickTime}
            onChange={(e) => setQuickTime(e.target.value)}
            aria-label="Horário"
            className="w-[74px] px-1.5 py-1.5 rounded-lg bg-surface-secondary/60 border border-border/60 text-[11px] font-mono text-text-primary focus:outline-none focus:border-medusa-primary"
          />
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="Adicionar ao ritmo..."
            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-surface-secondary/60 border border-border/60 text-[11.5px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-medusa-primary"
          />
          <button
            type="submit"
            disabled={!quickTitle.trim()}
            aria-label="Adicionar tarefa"
            className="p-1.5 rounded-lg bg-medusa-primary text-[#1C2420] disabled:opacity-40"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
          </button>
        </form>
      </div>

      <div id="orbita-agenda-detail-target" />
      {/* Compromissos do dia selecionado (incluindo Google Agenda sincronizada) */}
      <div className="orbita-agenda-summary-card space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11.5px] font-semibold text-text-primary">
            {isToday ? 'Compromissos da Agenda hoje' : 'Compromissos da Agenda no dia'}
          </span>
          <span className="text-[11px] font-mono text-text-muted">{dayItems.length}</span>
        </div>

        {dayItems.length === 0 ? (
          <p className="text-[12px] text-text-muted">Nenhum compromisso nesta leitura.</p>
        ) : (
          <div className="space-y-1.5">
            {dayItems.slice(0, 6).map((ev) => (
              <div
                key={ev.id}
                className="p-2.5 rounded-xl bg-surface-secondary/45 border border-border/50 space-y-0.5"
              >
                <div className="text-[12px] font-semibold text-text-primary leading-snug">
                  {ev.title}
                </div>
                <div className="text-[10.5px] font-mono text-text-muted">
                  {ev.allDay ? 'Dia inteiro' : `${ev.startTime || ''}${ev.endTime ? ` — ${ev.endTime}` : ''}`}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
