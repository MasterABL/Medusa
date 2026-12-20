'use client';

/**
 * MEDUSA — SUPERFÍCIE 1: VISÃO DO DIA ("O QUE EU TENHO QUE FAZER HOJE")
 * ==============================================================================
 * Centro gravitacional do Medusa. Responde imediatamente:
 * "O que está acontecendo hoje? Por que isso importa agora? O que eu devo fazer?"
 *
 * Características:
 * 1. Navegador Temporal Fluido (Dia Anterior ← | Hoje | Próximo Dia → + Fita da Quinzena)
 *    com destaque de Dia Útil Inapel, Sexta CIEE/Treino, Fim de Semana ou Feriado.
 * 2. Controle Rápido de Energia / Replanejamento ("Ajustar Meu Dia")
 *    (Modo Completo | Modo Foco Único | Modo Descanso/Imprevisto).
 * 3. Estrutura Limpa em 3 Blocos:
 *    - Bloco A: NBA & Entregas do Dia (com Context Panel passo a passo interativo e checkboxes)
 *    - Bloco B: Sessão de Estudo Guiada do Dia (Integrada ao Learning OS)
 *    - Bloco C: Fluxo Temporal do Dia (Manhã • Tarde • Noite)
 * ==============================================================================
 */

import React, { useState, useMemo, useCallback } from 'react';
import { useShell } from '@/context/ShellContext';
import { useEducationPanel } from '@/context/EducationPanelContext';
import { useAgenda } from '@/context/AgendaContext';
import { playFeedback } from '@/lib/audioFeedback';
import {
  NATIONAL_HOLIDAYS_MAP,
  BASE_WEEKLY_ROUTINE,
  SEED_CALENDAR_EVENTS_2026,
  SEED_AAC_COURSES,
  ENEM_FREE_PLATFORMS,
} from '@/fixtures/medusaRealSeed';
import { LearningStorageService, DayFocusAdjustmentRecord } from '@/foundation/persistence/learningStorage';
import { AgendaItem } from '@/types/agenda';

interface DayOverviewViewProps {
  initialDateStr?: string;
  onOpenItemDetail?: (item: AgendaItem) => void;
  onSelectDate?: (dateStr: string) => void;
}

