'use client';

import React, { useState, useEffect } from 'react';
import { SEED_AAC_COURSES, FINANCIAL_AID_TEMPLATES } from '@/fixtures/medusaRealSeed';
import { AacCourseRecord, LearningStorageService } from '@/foundation/persistence/learningStorage';
import { playFeedback } from '@/lib/audioFeedback';
import { useShell } from '@/context/ShellContext';

export function AacCalculatorView() {
  const { triggerIslandNotification } = useShell();
  const [courses, setCourses] = useState<AacCourseRecord[]>(SEED_AAC_COURSES);
  const [selectedTrack, setSelectedTrack] = useState<string>('todos');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Hidrata do armazenamento local mantendo todos os cursos do catálogo base (nunca fica vazio!)
  useEffect(() => {
    const saved = LearningStorageService.getAacCourses();
    if (!saved || saved.length === 0) {
      LearningStorageService.saveAacCourses(SEED_AAC_COURSES);
      setCourses(SEED_AAC_COURSES);
      return;
    }
    const statusById = new Map(saved.map((c) => [c.id, c]));
    const merged = SEED_AAC_COURSES.map((seed) => {
      const hit = statusById.get(seed.id);
      return hit ? { ...seed, status: hit.status, completedAt: hit.completedAt } : seed;
    });
    for (const extra of saved) {
      if (!SEED_AAC_COURSES.some((s) => s.id === extra.id)) {
        merged.push(extra);
      }
    }
    setCourses(merged);
  }, []);

  // Totais de Horas
  const totalCompleted = courses
    .filter((c) => c.status === 'concluido')
    .reduce((acc, c) => acc + c.hours, 0);

  const totalInProgress = courses
    .filter((c) => c.status === 'em_andamento')
    .reduce((acc, c) => acc + c.hours, 0);

  const GOAL_HOURS = 120;
  const remainingHours = Math.max(0, GOAL_HOURS - totalCompleted);
  const progressPercent = Math.min(100, Math.round((totalCompleted / GOAL_HOURS) * 100));

  const handleUpdateStatus = (courseId: string, nextStatus: AacCourseRecord['status']) => {
    playFeedback('toggle');
    const updated = courses.map((c) => (c.id === courseId ? { ...c, status: nextStatus } : c));
    setCourses(updated);
    LearningStorageService.saveAacCourses(updated);

    triggerIslandNotification({
      title: 'Status do Curso Atualizado',
      desc: nextStatus === 'concluido' ? 'Horas computadas na meta AAC!' : 'Trilha em andamento',
      badge: 'AAC 120h',
      state: 'success',
      durationMs: 2000,
    });
  };

  const handleCopyText = (text: string, id: string, label: string) => {
    navigator.clipboard.writeText(text);
    playFeedback('action');
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);

    triggerIslandNotification({
      title: 'Copiado para Área de Transferência',
      desc: label,
      badge: 'Copiado',
      state: 'success',
      durationMs: 1800,
    });
  };

  const tracks: Array<{ id: string; label: string; matchTracks: AacCourseRecord['track'][] }> = [
    { id: 'todos', label: 'Todos os Cursos', matchTracks: [] },
    { id: 'fiscal_tech', label: 'Fiscal Tech & Tributário', matchTracks: ['fiscal_tech'] },
    { id: 'contabil_financas', label: 'Contabilidade & Finanças', matchTracks: ['contabil_financas'] },
    { id: 'dados_bi', label: 'Dados, BI & Python', matchTracks: ['dados_bi', 'python'] },
    { id: 'psicologia', label: 'Psicologia (Yale)', matchTracks: ['psicologia'] },
    { id: 'ingles_corp', label: 'Inglês & Carreira', matchTracks: ['ingles_corp', 'carreira'] },
  ];

  const activeTrackDef = tracks.find((t) => t.id === selectedTrack);
  const filteredCourses = courses.filter((c) => {
    if (!activeTrackDef || activeTrackDef.id === 'todos') return true;
    return activeTrackDef.matchTracks.includes(c.track);
  });

  return (
    <div className="flex flex-col gap-8 animate-in fade-in duration-300">
      {/* 1. BARRA DE PROGRESSO DINÂMICA (META 120H) */}
      <section
        aria-label="Progresso de Horas AAC"
        className="bg-surface rounded-2xl border border-border/80 p-5 sm:p-6 shadow-calm space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#71DBD2] living-pulse" />
              <span className="text-[10px] font-mono uppercase tracking-widest text-text-muted font-bold">
                Calculadora Automatizada de Horas AAC · Faculdade Cruzeiro do Sul
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
              Meta Curricular: 120 Horas Obrigatórias
            </h2>
            <p className="text-[12px] text-text-muted">
              Cursos executivos, extensões universitárias e certificações gratuitas com certificado oficial.
            </p>
          </div>

          <div className="flex items-center gap-4 bg-surface-secondary/60 p-3 rounded-xl border border-border/60 self-start sm:self-auto">
            <div className="text-right">
              <span className="text-[10px] font-mono text-text-muted uppercase block">Progresso</span>
              <span className="text-xl font-mono font-bold text-[#18534B] dark:text-[#71DBD2] tabular-nums">
                {progressPercent}%
              </span>
            </div>
            <div className="h-8 w-px bg-border/60" />
            <div>
              <span className="text-[10px] font-mono text-text-muted uppercase block">Faltam</span>
              <span className="text-xl font-mono font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                {remainingHours}h
              </span>
            </div>
          </div>
        </div>

        {/* Barra de Progresso Visual */}
        <div className="space-y-2">
          <div className="w-full bg-surface-subtle h-3 rounded-full overflow-hidden flex border border-border/60">
            <div
              style={{ width: `${(totalCompleted / GOAL_HOURS) * 100}%` }}
              className="bg-[#18534B] dark:bg-[#71DBD2] h-full transition-all duration-500"
              title={`Concluído: ${totalCompleted}h`}
            />
            <div
              style={{ width: `${(totalInProgress / GOAL_HOURS) * 100}%` }}
              className="bg-[#ADE4B5] dark:bg-[#ADE4B5]/60 h-full transition-all duration-500"
              title={`Em andamento: ${totalInProgress}h`}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-text-secondary flex-wrap gap-2">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#18534B] dark:bg-[#71DBD2]" />
              <span>Concluídas: <strong className="text-text-primary tabular-nums">{totalCompleted}h</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#ADE4B5]" />
              <span>Em Andamento: <strong className="text-text-primary tabular-nums">{totalInProgress}h</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-surface-subtle border border-border" />
              <span>Restantes: <strong className="text-amber-800 dark:text-amber-200 tabular-nums">{remainingHours}h</strong></span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. CATÁLOGO INTERATIVO DE CURSOS AAC */}
      <section aria-label="Catálogo de Cursos" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-text-primary tracking-tight">
              Catálogo de Cursos Mapeados ({filteredCourses.length})
            </h3>
            <p className="text-[12px] text-text-muted">
              Clique para alterar status ou copie o bullet point pronto em PT/EN para o Currículo Vivo e LinkedIn.
            </p>
          </div>

          {/* Filtros de Trilha */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full scrollbar-none">
            {tracks.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTrack(t.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-medium transition-all flex-shrink-0 ${
                  selectedTrack === t.id
                    ? 'bg-text-primary text-surface font-semibold shadow-subtle'
                    : 'bg-surface border border-border/70 text-text-muted hover:text-text-primary'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCourses.map((course) => {
            const isCompleted = course.status === 'concluido';
            const isInProgress = course.status === 'em_andamento';

            return (
              <div
                key={course.id}
                className={`bg-surface rounded-2xl border p-4 shadow-subtle flex flex-col justify-between gap-3 transition-all ${
                  isCompleted
                    ? 'border-[#ADE4B5]/60 bg-[#ADE4B5]/5'
                    : isInProgress
                    ? 'border-[#71DBD2]/60 bg-[#71DBD2]/5'
                    : 'border-border/70 hover:border-border'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-surface-secondary border border-border/60 text-text-muted uppercase">
                      {course.institution}
                    </span>
                    <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#71DBD2]/20 text-[#0F766E] border border-[#71DBD2]/40 tabular-nums">
                      {course.hours}h AAC
                    </span>
                  </div>

                  <h4 className="text-[14px] font-bold text-text-primary leading-snug">
                    {course.title}
                  </h4>

                  {course.bulletPt && (
                    <p className="text-[11px] text-text-secondary leading-relaxed line-clamp-2">
                      {course.bulletPt}
                    </p>
                  )}
                </div>

                <div className="space-y-3 pt-2 border-t border-border/60">
                  {/* Status Picker */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-text-muted uppercase">Status:</span>
                    <div className="flex items-center gap-1">
                      {(['planejado', 'em_andamento', 'concluido'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleUpdateStatus(course.id, st)}
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium transition-all ${
                            course.status === st
                              ? st === 'concluido'
                                ? 'bg-[#ADE4B5] text-[#166534] font-bold'
                                : st === 'em_andamento'
                                ? 'bg-[#71DBD2] text-[#0F766E] font-bold'
                                : 'bg-surface-elevated text-text-primary border border-border font-bold'
                              : 'text-text-muted hover:text-text-primary'
                          }`}
                        >
                          {st === 'planejado' ? 'Planejado' : st === 'em_andamento' ? 'Em Foco' : 'Concluído'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Ações: Link e Bullets de Currículo */}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <a
                      href={course.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-mono text-medusa-primary hover:underline flex items-center gap-1"
                    >
                      <span>Acessar Curso</span>
                      <span className="material-symbols-outlined text-[13px]">open_in_new</span>
                    </a>

                    <div className="flex items-center gap-1">
                      {course.bulletPt && (
                        <button
                          type="button"
                          onClick={() => handleCopyText(course.bulletPt!, `pt-${course.id}`, 'Bullet em Português copiado')}
                          title={course.bulletPt}
                          className="px-2 py-1 rounded-lg border border-border/70 bg-surface-secondary/70 hover:bg-surface text-[10px] font-mono text-text-secondary hover:text-text-primary flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-[12px]">content_copy</span>
                          <span>{copiedId === `pt-${course.id}` ? '✓ Copiado' : 'PT (CV)'}</span>
                        </button>
                      )}
                      {course.bulletEn && (
                        <button
                          type="button"
                          onClick={() => handleCopyText(course.bulletEn!, `en-${course.id}`, 'Bullet em Inglês copiado')}
                          title={course.bulletEn}
                          className="px-2 py-1 rounded-lg border border-border/70 bg-surface-secondary/70 hover:bg-surface text-[10px] font-mono text-text-secondary hover:text-text-primary flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-[12px]">content_copy</span>
                          <span>{copiedId === `en-${course.id}` ? '✓ Copiado' : 'EN (LinkedIn)'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. COFRE DE TEMPLATES: COURSERA FINANCIAL AID & CEBAS */}
      <section
        aria-label="Cofre de Templates"
        className="bg-surface rounded-2xl border border-border/80 p-5 sm:p-6 shadow-calm space-y-5"
      >
        <div className="space-y-1 border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-amber-600 dark:text-amber-400">
              vpn_key
            </span>
            <h3 className="text-lg font-bold text-text-primary tracking-tight">
              Cofre de Templates: Coursera Financial Aid &amp; Cartas de Motivação CEBAS
            </h3>
          </div>
          <p className="text-[12px] text-text-muted">
            Textos calibrados com mais de 180 palavras para aprovação de 100% de bolsa em cursos e certificações internacionais.
          </p>
        </div>

        {/* Parâmetros sugeridos para aplicação Coursera */}
        <div className="bg-surface-secondary/60 rounded-xl p-3 border border-border/60 flex items-center justify-between gap-4 flex-wrap">
          <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted font-bold">
            Campos padrão no formulário do Coursera:
          </span>
          <div className="flex items-center gap-3 text-[11px] font-mono text-text-primary flex-wrap">
            <span>Education: <strong>College degree</strong></span>
            <span>•</span>
            <span>Annual Income: <strong>[Sua renda anual]</strong></span>
            <span>•</span>
            <span>Employment Status: <strong>Part time</strong></span>
            <span>•</span>
            <span>Affordability: <strong>$0</strong></span>
          </div>
        </div>

        {/* Cards dos Templates */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {FINANCIAL_AID_TEMPLATES.map((tmpl) => (
            <div
              key={tmpl.id}
              className="bg-surface-secondary/30 rounded-xl p-4 border border-border/60 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted font-bold">
                    Coursera Financial Aid
                  </span>
                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-surface border border-border/60 text-text-muted uppercase">
                    {tmpl.language}
                  </span>
                </div>
                <h4 className="text-[13px] font-bold text-text-primary">
                  {tmpl.title}
                </h4>
                <div className="space-y-1.5 text-[11px] text-text-secondary leading-relaxed bg-surface p-3 rounded-lg border border-border/50 max-h-48 overflow-y-auto font-sans">
                  <div className="font-semibold text-text-primary text-[10px] uppercase font-mono">
                    Pergunta 1 ({tmpl.question1.wordCount} palavras):
                  </div>
                  <p className="text-justify">{tmpl.question1.answer}</p>
                  <div className="font-semibold text-text-primary text-[10px] uppercase font-mono pt-1">
                    Pergunta 2 ({tmpl.question2.wordCount} palavras):
                  </div>
                  <p className="text-justify">{tmpl.question2.answer}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const fullText = `=== ${tmpl.title} ===\n\n[Q1: ${tmpl.question1.prompt}]\n${tmpl.question1.answer}\n\n[Q2: ${tmpl.question2.prompt}]\n${tmpl.question2.answer}`;
                  handleCopyText(fullText, tmpl.id, `Template "${tmpl.title}" copiado`);
                }}
                className="w-full py-2 px-3 rounded-xl bg-medusa-primary/15 hover:bg-medusa-primary/25 text-[#18534B] dark:text-medusa-primary border border-medusa-primary/30 text-[11px] font-mono font-semibold flex items-center justify-center gap-1.5 transition-all shadow-subtle"
              >
                <span className="material-symbols-outlined text-[14px]">content_copy</span>
                <span>{copiedId === tmpl.id ? '✓ Copiado com Sucesso' : 'Copiar Texto Completo (Q1 + Q2)'}</span>
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
