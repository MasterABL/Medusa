'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';
import type { UnifiedStudySession } from '@/lib/education/unifiedSchedule';

export type AcademicDeliverableKind = 'prova' | 'trabalho' | 'extensao' | 'multidisciplinar';

export interface AcademicDeliverable {
  id: string;
  kind: AcademicDeliverableKind;
  discipline: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  done: boolean;
}

const DELIVERABLES_KEY = 'medusa_faculty_deliverables_v1';

const KIND_LABEL: Record<AcademicDeliverableKind, string> = {
  prova: 'Prova',
  trabalho: 'Trabalho',
  extensao: 'Extensão',
  multidisciplinar: 'Projeto Multidisciplinar',
};

interface FacultyMilestonesAndReportProps {
  allSessions: UnifiedStudySession[];
  showWeeklyReport: boolean;
}

export function FacultyMilestonesAndReport({
  allSessions,
  showWeeklyReport,
}: FacultyMilestonesAndReportProps) {
  const [items, setItems] = useState<AcademicDeliverable[]>([]);
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState<AcademicDeliverableKind>('prova');
  const [discipline, setDiscipline] = useState('Demonstrações Financeiras');
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DELIVERABLES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {}
  }, []);

  const persist = (next: AcademicDeliverable[]) => {
    setItems(next);
    try {
      localStorage.setItem(DELIVERABLES_KEY, JSON.stringify(next));
    } catch {}
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueDate) return;
    const nextItem: AcademicDeliverable = {
      id: `deliv-${Date.now()}`,
      kind,
      discipline: discipline.trim() || 'Faculdade',
      title: title.trim(),
      dueDate,
      done: false,
    };
    persist([...items, nextItem].sort((a, b) => a.dueDate.localeCompare(b.dueDate)));
    setTitle('');
    setDueDate('');
    setAdding(false);
    playFeedback('action');
  };

  const handleToggle = (id: string) => {
    persist(items.map((it) => (it.id === id ? { ...it, done: !it.done } : it)));
    playFeedback('press');
  };

  const handleRemove = (id: string) => {
    persist(items.filter((it) => it.id !== id));
    playFeedback('press');
  };

  // Relatório semanal derivado exclusivamente dos blocos reais do cronograma unificado
  const report = useMemo(() => {
    const before21 = allSessions.filter((s) => s.dateIso <= '2027-01-20');
    const after21 = allSessions.filter((s) => s.dateIso >= '2027-01-21');

    const sumByTrack = (list: UnifiedStudySession[]) => {
      const fac = list.filter((s) => s.track === 'faculdade').reduce((acc, s) => acc + s.durationMinutes, 0);
      const enem = list.filter((s) => s.track === 'vestibular').reduce((acc, s) => acc + s.durationMinutes, 0);
      const eng = list.filter((s) => s.track === 'ingles').reduce((acc, s) => acc + s.durationMinutes, 0);
      const total = fac + enem + eng;
      const pct = (v: number) => (total > 0 ? Math.round((v / total) * 100) : 0);
      return { fac, enem, eng, total, facPct: pct(fac), enemPct: pct(enem), engPct: pct(eng) };
    };

    const doneMinutes = allSessions
      .filter((s) => s.status === 'concluido')
      .reduce((acc, s) => acc + s.durationMinutes, 0);
    const totalMinutes = allSessions.reduce((acc, s) => acc + s.durationMinutes, 0);

    return {
      phase1: sumByTrack(before21),
      phase2: sumByTrack(after21),
      doneMinutes,
      totalMinutes,
    };
  }, [allSessions]);

  return (
    <div id="faculty-milestones-and-report" className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
      {/* 1. Gestão de Provas, Trabalhos, Extensão e Projeto Multidisciplinar */}
      <section className="p-4 rounded-xl bg-surface border border-border/70 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted block">
              Faculdade · Entregas Oficiais
            </span>
            <h3 className="text-[14px] font-semibold text-text-primary">
              Provas, Trabalhos, Extensão e Multidisciplinar
            </h3>
          </div>
          <button
            type="button"
            id="btn-add-faculty-deliverable"
            onClick={() => setAdding((v) => !v)}
            className="px-3 py-1 rounded-lg bg-[#25282c] text-white dark:bg-[#c6ebdf] dark:text-[#183b30] text-[11px] font-semibold"
          >
            {adding ? 'Cancelar' : '+ Registrar entrega'}
          </button>
        </div>

        {adding && (
          <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-lg bg-surface-secondary/50 border border-border/60">
            <select
              aria-label="Tipo de entrega"
              value={kind}
              onChange={(e) => setKind(e.target.value as AcademicDeliverableKind)}
              className="bg-surface border border-border/70 rounded-lg px-2.5 py-1.5 text-[12px] text-text-primary"
            >
              <option value="prova">Prova</option>
              <option value="trabalho">Trabalho</option>
              <option value="extensao">Projeto de Extensão</option>
              <option value="multidisciplinar">Projeto Multidisciplinar</option>
            </select>
            <input
              type="text"
              aria-label="Disciplina"
              value={discipline}
              onChange={(e) => setDiscipline(e.target.value)}
              placeholder="Disciplina"
              className="bg-surface border border-border/70 rounded-lg px-2.5 py-1.5 text-[12px] text-text-primary"
            />
            <input
              type="text"
              aria-label="Título da entrega"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Prova A1, Entrega parcial..."
              required
              className="bg-surface border border-border/70 rounded-lg px-2.5 py-1.5 text-[12px] text-text-primary"
            />
            <input
              type="date"
              aria-label="Prazo da entrega"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              required
              className="bg-surface border border-border/70 rounded-lg px-2.5 py-1.5 text-[12px] font-mono text-text-primary"
            />
            <button
              type="submit"
              className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-[#25282c] text-white dark:bg-[#c6ebdf] dark:text-[#183b30] text-[12px] font-semibold"
            >
              Salvar entrega
            </button>
          </form>
        )}

        {items.length === 0 ? (
          <p className="text-[12px] text-text-muted py-2">
            Nenhuma prova ou trabalho cadastrado ainda.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {items.map((it) => (
              <div
                key={it.id}
                className="p-2.5 rounded-lg bg-surface-secondary/45 border border-border/60 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-mono text-text-muted">
                    <span>{KIND_LABEL[it.kind]}</span>
                    <span>·</span>
                    <span>{it.discipline}</span>
                    <span>·</span>
                    <span>{it.dueDate.split('-').reverse().join('/')}</span>
                  </div>
                  <div className={`text-[12.5px] font-medium truncate ${it.done ? 'line-through text-text-muted' : 'text-text-primary'}`}>
                    {it.title}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggle(it.id)}
                    className="px-2 py-1 rounded-md border border-border/70 text-[11px] text-text-secondary hover:text-text-primary"
                  >
                    {it.done ? 'Reabrir' : 'Concluir'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(it.id)}
                    aria-label="Remover entrega"
                    className="px-2 py-1 rounded-md text-[11px] text-text-muted hover:text-text-primary"
                  >
                    Remover
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. Relatório Semanal de Aprendizagem (proporções reais vs. metas 70/30 e 50/30/20) */}
      {showWeeklyReport && (
        <section className="p-4 rounded-xl bg-surface border border-border/70 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted block">
                Relatório de Aprendizagem
              </span>
              <h3 className="text-[14px] font-semibold text-text-primary">
                Proporção planejada e execução real
              </h3>
            </div>
            <span className="text-[11px] font-mono text-text-muted tabular-nums">
              {report.doneMinutes}/{report.totalMinutes} min concluídos
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11.5px]">
            <div className="p-3 rounded-lg bg-surface-secondary/45 border border-border/60 space-y-1">
              <div className="font-semibold text-text-primary">Até 20/01 (Meta 70/30/0)</div>
              <div className="font-mono text-text-secondary tabular-nums">
                Faculdade {report.phase1.facPct}% ({report.phase1.fac}m)
              </div>
              <div className="font-mono text-text-secondary tabular-nums">
                ENEM {report.phase1.enemPct}% ({report.phase1.enem}m) · Inglês {report.phase1.engPct}%
              </div>
            </div>
            <div className="p-3 rounded-lg bg-surface-secondary/45 border border-border/60 space-y-1">
              <div className="font-semibold text-text-primary">A partir de 21/01 (Meta 50/30/20)</div>
              <div className="font-mono text-text-secondary tabular-nums">
                Faculdade {report.phase2.facPct}% ({report.phase2.fac}m)
              </div>
              <div className="font-mono text-text-secondary tabular-nums">
                ENEM {report.phase2.enemPct}% ({report.phase2.enem}m) · Inglês {report.phase2.engPct}% ({report.phase2.eng}m)
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
