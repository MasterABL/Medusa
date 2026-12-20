'use client';

import React, { useEffect, useState } from 'react';
import { AgendaItem } from '@/types/agenda';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { formatPeriodLabel, parseTimeToMinutes } from './agendaHelpers';
import { formatDateISO } from './agendaFixtures';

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

const DEFAULT_TODAY_TASKS: SharedTimelineTask[] = [
  { id: 't1', time: '06:20', title: 'Acordar e se arrumar · saída 07:05', tag: 'Rotina', done: false },
  { id: 't2', time: '08:00', title: 'Expediente TOPPAN (saída 14:00)', tag: 'Trabalho', done: false },
  { id: 't3', time: '14:50', title: 'Cancelar Smart Fit presencialmente (21/12)', tag: 'Pendência', done: false },
  { id: 't4', time: '16:30', title: 'Revisão leve no NotebookLM', tag: 'Férias', done: false },
];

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
  const [aguaMl, setAguaMl] = useState(0);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickTime, setQuickTime] = useState('16:00');
  const [hydrated, setHydrated] = useState(false);

  const todayStr = formatDateISO(new Date());
  const activeDateStr = formatDateISO(currentDate);
  const isToday = activeDateStr === todayStr;

  useEffect(() => {
    const loadShared = () => {
      try {
        const raw = localStorage.getItem('medusa_iahub_timeline_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setTasks(parsed.filter((t: SharedTimelineTask) => !t.deleted));
          }
        } else {
          setTasks(DEFAULT_TODAY_TASKS);
        }
        const savedDate = localStorage.getItem('medusa_agua_date');
        if (savedDate === todayStr) {
          setAguaMl(Number(localStorage.getItem('medusa_agua_ml') || 0));
        }
      } catch {}
      setHydrated(true);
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

  const addWater = (delta: number) => {
    playFeedback('action');
    const nextMl = Math.min(6000, aguaMl + delta);
    setAguaMl(nextMl);
    try {
      localStorage.setItem('medusa_agua_date', todayStr);
      localStorage.setItem('medusa_agua_ml', String(nextMl));
      window.dispatchEvent(new Event('medusa:sync-local'));
    } catch {}
  };

  const dayItems = items
    .filter((it) => it.date === activeDateStr && it.status !== 'cancelled')
    .sort((a, b) => {
      const ma = a.startTime ? parseTimeToMinutes(a.startTime) : 0;
      const mb = b.startTime ? parseTimeToMinutes(b.startTime) : 0;
      return ma - mb;
    });

  const doneCount = tasks.filter((t) => t.done).length;
  const waterPct = Math.min(100, Math.round((aguaMl / 3000) * 100));

  return (
    <div className="space-y-5">
      {/* Cabeçalho do dia */}
      <div className="space-y-2 pb-4 border-b border-border/60">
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

      {/* Hidratação rápida sincronizada com Hoje */}
      <div className="p-3 rounded-xl bg-surface-secondary/50 border border-border/60 space-y-2">
        <div className="flex items-center justify-between text-[11.5px]">
          <span className="font-medium text-text-primary flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[15px] text-medusa-primary">water_drop</span>
            <span>Água hoje</span>
          </span>
          <span className="font-mono text-text-secondary tabular-nums">
            {hydrated ? `${aguaMl} / 3000 ml` : '—'}
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-surface overflow-hidden">
          <div
            className="h-full bg-medusa-primary rounded-full transition-all duration-200"
            style={{ width: `${waterPct}%` }}
          />
        </div>
        <div className="flex items-center gap-1.5 pt-0.5">
          {[250, 500].map((ml) => (
            <button
              key={ml}
              type="button"
              onClick={() => addWater(ml)}
              className="flex-1 py-1 rounded-lg bg-surface hover:bg-surface-elevated border border-border/60 text-[11px] font-medium text-text-primary transition-colors duration-75"
            >
              +{ml} ml
            </button>
          ))}
        </div>
      </div>

      {/* Checklist interativo do Ritmo de Hoje */}
      <div className="space-y-2.5 pb-4 border-b border-border/60">
        <div className="flex items-center justify-between">
          <span className="text-[11.5px] font-semibold text-text-primary">Tarefas de hoje</span>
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

      {/* Compromissos do dia selecionado (incluindo Google Agenda sincronizada) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11.5px] font-semibold text-text-primary">
            {isToday ? 'Compromissos de hoje' : 'Compromissos do dia'}
          </span>
          <span className="text-[11px] font-mono text-text-muted">{dayItems.length}</span>
        </div>

        {dayItems.length === 0 ? (
          <p className="text-[12px] text-text-muted">Nenhum compromisso agendado nesta data.</p>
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