export function DayOverviewView({ initialDateStr = '2026-11-01', onOpenItemDetail, onSelectDate }: DayOverviewViewProps) {
  const { setMode, setIslandState, triggerIslandNotification, setActiveRoute } = useShell();
  const { requestStartStudy, setCurrentTrackMirror } = useEducationPanel();
  const { items: liveAgendaItems } = useAgenda();

  // Data ativa selecionada no navegador temporal
  const [selectedDate, setSelectedDate] = useState<string>(initialDateStr);
  const [isAdjustMenuOpen, setIsAdjustMenuOpen] = useState(false);
  const [adjustmentState, setAdjustmentState] = useState<DayFocusAdjustmentRecord>(() =>
    LearningStorageService.getDayAdjustment(initialDateStr)
  );

  React.useEffect(() => {
    if (initialDateStr && initialDateStr !== selectedDate) {
      setSelectedDate(initialDateStr);
      setAdjustmentState(LearningStorageService.getDayAdjustment(initialDateStr));
    }
  }, [initialDateStr, selectedDate]);

  // Seleção de item do Bloco A para expansão inline (inicia fechado; clique abre e fecha)
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [checklists, setChecklists] = useState<Record<string, Record<string, boolean>>>({});

  // Objeto Date correspondente à data selecionada
  const activeDateObj = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    return new Date(y, m - 1, d);
  }, [selectedDate]);

  const dayOfWeek = activeDateObj.getDay(); // 0 = Dom, 1 = Seg, ... 6 = Sab

  // Feriado ou Dia Especial
  const holiday = NATIONAL_HOLIDAYS_MAP[selectedDate];
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const isFriday = dayOfWeek === 5;
  const isWorkDay = !holiday && dayOfWeek >= 1 && dayOfWeek <= 4;

  // Caracterização semântica do dia (rotina real do Abimael, contraste correto em Claro/Escuro)
  const dayClassification = useMemo(() => {
    const isVacation = selectedDate >= '2026-12-24' && selectedDate <= '2027-01-04';
    if (holiday) {
      return {
        label: `Feriado · ${holiday.name}`,
        badgeClass: 'bg-medusa-accent/20 text-text-primary border-medusa-accent/45',
        dotClass: 'bg-[#FFF18C]',
      };
    }
    if (isVacation) {
      return {
        label: 'Férias · Revisão leve no NotebookLM',
        badgeClass: 'bg-medusa-primary/18 text-text-primary border-medusa-primary/40',
        dotClass: 'bg-[#71DBD2]',
      };
    }
    if (isFriday) {
      return {
        label: 'Sexta · CIEE (08h–12h)',
        badgeClass: 'bg-medusa-support/18 text-text-primary border-medusa-support/40',
        dotClass: 'bg-[#ADE4B5]',
      };
    }
    if (isWeekend) {
      return {
        label: dayOfWeek === 0 ? 'Domingo · Descanso & Cinema em Inglês' : 'Sábado · Descanso & Revisão leve',
        badgeClass: 'bg-medusa-support/18 text-text-primary border-medusa-support/40',
        dotClass: 'bg-[#ADE4B5]',
      };
    }
    return {
      label: 'TOPPAN · Expediente Fiscal (saída às 14h)',
      badgeClass: 'bg-surface-secondary text-text-secondary border-border/70',
      dotClass: 'bg-medusa-primary',
    };
  }, [holiday, isFriday, isWeekend, dayOfWeek, selectedDate]);

  // Fita da Quinzena (15 dias deslizantes ao redor da data selecionada)
  const fortnightDays = useMemo(() => {
    const list: Array<{ dateStr: string; dayNum: number; weekDayShort: string; isHoliday: boolean; isExam: boolean; isSelected: boolean }> = [];
    const base = new Date(activeDateObj);
    base.setDate(base.getDate() - 7);

    const weekShorts = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

    for (let i = 0; i < 15; i++) {
      const cur = new Date(base);
      cur.setDate(base.getDate() + i);
      const y = cur.getFullYear();
      const m = String(cur.getMonth() + 1).padStart(2, '0');
      const d = String(cur.getDate()).padStart(2, '0');
      const dStr = `${y}-${m}-${d}`;

      const isExam = dStr === '2026-11-08' || dStr === '2026-11-15' || dStr === '2026-11-06' || dStr === '2026-11-17' || dStr === '2026-12-01';

      list.push({
        dateStr: dStr,
        dayNum: cur.getDate(),
        weekDayShort: weekShorts[cur.getDay()],
        isHoliday: Boolean(NATIONAL_HOLIDAYS_MAP[dStr]),
        isExam,
        isSelected: dStr === selectedDate,
      });
    }
    return list;
  }, [activeDateObj, selectedDate]);

  // Navegação
  const handleShiftDate = (days: number) => {
    playFeedback('press');
    const next = new Date(activeDateObj);
    next.setDate(next.getDate() + days);
    const y = next.getFullYear();
    const m = String(next.getMonth() + 1).padStart(2, '0');
    const d = String(next.getDate()).padStart(2, '0');
    const dStr = `${y}-${m}-${d}`;
    setSelectedDate(dStr);
    setAdjustmentState(LearningStorageService.getDayAdjustment(dStr));
    onSelectDate?.(dStr);
  };

  const handleSelectDateDirect = (dStr: string) => {
    playFeedback('press');
    setSelectedDate(dStr);
    setAdjustmentState(LearningStorageService.getDayAdjustment(dStr));
    onSelectDate?.(dStr);
  };

  // Replanejamento do Dia
  const handleSetAdjustmentMode = (mode: DayFocusAdjustmentRecord['mode']) => {
    playFeedback('action');
    let targetTask: string | undefined = undefined;
    let moved: string[] = [];

    if (mode === 'foco_unico') {
      targetTask = 'seed-2026-11-01-fgv-tributario-5h';
      moved = ['seed-2026-11-01-enem-revisao', 'seed-2026-11-01-simulado'];
      triggerIslandNotification({
        title: 'Modo Foco Único Ativado',
        desc: 'Foco exclusivo no curso FGV 5h. Tarefas não fatais movidas para amanhã.',
        badge: 'Foco Único',
        state: 'active',
        durationMs: 4000,
      });
    } else if (mode === 'descanso') {
      moved = ['seed-2026-11-01-fgv-tributario-5h'];
      triggerIslandNotification({
        title: 'Modo Descanso Ativado',
        desc: 'Tarefas flexíveis postergadas. Prazos fatais preservados.',
        badge: 'Descanso',
        state: 'context',
        durationMs: 3500,
      });
    } else {
      triggerIslandNotification({
        title: 'Plano Completo Restaurado',
        desc: 'Todas as tarefas do dia visíveis no cronograma regular.',
        badge: 'Normal',
        state: 'success',
        durationMs: 3000,
      });
    }

    const updated = LearningStorageService.setDayAdjustment(selectedDate, mode, targetTask, moved);
    setAdjustmentState(updated);
    setIsAdjustMenuOpen(false);
  };

  // Itens específicos agendados para a data selecionada (deduplicados por horário + título)
  const dayItems = useMemo(() => {
    const seedForDay = SEED_CALENDAR_EVENTS_2026.filter((it) => it.date === selectedDate);
    const liveForDay = (liveAgendaItems || []).filter((it) => it.date === selectedDate);

    const map = new Map<string, AgendaItem>();
    seedForDay.forEach((it) => map.set(it.id, it));
    liveForDay.forEach((it) => map.set(it.id, it));

    let list = Array.from(map.values());

    if (adjustmentState.mode === 'foco_unico' && adjustmentState.targetTaskId) {
      list = list.filter((it) => it.id === adjustmentState.targetTaskId || it.kind === 'deadline' || it.status === 'completed');
    }

    const seenKeys = new Set<string>();
    return list.filter((it) => {
      const k = `${it.date}|${it.startTime || ''}|${(it.title || '').trim().toLowerCase()}`;
      if (seenKeys.has(k)) return false;
      seenKeys.add(k);
      return true;
    });
  }, [selectedDate, adjustmentState, liveAgendaItems]);

  // Rotina fixa do dia (Bloco C: Manhã • Tarde • Noite)
  const routineForDay = useMemo(() => {
    const slots = BASE_WEEKLY_ROUTINE.filter((r) => r.daysOfWeek.includes(dayOfWeek));
    // Se for feriado nacional, suprime expediente de trabalho
    if (holiday) {
      return slots.filter((s) => s.domain !== 'work');
    }
    return slots;
  }, [dayOfWeek, holiday]);

  const morningSlots = routineForDay.filter((s) => parseInt(s.startTime.slice(0, 2), 10) < 12);
  const afternoonSlots = routineForDay.filter((s) => {
    const h = parseInt(s.startTime.slice(0, 2), 10);
    return h >= 12 && h < 18;
  });
  const eveningSlots = routineForDay.filter((s) => parseInt(s.startTime.slice(0, 2), 10) >= 18);

  // Missão de Estudo Guiada do Dia (Bloco B)
  const guidedStudyMission = useMemo(() => {
    if (selectedDate === '2026-11-01') {
      return {
        track: 'Cursos AAC · Fiscal Tech',
        trackId: 'faculdade' as const,
        topic: 'Aspectos Introdutórios do Sistema Tributário Nacional (FGV — 5h)',
        tag8020: 'Tributário / FGV Executiva',
        durationLabel: '5h AAC (Certificado)',
        videoUrl: 'https://cursosgratuitos.fgv.br/curso/aspectos-introdutorios-do-sistema-tributario-nacional',
        platformName: 'FGV Educação Executiva',
        actionLabel: 'Iniciar Curso na FGV',
        isCritical: true,
        summary: 'Módulos I a IV: Princípios constitucionais tributários, legalidade, anterioridade, imunidades e competências federativas. Nota mínima 7,0.',
      };
    }
    if (selectedDate === '2026-11-02') {
      return {
        track: 'Cursos AAC · Fiscal Tech + ENEM',
        trackId: 'vestibular' as const,
        topic: 'Direito Tributário FGV (5h) + Redação Glau IA',
        tag8020: 'TRI 80/20 & Horas AAC',
        durationLabel: '4h de Imersão (Feriado)',
        videoUrl: 'https://cursosgratuitos.fgv.br/curso/direito-tributario',
        platformName: 'FGV Educação Executiva & Glau IA',
        actionLabel: 'Começar Bloco Prático',
        isCritical: true,
        summary: 'Concluir curso FGV sobre igualdade e capacidade contributiva + 1 Redação Dissertativa na IA Glau com esqueleto de 4 parágrafos.',
      };
    }
    if (dayOfWeek === 1) {
      return {
        track: 'ENEM 2026/2027 · Matemática TRI',
        trackId: 'vestibular' as const,
        topic: 'Matemática Básica: Razão, Proporção e Regra de Três Composta',
        tag8020: 'Alavanca TRI até 950+',
        durationLabel: '60 min',
        videoUrl: 'http://www.youtube.com/user/professorferretto',
        platformName: 'Professor Ferretto & Sandro Curió',
        actionLabel: 'Assistir Aula no Modo Teatro',
        isCritical: false,
        summary: 'Resolução de 15 exercícios no WQD Questões com foco em rapidez e precisão de operações sem calculadora.',
      };
    }
    if (dayOfWeek === 2) {
      return {
        track: 'Cruzeiro do Sul · Administração',
        trackId: 'faculdade' as const,
        topic: 'Gestão da Demanda e Estoques / Psicologia do Trabalho',
        tag8020: 'Avaliações Regulares Blackboard',
        durationLabel: '90 min',
        videoUrl: 'https://cruzeirodosul.blackboard.com/',
        platformName: 'Blackboard Virtual',
        actionLabel: 'Acessar Blackboard',
        isCritical: false,
        summary: 'Revisão das Unidades teóricas e preparação para a Prova Regimental A1.',
      };
    }
    if (dayOfWeek === 3) {
      return {
        track: 'Redação ENEM + Fiscal Tech',
        trackId: 'vestibular' as const,
        topic: 'Estrutura de 4 Parágrafos e Repertórios Legitimados',
        tag8020: 'Meta 900+ Redação',
        durationLabel: '90 min',
        videoUrl: 'https://redacao.glau.com.vc/',
        platformName: 'Glau IA & Cartilha Redação a Mil',
        actionLabel: 'Escrever Rascunho',
        isCritical: false,
        summary: 'Introdução com tese explícita, dois desenvolvimentos argumentativos e proposta de intervenção com os 5 elementos obrigatórios.',
      };
    }
    return {
      track: 'Learning OS · Rotina Regular',
      trackId: 'vestibular' as const,
      topic: 'Ciências da Natureza & Linguagens (TRI 80/20)',
      tag8020: 'Equilíbrio 2º Dia',
      durationLabel: '60 min',
      videoUrl: 'https://pt.khanacademy.org/',
      platformName: 'Khan Academy & Boaro',
      actionLabel: 'Iniciar Sessão de Foco',
      isCritical: false,
      summary: 'Ecologia, Meio Ambiente e Interpretação de Gêneros Textuais com questões comentadas.',
    };
  }, [selectedDate, dayOfWeek]);

  // Iniciar sessão de foco guiada
  const handleStartGuidedSession = useCallback(() => {
    playFeedback('action');
    setCurrentTrackMirror(guidedStudyMission.trackId);
    setIslandState('active');
    triggerIslandNotification({
      title: 'Sessão de Foco Iniciada',
      desc: guidedStudyMission.topic,
      badge: guidedStudyMission.tag8020,
      state: 'active',
      durationMs: 4000,
    });
    if (requestStartStudy) {
      requestStartStudy();
    } else {
      setActiveRoute('educacao');
    }
  }, [guidedStudyMission, setCurrentTrackMirror, setIslandState, triggerIslandNotification, requestStartStudy, setActiveRoute]);

  // Checklist interativo do Bloco A
  const handleToggleChecklist = (taskId: string, key: string, initialChecked: boolean) => {
    playFeedback('toggle');
    const nextVal = LearningStorageService.toggleChecklistItem(taskId, key, initialChecked);
    setChecklists((prev) => ({
      ...prev,
      [taskId]: {
        ...(prev[taskId] || {}),
        [key]: nextVal,
      },
    }));
  };

  const isChecked = (taskId: string, key: string, defaultVal: boolean) => {
    return checklists[taskId]?.[key] !== undefined ? checklists[taskId][key] : defaultVal;
  };

  return (
    <div className="flex flex-col gap-6 w-full animate-in fade-in duration-300">
      {/* 1. FITA DA QUINZENA + AJUSTE RÁPIDO (sem cabeçalho de data duplicado nem '01/Nov' velho) */}
      <section aria-label="Fita de dias" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${dayClassification.dotClass}`} />
            <span className={`text-[11.5px] px-2.5 py-0.5 rounded-full border font-medium ${dayClassification.badgeClass}`}>
              {dayClassification.label}
            </span>
          </div>

          <div className="relative">
            <button
              type="button"
              id="btn-adjust-day-focus"
              onClick={() => setIsAdjustMenuOpen((prev) => !prev)}
              aria-expanded={isAdjustMenuOpen}
              className={`px-3 py-1.5 rounded-xl text-[12px] font-medium flex items-center gap-1.5 whitespace-nowrap border transition-all shadow-subtle ${
                adjustmentState.mode === 'foco_unico'
                  ? 'bg-[#71DBD2]/15 text-[#155B54] dark:text-[#71DBD2] border-[#71DBD2]/40 font-semibold'
                  : adjustmentState.mode === 'descanso'
                  ? 'bg-[#FFF18C]/20 text-[#7A6B0A] dark:text-[#FFF18C] border-[#FFF18C]/40 font-semibold'
                  : 'bg-surface text-text-secondary hover:text-text-primary border-border/70 hover:bg-surface-secondary/60'
              }`}
            >
              <span className="material-symbols-outlined text-[16px] text-medusa-primary">tune</span>
              <span>Ajustar dia</span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-secondary text-text-muted uppercase">
                {adjustmentState.mode === 'foco_unico' ? 'Foco' : adjustmentState.mode === 'descanso' ? 'Descanso' : 'Normal'}
              </span>
            </button>

            {isAdjustMenuOpen && (
              <div
                role="region"
                aria-label="Opções de Ajuste do Dia"
                className="absolute right-0 mt-2 w-72 bg-surface rounded-2xl border border-border/80 shadow-island p-3 flex flex-col gap-2 z-30 animate-in fade-in slide-in-from-top-2"
              >
                <div className="flex items-center justify-between border-b border-border/60 pb-2">
                  <span className="text-[11px] font-medium text-text-muted">Ritmo do dia</span>
                  <button
                    type="button"
                    onClick={() => setIsAdjustMenuOpen(false)}
                    className="p-1 text-text-muted hover:text-text-primary rounded-full"
                  >
                    <span className="material-symbols-outlined text-[14px]">close</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleSetAdjustmentMode('completo')}
                  className={`p-2.5 rounded-xl text-left border transition-all ${
                    adjustmentState.mode === 'completo'
                      ? 'bg-surface-secondary/80 border-medusa-primary/60 font-semibold'
                      : 'hover:bg-surface-secondary/40 border-transparent text-text-secondary'
                  }`}
                >
                  <div className="text-[12px] text-text-primary font-medium">Normal</div>
                  <div className="text-[11px] text-text-muted">Mostra todos os compromissos previstos.</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSetAdjustmentMode('foco_unico')}
                  className={`p-2.5 rounded-xl text-left border transition-all ${
                    adjustmentState.mode === 'foco_unico'
                      ? 'bg-[#71DBD2]/15 border-[#71DBD2]/50 font-semibold'
                      : 'hover:bg-surface-secondary/40 border-transparent text-text-secondary'
                  }`}
                >
                  <div className="text-[12px] text-[#155B54] dark:text-[#71DBD2] font-medium">Foco único</div>
                  <div className="text-[11px] text-text-muted">Prioriza apenas 1 tarefa principal hoje.</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSetAdjustmentMode('descanso')}
                  className={`p-2.5 rounded-xl text-left border transition-all ${
                    adjustmentState.mode === 'descanso'
                      ? 'bg-[#FFF18C]/20 border-[#FFF18C]/50 font-semibold'
                      : 'hover:bg-surface-secondary/40 border-transparent text-text-secondary'
                  }`}
                >
                  <div className="text-[12px] text-[#7A6B0A] dark:text-[#FFF18C] font-medium">Descanso</div>
                  <div className="text-[11px] text-text-muted">Pausa blocos flexíveis sem afetar prazos.</div>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Fita da Quinzena */}
        <div
          role="region"
          aria-label="Fita da Quinzena"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {fortnightDays.map((d) => (
            <button
              key={d.dateStr}
              type="button"
              onClick={() => handleSelectDateDirect(d.dateStr)}
              className={`flex flex-col items-center justify-center min-w-[54px] p-2 rounded-xl border transition-all duration-160 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                d.isSelected
                  ? 'bg-surface-elevated border-medusa-primary shadow-subtle ring-1 ring-medusa-primary'
                  : 'bg-surface border-border/60 hover:bg-surface-secondary/40 text-text-muted'
              }`}
            >
              <span className="text-[10px] font-mono uppercase tracking-wider">{d.weekDayShort}</span>
              <span
                className={`text-[14px] font-mono font-bold my-0.5 ${
                  d.isSelected ? 'text-text-primary' : 'text-text-secondary'
                }`}
              >
                {d.dayNum}
              </span>
              <div className="flex items-center gap-1 h-1.5">
                {d.isHoliday && <span className="w-1.5 h-1.5 rounded-full bg-[#FFF18C]" title="Feriado" />}
                {d.isExam && <span className="w-1.5 h-1.5 rounded-full bg-[#E11D48]" title="Prazo" />}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 2. COMPROMISSOS DO DIA — CARD ÚNICO EXPANSÍVEL (ZERO DUPLICAÇÃO E ZERO ESPAÇO VAZIO) */}
      <section aria-label="Compromissos de hoje" className="flex flex-col gap-3">
        <div className="flex items-center justify-between border-b border-border/60 pb-2">
          <h2 className="text-[14px] font-semibold text-text-primary">
            Compromissos de hoje
          </h2>
          <span className="text-[11px] font-mono text-text-muted">
            {dayItems.length} {dayItems.length === 1 ? 'item' : 'itens'}
          </span>
        </div>

        {dayItems.length === 0 ? (
          <div className="p-5 rounded-2xl bg-surface border border-border/60 text-center text-text-muted text-[13px]">
            Nenhum compromisso agendado para esta data.
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {dayItems.map((item) => {
              const isExpanded = selectedTaskId === item.id;
              const isDone = item.status === 'completed';

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border transition-all duration-200 ${
                    isExpanded
                      ? 'bg-surface-elevated border-medusa-primary/70 shadow-calm'
                      : isDone
                      ? 'bg-surface/50 border-border/50 opacity-75'
                      : 'bg-surface border-border/70 hover:bg-surface-secondary/40 shadow-subtle'
                  }`}
                >
                  {/* Cabeçalho clicável que expande/recolhe o próprio card */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTaskId(isExpanded ? null : item.id);
                      onOpenItemDetail?.(item);
                      playFeedback('press');
                    }}
                    aria-expanded={isExpanded}
                    className="w-full p-4 text-left flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full flex-shrink-0 ${
                            isDone ? 'bg-emerald-500' : item.kind === 'deadline' ? 'bg-[#E11D48]' : 'bg-[#71DBD2]'
                          }`}
                        />
                        <span className="text-[11px] font-mono text-text-muted">
                          {item.startTime ? `${item.startTime} – ${item.endTime}` : 'Dia todo'}
                        </span>
                        {isDone && (
                          <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-medium">
                            Concluído
                          </span>
                        )}
                      </div>
                      <h3 className={`text-[14px] font-semibold leading-snug ${isDone ? 'line-through text-text-muted' : 'text-text-primary'}`}>
                        {item.title}
                      </h3>
                      {item.description && (
                        <p className="text-[12px] text-text-secondary line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <span className="material-symbols-outlined text-[20px] text-text-muted flex-shrink-0 mt-0.5">
                      {isExpanded ? 'expand_less' : 'expand_more'}
                    </span>
                  </button>

                  {/* Detalhes e ações expandidos dentro do MESMO card (zero redundância) */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-2 border-t border-border/60 flex flex-col gap-3 animate-in fade-in duration-150">
                      <div className="space-y-2">
                        <label className="flex items-start gap-2.5 text-[12px] text-text-primary cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isChecked(item.id, 'revisar_conteudo', false)}
                            onChange={() => handleToggleChecklist(item.id, 'revisar_conteudo', false)}
                            className="mt-0.5 rounded border-border text-medusa-primary focus:ring-focus-ring"
                          />
                          <span>Preparar material ou resumo necessário</span>
                        </label>
                        <label className="flex items-start gap-2.5 text-[12px] text-text-primary cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isChecked(item.id, 'concluir_etapa', false)}
                            onChange={() => handleToggleChecklist(item.id, 'concluir_etapa', false)}
                            className="mt-0.5 rounded border-border text-medusa-primary focus:ring-focus-ring"
                          />
                          <span>Concluir e registrar avanço</span>
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setMode('foco');
                            playFeedback('action');
                            triggerIslandNotification({
                              title: 'Modo Foco',
                              desc: item.title,
                              badge: 'Foco',
                              state: 'active',
                              durationMs: 3000,
                            });
                          }}
                          className="btn-interactive px-3.5 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] font-semibold text-[12px] flex items-center gap-1.5 shadow-sm"
                        >
                          <span className="material-symbols-outlined text-[15px]">center_focus_strong</span>
                          <span>Modo Foco</span>
                        </button>

                        {(item.domain === 'education' || item.source?.sourceType === 'education_session' || item.title.includes('NotebookLM')) && (
                          <button
                            type="button"
                            onClick={() => {
                              setCurrentTrackMirror('faculdade');
                              setActiveRoute('educacao');
                            }}
                            className="btn-interactive px-3.5 py-1.5 rounded-xl bg-surface border border-border/70 text-text-primary font-medium text-[12px] flex items-center gap-1.5"
                          >
                            <span className="material-symbols-outlined text-[15px]">school</span>
                            <span>Abrir Educação</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. SESSÃO DE ESTUDO */}
      <section aria-label="Sessão de estudo" className="flex flex-col gap-3">
        <div className="flex items-center justify-between border-b border-border/60 pb-2">
          <h2 className="text-[14px] font-semibold text-text-primary">
            Sessão de estudo
          </h2>
          <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
            {guidedStudyMission.durationLabel}
          </span>
        </div>

        <div className="bg-surface rounded-2xl p-6 border border-border/80 shadow-calm flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
          {/* Faixa decorativa sutil de acento */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-medusa-primary via-[#ADE4B5] to-[#FFF18C]" />

          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-medusa-primary/20 text-[#155B54] dark:text-[#71DBD2] border border-medusa-primary/30">
                {guidedStudyMission.track}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#FFF18C]/25 text-[#7A6B0A] dark:text-[#FFF18C] border border-[#FFF18C]/40">
                {guidedStudyMission.tag8020}
              </span>
              <span className="text-[11px] font-mono text-text-muted">· {guidedStudyMission.platformName}</span>
            </div>

            <h3 className="text-lg sm:text-xl font-bold tracking-tight text-text-primary">
              {guidedStudyMission.topic}
            </h3>

            <p className="text-[13px] text-text-secondary leading-relaxed">
              {guidedStudyMission.summary}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 flex-shrink-0">
            <button
              type="button"
              onClick={handleStartGuidedSession}
              className="btn-interactive px-5 py-2.5 rounded-xl bg-medusa-primary text-[#1C2420] font-bold text-[13px] flex items-center justify-center gap-2 shadow-sm hover:brightness-105"
            >
              <span className="material-symbols-outlined text-[18px]">play_circle</span>
              <span>Começar Sessão (Island)</span>
            </button>

            <a
              href={guidedStudyMission.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-interactive px-4 py-2 rounded-xl bg-surface-secondary text-text-secondary hover:text-text-primary border border-border/70 text-[11px] font-medium flex items-center justify-center gap-1.5 shadow-subtle"
            >
              <span className="material-symbols-outlined text-[15px]">video_library</span>
              <span>Abrir no YouTube / Plataforma ↗</span>
            </a>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------------------
          BLOCO C — FLUXO TEMPORAL DO DIA (MANHÃ • TARDE • NOITE)
         ------------------------------------------------------------------------------ */}
      <section aria-label="Fluxo Temporal do Dia" className="flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-text-secondary">view_timeline</span>
            <h2 className="text-[13px] font-mono uppercase tracking-wider text-text-primary font-bold">
              Bloco C — Fluxo Temporal do Dia (Manhã • Tarde • Noite)
            </h2>
          </div>
          <span className="text-[11px] font-mono text-text-muted">
            Rotina fixa sem poluir o calendário mensal
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Manhã */}
          <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-border/70 shadow-subtle flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px] text-amber-500">wb_sunny</span>
                Manhã (06h–12h)
              </span>
              <span className="text-[10px] font-mono text-text-muted">{morningSlots.length} blocos</span>
            </div>

            {morningSlots.length === 0 ? (
              <p className="text-[12px] text-text-muted italic py-2">Manhã livre de rotina externa.</p>
            ) : (
              <div className="space-y-2.5">
                {morningSlots.map((s) => (
                  <div key={s.id} className="p-2.5 rounded-xl bg-surface-secondary/50 border border-border/50 text-[12px]">
                    <div className="flex items-center justify-between text-[10px] font-mono text-text-muted">
                      <span>{s.startTime} — {s.endTime}</span>
                      <span className="capitalize">{s.categoryName}</span>
                    </div>
                    <div className="font-semibold text-text-primary pt-0.5">{s.title}</div>
                    {s.location && <div className="text-[11px] text-text-muted pt-0.5">{s.location}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tarde */}
          <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-border/70 shadow-subtle flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px] text-orange-500">light_mode</span>
                Tarde (12h–18h)
              </span>
              <span className="text-[10px] font-mono text-text-muted">{afternoonSlots.length} blocos</span>
            </div>

            {afternoonSlots.length === 0 ? (
              <p className="text-[12px] text-text-muted italic py-2">Tarde livre para estudo ou descanso.</p>
            ) : (
              <div className="space-y-2.5">
                {afternoonSlots.map((s) => (
                  <div key={s.id} className="p-2.5 rounded-xl bg-surface-secondary/50 border border-border/50 text-[12px]">
                    <div className="flex items-center justify-between text-[10px] font-mono text-text-muted">
                      <span>{s.startTime} — {s.endTime}</span>
                      <span className="capitalize">{s.categoryName}</span>
                    </div>
                    <div className="font-semibold text-text-primary pt-0.5">{s.title}</div>
                    {s.location && <div className="text-[11px] text-text-muted pt-0.5">{s.location}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Noite */}
          <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-border/70 shadow-subtle flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px] text-indigo-400">nights_stay</span>
                Noite (18h–23h)
              </span>
              <span className="text-[10px] font-mono text-text-muted">{eveningSlots.length} blocos</span>
            </div>

            {eveningSlots.length === 0 ? (
              <p className="text-[12px] text-text-muted italic py-2">Noite livre.</p>
            ) : (
              <div className="space-y-2.5">
                {eveningSlots.map((s) => (
                  <div key={s.id} className="p-2.5 rounded-xl bg-surface-secondary/50 border border-border/50 text-[12px]">
                    <div className="flex items-center justify-between text-[10px] font-mono text-text-muted">
                      <span>{s.startTime} — {s.endTime}</span>
                      <span className="capitalize">{s.categoryName}</span>
                    </div>
                    <div className="font-semibold text-text-primary pt-0.5">{s.title}</div>
                    {s.location && <div className="text-[11px] text-text-muted pt-0.5">{s.location}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
