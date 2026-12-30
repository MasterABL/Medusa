'use client';

import { m } from 'framer-motion';
import { useSystemReducedMotion } from '@/lib/useSystemReducedMotion';
import { motionSpring } from '@/lib/medusaMotion';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { IaHubV2LivePanel } from '@/components/conselho/IaHubV2LivePanel';
import { DailyBriefingCard } from './DailyBriefingCard';
import { QuickCaptureBar } from './QuickCaptureBar';
import type { QuickCapture } from '@/lib/hoje/quickCaptureParser';
import { useAgenda } from '@/context/AgendaContext';
import { usePersonalOS } from '@/context/PersonalOSContext';
import { expandRecurringItems } from '@/components/agenda/agendaHelpers';
import { withoutAgendaExamples } from '@/lib/agendaExamples';
import { buildDailyBriefing, getBriefingPeriod, getRainTripAlert, type BriefingWeather } from '@/lib/hoje/dailyBriefing';
import {
  parseAdaptiveFeedback, recordSuggestionResponse,
  type AdaptiveFeedback, type BriefingSuggestion, type SuggestionResponse,
} from '@/lib/hoje/adaptiveFilter';
import { MapaTrajetoHojeCard } from './MapaTrajetoHojeCard';
import { trackMedusaSignal, useDomainDwell } from '@/lib/learning/medusaLearner';
import { formatYmShortPt, getTodayBrtIso } from '@/lib/dateBrt';
import { analyzeOverdueTasks, type OverdueAnalysisResult } from '@/lib/google/overdueTasksCleaner';
import { focusStatusLabel, knownPercent } from '@/lib/experienceStabilization';
import {
  claimMedusaVoiceChannel,
  isMedusaVoiceChannelActive,
  releaseMedusaVoiceChannel,
} from '@/lib/voice/globalAudioCoordinator';

const BRIEFING_FEEDBACK_KEY = 'medusa:hoje:briefing-feedback:v1';

type HojeTab = 'visao' | 'conselho' | 'tarefas';
type TaskCategory = 'todas' | 'atrasadas' | 'estudo' | 'trabalho' | 'saude' | 'financas' | 'pessoal';

import { visibleSuggestions } from '@/lib/learning/preferences';
import { useDisplayRule } from './useDisplayRule';
import { useCockpit, type GoogleTaskItem } from './CockpitProvider';

const CATEGORY_META: Record<Exclude<TaskCategory, 'todas' | 'atrasadas'>, { label: string; color: string }> = {
  estudo: { label: 'Estudo', color: 'bg-[#C6B7F5]/25 text-[#5D499E] dark:text-[#C6B7F5]' },
  trabalho: { label: 'Trabalho', color: 'bg-[#9ACBF5]/25 text-[#2A5E8A] dark:text-[#9ACBF5]' },
  saude: { label: 'Saúde & Hábitos', color: 'bg-[#94DFC8]/25 text-[#246657] dark:text-[#94DFC8]' },
  financas: { label: 'Finanças', color: 'bg-[#F2CFA0]/30 text-[#8A5D24] dark:text-[#F2CFA0]' },
  pessoal: { label: 'Pessoal', color: 'bg-surface-secondary text-text-secondary' },
};

function classifyTask(title: string, notes?: string | null): Exclude<TaskCategory, 'todas' | 'atrasadas'> {
  const hay = `${title} ${notes || ''}`.toLowerCase();
  if (/(enem|prova|faculdade|cruzeiro|fgv|senac|senai|coursera|mackenzie|objetivo|reda[çc]|psicologia|gest[aã]o|\badm\b|estudo|simulado|vestibular|aula)/.test(hay)) {
    return 'estudo';
  }
  if (/(toppan|inapel|akson|est[aá]gio|vaga|candidatar|entrevista|reuni[aã]o|ordem de servi[çc]o|fiscal|holerite|trabalho|ciee)/.test(hay)) {
    return 'trabalho';
  }
  if (/(exame|m[eé]dico|[aá]gua|garrafa|deus|ora[çc][aã]o|treino|academia|sono|sa[uú]de|hplus)/.test(hay)) {
    return 'saude';
  }
  if (/(\bfatura\b|\bbanco\b|\binter\b|nubank|picpay|\bboleto\b|\bpagar\b|dinheiro|sal[aá]rio|\btim\b|d[ií]vida|\bconta\b)/.test(hay)) {
    return 'financas';
  }
  return 'pessoal';
}

function formatBrl(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatSleep(minutes: number): string {
  if (!minutes || minutes <= 0) return '—';
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`;
}

function formatRelativeTime(iso: string | null): string {
  if (!iso) return 'Aguardando';
  const diffMin = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (diffMin < 1) return 'Agora';
  if (diffMin < 60) return `Há ${diffMin}m`;
  const h = Math.floor(diffMin / 60);
  return h < 24 ? `Há ${h}h` : 'Ontem';
}

export function HojeContainer() {
  const reduced = useSystemReducedMotion();
  const { setActiveRoute, triggerIslandNotification } = useShell();
  useDomainDwell('hoje', 'visao_hoje');

  const [tab, setTab] = useState<HojeTab>('visao');
  const tasksPanelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (tab !== 'tarefas' || !tasksPanelRef.current) return;
    tasksPanelRef.current.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' });
    tasksPanelRef.current.focus({ preventScroll: true });
  }, [tab, reduced]);
  const [mapStageOpen, setMapStageOpen] = useState(false);
  const [mapInitialDest, setMapInitialDest] = useState<string | undefined>(undefined);

  const {hidden, dismiss, restore, data, setData, loading, stale, loadCockpit, togglingFocus, toggleFocus: handleToggleFocusAll} = useCockpit();
  const { items: agendaItems, openCaptureDraft } = useAgenda();
  const { ready: agendaReady } = usePersonalOS();
  const [briefingWeather, setBriefingWeather] = useState<BriefingWeather | null>(null);
  const [briefingFeedback, setBriefingFeedback] = useState<AdaptiveFeedback | null>(null);
  const [weatherTemp, setWeatherTemp] = useState<number | null>(null);
  const [weatherLabel, setWeatherLabel] = useState<string | null>(null);
  const [hideMoney, setHideMoney] = useState(false);


  // Google Tasks 2-vias (adicionar, editar, concluir, excluir e categorizar!)
  const [taskCat, setTaskCat] = useState<TaskCategory>('todas');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDue, setNewTaskDue] = useState('');
  const [creatingTask, setCreatingTask] = useState(false);
  const creatingTaskRef = useRef(false);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const briefingEditTaskId = useRef<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDue, setEditDue] = useState('');

  // Voz sob demanda com estado claro de carregamento
  const [loadingBriefing, setLoadingBriefing] = useState(false);
  const [playingBriefing, setPlayingBriefing] = useState(false);
  const preloadedAudioUrlRef = useRef<string | null>(null);
  const briefingAudioRef = useRef<HTMLAudioElement | null>(null);


  const [addingWater, setAddingWater] = useState(false);
  const [focusConfirmOpen, setFocusConfirmOpen] = useState(false);
  const [expenseBusyId, setExpenseBusyId] = useState<string | null>(null);
  const [expenseFeedback, setExpenseFeedback] = useState<string | null>(null);
  const [quickDestInput, setQuickDestInput] = useState('');

  useEffect(() => {
    const onOpenRoute = (ev: Event) => {
      const custom = ev as CustomEvent<{ destination?: string }>;
      setTab('visao');
      if (custom.detail?.destination) setMapInitialDest(custom.detail.destination);
      setMapStageOpen(true);
    };
    const onSwitchTab = (ev: Event) => {
      const custom = ev as CustomEvent<{ tab?: HojeTab }>;
      if (custom.detail?.tab) setTab(custom.detail.tab);
    };
    const onFocusReview = () => { setTab('visao'); setFocusConfirmOpen(true); };
    window.addEventListener('medusa:review-focus', onFocusReview);
    window.addEventListener('medusa:open-route', onOpenRoute);
    window.addEventListener('medusa:hoje-tab', onSwitchTab);
    return () => {
      window.removeEventListener('medusa:review-focus', onFocusReview);
      window.removeEventListener('medusa:open-route', onOpenRoute);
      window.removeEventListener('medusa:hoje-tab', onSwitchTab);
    };
  }, []);

  // Limpeza de áudio ao desmontar (gerado sob demanda no clique — sem gastar cota TTS à toa!)
  useEffect(() => {
    return () => {
      if (preloadedAudioUrlRef.current) {
        URL.revokeObjectURL(preloadedAudioUrlRef.current);
        preloadedAudioUrlRef.current = null;
      }
      try {
        briefingAudioRef.current?.pause();
      } catch {}
    };
  }, []);

  useEffect(() => {
    try {
      setBriefingFeedback(parseAdaptiveFeedback(localStorage.getItem(BRIEFING_FEEDBACK_KEY)));
    } catch {
      setBriefingFeedback({});
    }
  }, []);

  const saveBriefingFeedback = (key: BriefingSuggestion, response: SuggestionResponse) => {
    const next = recordSuggestionResponse(briefingFeedback ?? {}, key, response, Date.now());
    setBriefingFeedback(next);
    try {
      localStorage.setItem(BRIEFING_FEEDBACK_KEY, JSON.stringify(next));
    } catch { /* Preferences can still be used in memory. */ }
  };

  useEffect(() => {
    fetch('/api/clima')
      .then((r) => r.json())
      .then((c: { temp?: number; tempC?: number; description?: string; condition?: string; briefingWeather?: BriefingWeather | null }) => {
        setBriefingWeather(c.briefingWeather ?? null);
        const t = c.temp ?? c.tempC;
        const desc = c.description || c.condition || '';
        if (typeof t === 'number') {
          setWeatherTemp(t);
          setWeatherLabel(`${Math.round(t)}°C${desc ? ` · ${desc}` : ''}`);
        }
      })
      .catch(() => null);
  }, []);

  // Operações 2-vias reais no Google Tasks!
  const createGoogleTask = async (title: string, dueDate: string | null) => {
    if (!title || creatingTaskRef.current) return false;
    creatingTaskRef.current = true;
    setCreatingTask(true);
    playFeedback('action');
    try {
      const res = await fetch('/api/google/tasks/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          title,
          dueDate,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        triggerIslandNotification({
          title: 'Erro ao criar no Google Tasks',
          desc: json.error || 'Verifique sua conexão Google.',
          state: 'error',
          durationMs: 4000,
        });
        return false;
      }
      playFeedback('success');
      trackMedusaSignal('click', 'hoje', 'google_task_create');
      triggerIslandNotification({
        title: 'Salvo no Google Tasks ',
        desc: title,
        state: 'success',
        durationMs: 3000,
      });
      void loadCockpit(true);
      return true;
    } catch {
      triggerIslandNotification({
        title: 'Criação no Google Tasks sem confirmação',
        desc: 'Confira suas tarefas antes de tentar novamente.',
        state: 'error',
        durationMs: 4000,
      });
      return false;
    } finally {
      creatingTaskRef.current = false;
      setCreatingTask(false);
    }
  };

  const handleCreateGoogleTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTaskTitle;
    const due = newTaskDue;
    if (await createGoogleTask(title.trim(), due || null)) {
      setNewTaskTitle((current) => current === title ? '' : current);
      setNewTaskDue((current) => current === due ? '' : current);
    }
  };

  const handleQuickCapture = async (capture: Exclude<QuickCapture, { kind: 'idea' }>) => {
    if (capture.kind === 'task') return createGoogleTask(capture.title, capture.dueDate);
    openCaptureDraft(capture);
    setActiveRoute('agenda');
    return true;
  };

  const handleToggleGoogleTask = async (task: GoogleTaskItem) => {
    setBusyTaskId(task.id);
    playFeedback('success');
    try {
      const res = await fetch('/api/google/tasks/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle_complete', taskId: task.id }),
      });
      if (res.ok) {
        trackMedusaSignal('accept', 'hoje', 'google_task_complete');
        setData((prev) =>
          prev
            ? { ...prev, agenda: { ...prev.agenda, openTasks: prev.agenda.openTasks.filter((t) => t.id !== task.id) } }
            : prev,
        );
        triggerIslandNotification({
          title: 'Concluída no Google Tasks ',
          desc: task.title,
          state: 'success',
          durationMs: 2500,
        });
      }
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleSaveEditGoogleTask = async (taskId: string) => {
    if (!editTitle.trim()) return;
    setBusyTaskId(taskId);
    playFeedback('action');
    try {
      const res = await fetch('/api/google/tasks/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'edit',
          taskId,
          title: editTitle.trim(),
          dueDate: editDue || null,
        }),
      });
      if (res.ok) {
        setEditingTaskId(null);
        if (briefingEditTaskId.current === taskId) {
          briefingEditTaskId.current = null;
          saveBriefingFeedback('pending', 'edit');
        }
        playFeedback('success');
        triggerIslandNotification({
          title: 'Alterada no Google Tasks ',
          desc: editTitle.trim(),
          state: 'success',
          durationMs: 2500,
        });
        await loadCockpit(true);
      }
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleDeleteGoogleTask = async (task: GoogleTaskItem) => {
    setBusyTaskId(task.id);
    playFeedback('press');
    try {
      const res = await fetch('/api/google/tasks/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', taskId: task.id }),
      });
      if (res.ok) {
        trackMedusaSignal('dismiss', 'hoje', 'google_task_delete');
        setData((prev) =>
          prev
            ? { ...prev, agenda: { ...prev.agenda, openTasks: prev.agenda.openTasks.filter((t) => t.id !== task.id) } }
            : prev,
        );
        triggerIslandNotification({
          title: 'Excluída do Google Tasks',
          desc: task.title,
          state: 'active',
          durationMs: 2500,
        });
      }
    } finally {
      setBusyTaskId(null);
    }
  };

  const stopBriefingAudio = useCallback(() => {
    if (briefingAudioRef.current) {
      briefingAudioRef.current.onended = null;
      briefingAudioRef.current.onerror = null;
      briefingAudioRef.current.pause();
      briefingAudioRef.current.currentTime = 0;
      briefingAudioRef.current = null;
    }
    setPlayingBriefing(false);
    setLoadingBriefing(false);
  }, []);

  const handleToggleBriefing = async () => {
    if (loadingBriefing || playingBriefing) {
      stopBriefingAudio();
      return;
    }
    const channelToken = claimMedusaVoiceChannel(stopBriefingAudio);
    playFeedback('press');
    trackMedusaSignal('voice_play', 'hoje', 'ouvir_meu_dia');
    setLoadingBriefing(true);
    try {
      let url = preloadedAudioUrlRef.current;
      let shouldRevoke = false;
      if (!url) {
        const res = await fetch('/api/android/briefing?format=audio', { cache: 'no-store' });
        if (!res.ok) throw new Error('Áudio indisponível.');
        url = URL.createObjectURL(await res.blob());
        shouldRevoke = true;
      }
      if (!isMedusaVoiceChannelActive(channelToken)) {
        if (shouldRevoke && url) URL.revokeObjectURL(url);
        return;
      }
      const audio = new Audio(url);
      briefingAudioRef.current = audio;
      const cleanup = () => {
        if (briefingAudioRef.current === audio) briefingAudioRef.current = null;
        releaseMedusaVoiceChannel(channelToken);
        setPlayingBriefing(false);
        if (shouldRevoke && url) URL.revokeObjectURL(url);
      };
      audio.onended = cleanup;
      audio.onerror = cleanup;
      await audio.play();
      if (!isMedusaVoiceChannelActive(channelToken)) {
        audio.pause();
        cleanup();
        return;
      }
      setLoadingBriefing(false);
      setPlayingBriefing(true);
    } catch {
      releaseMedusaVoiceChannel(channelToken);
      setLoadingBriefing(false);
      setPlayingBriefing(false);
      triggerIslandNotification({
        title: 'Áudio indisponível agora',
        desc: 'Tente novamente em alguns instantes.',
        state: 'error',
        durationMs: 3200,
      });
    }
  };

  const handleAddWater = async () => {
    if (addingWater) return;
    setAddingWater(true);
    playFeedback('action');
    trackMedusaSignal('click', 'hoje', 'water_add_250');
    try {
      const res = await fetch('/api/hoje/water', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addMl: 250 }),
      });
      const json = (await res.json()) as { ok?: boolean; waterMl?: number };
      if (json.ok && typeof json.waterMl === 'number') {
        setData((prev) => (prev ? { ...prev, energy: { ...prev.energy, waterMl: json.waterMl! } } : prev));
      } else throw new Error();
    } catch {
      triggerIslandNotification({title: 'Água sem confirmação', desc: 'Confira o total antes de tentar novamente.', state: 'error'});
    } finally {
      setAddingWater(false);
    }
  };

  const handlePhoneExpenseAction = async (id: string, action: 'confirm' | 'ignore' | 'undo') => {
    setExpenseBusyId(id);
    setExpenseFeedback(null);
    playFeedback(action === 'confirm' ? 'success' : 'press');
    try {
      const res = await fetch('/api/android/expense-confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pendingId: id, action }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; error?: string; message?: string } | null;
      if (!res.ok || !json?.ok) {
        setExpenseFeedback(json?.error || 'Não foi possível atualizar essa compra agora. Tente novamente.');
        playFeedback('error');
        return;
      }
      if (json.message) {
        triggerIslandNotification({
          title: json.message,
          desc: action === 'undo' ? 'Removido de Finanças' : action === 'confirm' ? 'Lançado em Finanças' : 'Ignorado',
          state: 'success',
          durationMs: 2600,
        });
      }
      await loadCockpit(true);
    } catch {
      setExpenseFeedback('Sem conexão para atualizar a compra agora.');
      playFeedback('error');
    } finally {
      setExpenseBusyId(null);
    }
  };

  const todayIso = data?.now.todayIso || new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);

  const categorizedTasks = useMemo(() => {
    const raw = data?.agenda.openTasks || [];
    return raw.map((t) => {
      const cat = classifyTask(t.title, t.notes);
      const dueDay = t.due_iso ? t.due_iso.slice(0, 10) : null;
      const isOverdue = Boolean(dueDay && dueDay < todayIso);
      return { ...t, category: cat, dueDay, isOverdue };
    });
  }, [data?.agenda.openTasks, todayIso]);

  const filteredTasks = useMemo(() => {
    return categorizedTasks.filter((t) => {
      if (taskCat === 'todas') return true;
      if (taskCat === 'atrasadas') return t.isOverdue;
      return t.category === taskCat;
    });
  }, [categorizedTasks, taskCat]);

  const overdueCount = useMemo(() => categorizedTasks.filter((t) => t.isOverdue).length, [categorizedTasks]);

  const [dateFormatted, setDateFormatted] = useState<string>('');
  useEffect(() => {
    setDateFormatted(
      new Date(todayIso + 'T12:00:00-03:00').toLocaleDateString('pt-BR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        timeZone: 'America/Sao_Paulo',
      }),
    );
  }, [todayIso]);

  const focusInfo = data?.attention.focus;
  const focusLabel = focusStatusLabel(focusInfo?.state, focusInfo?.active, loading, togglingFocus);

  const waterPct = knownPercent(data?.energy.waterMl, data?.energy.waterGoalMl ?? 0);

  const {rule,choose,failed} = useDisplayRule();
  const visibleInsights = visibleSuggestions(data?.insights || [], hidden, rule);

  const briefingNow = new Date();
  const briefingDate = getBriefingPeriod(briefingNow).date;
  const rainTripAlert = getRainTripAlert(briefingNow, briefingWeather,
    stale ? null : data?.now.todayIso, data?.agenda.todayEvents);
  const studyWindows = useMemo(() => {
    if (!agendaReady) return null;
    const day = new Date(`${briefingDate}T12:00:00`);
    return withoutAgendaExamples(expandRecurringItems(agendaItems, day, day), false)
      .flatMap((item) => item.date === briefingDate && item.domain === 'education'
        && item.status !== 'cancelled' && !item.allDay && item.startTime && item.endTime
        ? [{ startTime: item.startTime, endTime: item.endTime }] : []);
  }, [agendaItems, agendaReady, briefingDate]);
  const briefing = buildDailyBriefing({
    now: briefingNow,
    events: data?.agenda.briefingDate === briefingDate ? data.agenda.briefingEvents : null,
    pending: data?.agenda.tasksAvailable ? data.agenda.openTasks.map((task) => ({
      id: task.id, title: task.title, dueDate: task.due_iso?.slice(0, 10),
    })) : null,
    weather: briefingWeather,
    studyWindows,
  });

  const openBriefingTasks = () => {
    setTaskCat('todas');
    setTab('tarefas');
  };

  const editBriefingTask = (id: string) => {
    const task = categorizedTasks.find((item) => item.id === id);
    if (!task) return;
    briefingEditTaskId.current = task.id;
    setEditingTaskId(task.id);
    setEditTitle(task.title);
    setEditDue(task.dueDay || '');
    openBriefingTasks();
  };

  const [overdueAnalysis, setOverdueAnalysis] = useState<OverdueAnalysisResult | null>(null);
  const [cleaningOverdue, setCleaningOverdue] = useState(false);
  const [overdueCleanNotice, setOverdueCleanNotice] = useState<string | null>(null);

  const handleAnalyzeOverdueTasks = () => {
    const todayIso = getTodayBrtIso();
    const res = analyzeOverdueTasks(
      categorizedTasks.map((t) => ({
        id: t.id,
        title: t.title,
        notes: t.notes,
        dueDate: t.dueDay,
        isOverdue: t.isOverdue,
      })),
      todayIso,
    );
    setOverdueAnalysis(res);
    setOverdueCleanNotice(null);
    playFeedback('navigation');
  };

  const handleConfirmCleanOverdue = async () => {
    if (!overdueAnalysis || overdueAnalysis.toDelete.length === 0 || cleaningOverdue) return;
    setCleaningOverdue(true);
    setOverdueCleanNotice(null);
    let deleted = 0;
    let failed = 0;
    for (const item of overdueAnalysis.toDelete) {
      try {
        const res = await fetch('/api/google/tasks/action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'delete', taskId: item.task.id }),
        });
        const j = await res.json().catch(() => null);
        if (res.ok && j?.ok) deleted += 1;
        else failed += 1;
      } catch {
        failed += 1;
      }
    }
    setCleaningOverdue(false);
    setOverdueAnalysis(null);
    setOverdueCleanNotice(
      failed === 0
        ? `${deleted} tarefas expiradas excluídas do Google Tasks.`
        : `${deleted} excluídas; ${failed} falharam no Google Tasks.`,
    );
    playFeedback(failed === 0 ? 'success' : 'error');
    void loadCockpit(true);
  };

  const renderTaskRow = (t: (typeof categorizedTasks)[number]) => {
    const meta = CATEGORY_META[t.category];
    const isEditing = editingTaskId === t.id;
    const isBusy = busyTaskId === t.id;

    if (isEditing) {
      return (
        <div
          key={t.id}
          className="p-2.5 rounded-xl bg-surface-secondary/70 border border-[#94DFC8]/60 flex items-center gap-2 flex-wrap"
        >
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            className="flex-1 min-w-[min(100%,172px)] px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[12.5px] text-text-primary outline-none"
          />
          <input
            type="date"
            value={editDue}
            onChange={(e) => setEditDue(e.target.value)}
            className="px-2 py-1 rounded-lg bg-surface border border-border/70 text-[11.5px] text-text-primary"
          />
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleSaveEditGoogleTask(t.id)}
            className="px-2.5 py-1 rounded-lg bg-[#94DFC8] text-[#10201B] text-[11.5px] font-semibold"
          >
            Salvar
          </button>
          <button
            type="button"
            onClick={() => {
              briefingEditTaskId.current = null;
              setEditingTaskId(null);
            }}
            className="px-2 py-1 text-[11.5px] text-text-muted hover:text-text-primary"
          >
            Cancelar
          </button>
        </div>
      );
    }

    return (
      <div
        key={t.id}
        className={`orbita-task-row group px-3 py-2 rounded-xl border transition-all flex items-center justify-between gap-2 ${
          t.isOverdue
            ? 'bg-[#F0A8B0]/12 border-[#D67280]/40'
            : 'bg-surface-secondary/45 border-border/50 hover:border-border'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleToggleGoogleTask(t)}
            title="Marcar como concluída no Google Tasks"
            className="w-4.5 h-4.5 w-[18px] h-[18px] rounded-md border border-border-strong hover:border-[#2E7D6A] hover:bg-[#94DFC8]/25 flex items-center justify-center shrink-0 transition-colors"
          >
            <span className="material-symbols-outlined text-[13px] opacity-0 group-hover:opacity-100 text-[#2E7D6A] dark:text-[#94DFC8]">
              check
            </span>
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-[12.5px] font-medium text-text-primary truncate">{t.title}</div>
            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${meta.color}`}>{meta.label}</span>
              {t.dueDay && (
                <span
                  className={`text-[10.5px] tabular-nums ${
                    t.isOverdue ? 'text-[#B95C68] dark:text-[#F0A8B0] font-semibold' : 'text-text-muted'
                  }`}
                >
                  {t.isOverdue ? 'Atrasada · ' : ''}
                  {t.dueDay.slice(8, 10)}/{t.dueDay.slice(5, 7)}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0 opacity-80 group-hover:opacity-100">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              briefingEditTaskId.current = null;
              setEditingTaskId(t.id);
              setEditTitle(t.title);
              setEditDue(t.dueDay || '');
            }}
            title="Editar no Google Tasks"
            className="p-1 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface"
          >
            <span className="material-symbols-outlined text-[15px]">edit</span>
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleDeleteGoogleTask(t)}
            title="Excluir do Google Tasks"
            className="p-1 rounded-lg text-text-muted hover:text-[#B95C68] dark:hover:text-[#F0A8B0] hover:bg-surface"
          >
            <span className="material-symbols-outlined text-[15px]">delete</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <main
      className="orbita-hoje w-full pb-24 sm:pb-12 px-4 sm:px-6 max-w-[1440px] mx-auto flex flex-col gap-4 pt-4 flex-1"
      aria-label="Central Hoje do Medusa"
    >
      {/* 1. CABEÇALHO VIVO */}
      <header className="orbita-hoje-header flex flex-col md:flex-row md:items-center justify-between gap-2.5 pb-3 border-b border-border/60">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-text-primary">
              {data ? `${data.now.greeting}, Abimael` : 'Hoje'}
            </h1>
            {data?.now.dayContextLabel && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#94DFC8]/22 text-[#246657] dark:text-[#94DFC8] border border-[#94DFC8]/45">
                {data.now.dayContextLabel}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-[11.5px] text-text-muted mt-0.5 flex-wrap">
            <span className="orbita-date capitalize">{dateFormatted}</span>
            {weatherLabel && (
              <>
                <span>·</span>
                <span>Jundiaí {weatherLabel}</span>
              </>
            )}
            {data?.phone.connected ? (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-text-secondary">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2E7D6A] dark:bg-[#94DFC8]" />
                  Celular: {data.phone.placeLabel || 'Sincronização recente'}
                  {typeof data.phone.batteryPct === 'number' ? ` · ${data.phone.batteryPct}%` : ''}
                </span>
              </>
            ) : data && <span className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-[14px]" aria-hidden="true">smartphone</span>Celular: aguardando sincronização</span>}
          </div>
        </div>

        <div className="orbita-hoje-actions flex items-center gap-1.5 flex-wrap shrink-0">
          <button
            type="button"
            disabled={loadingBriefing}
            onClick={() => void handleToggleBriefing()}
            className={`btn-interactive px-3 py-1.5 rounded-xl text-[12px] font-semibold flex items-center gap-1.5 transition-all disabled:opacity-75 ${
              playingBriefing
                ? 'bg-[#F0A8B0] text-[#1C1416]'
                : 'bg-[#C6B7F5]/28 hover:bg-[#C6B7F5]/40 border border-[#C6B7F5]/55 text-text-primary'
            }`}
          >
            <span className={`material-symbols-outlined text-[16px] ${loadingBriefing ? 'animate-spin' : ''}`}>
              {loadingBriefing ? 'progress_activity' : playingBriefing ? 'stop_circle' : 'graphic_eq'}
            </span>
            <span>{loadingBriefing ? 'Gerando áudio...' : playingBriefing ? 'Parar' : 'Ouvir meu dia'}</span>
          </button>

          <button
            type="button"
            id="btn-hoje-focus-trigger"
            aria-pressed={Boolean(focusInfo?.active)}
            disabled={togglingFocus || !focusInfo}
            onClick={() => {
              if (focusInfo?.state === 'pending' || focusInfo?.active) {
                void handleToggleFocusAll();
              } else {
                setFocusConfirmOpen((v) => !v);
              }
            }}
            className={`btn-interactive px-3 py-1.5 rounded-xl text-[12px] font-semibold flex items-center gap-1.5 transition-all ${
              focusInfo?.active
                ? 'bg-[#94DFC8] text-[#10201B] shadow-subtle'
                : 'bg-surface border border-[#94DFC8]/60 hover:bg-[#94DFC8]/18 text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              {focusInfo?.active ? 'verified_user' : focusInfo?.state === 'pending' ? 'hourglass_top' : 'do_not_disturb_on'}
            </span>
            <span>{focusInfo?.state === 'pending' ? 'Cancelar solicitação' : focusLabel}</span>
          </button>
        </div>
      </header>

      {focusConfirmOpen && !focusInfo?.active && focusInfo?.state !== 'pending' && (
        <section
          id="focus-confirm-panel"
          role="region"
          aria-label="Confirmar solicitação de foco no celular"
          className="p-3.5 rounded-2xl bg-surface border border-[#94DFC8]/60 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-1 text-[12px] text-text-secondary">
            <div className="font-semibold text-text-primary">Confirmar solicitação de Foco em tudo</div>
            <div>
              <strong>Destino:</strong> Celular Android pareado + silenciar avisos do site · <strong>Duração:</strong> 45 min
            </div>
            <div>
              <strong>Efeitos:</strong> solicita Modo Não Perturbe no aparelho. O foco só aparece como ativo após confirmação real do celular.
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              id="btn-cancel-focus-modal"
              onClick={() => setFocusConfirmOpen(false)}
              className="px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] font-medium text-text-secondary hover:text-text-primary"
            >
              Voltar
            </button>
            <button
              type="button"
              id="btn-confirm-focus-request"
              disabled={togglingFocus}
              onClick={() => {
                setFocusConfirmOpen(false);
                void handleToggleFocusAll();
              }}
              className="px-3.5 py-1.5 rounded-xl bg-[#94DFC8] text-[#10201B] text-[12px] font-semibold hover:opacity-95 disabled:opacity-50"
            >
              Confirmar solicitação
            </button>
          </div>
        </section>
      )}

      {stale && <div role="status" className="p-3 rounded-xl bg-[#f2cfa0]/30 text-sm">
        {data ? 'Não foi possível atualizar. Mostrando a última leitura.' : 'Sem acesso aos dados de hoje.'}
        <button className="ml-3 underline" onClick={()=>void loadCockpit()}>Tentar novamente</button>
      </div>}
      {hidden.size > 0 && <button className="self-start text-xs underline" onClick={restore}>
        Restaurar sugestões ocultas nesta sessão ({hidden.size})
      </button>}
      {/* Navegação compacta + botão Trajeto */}
      <nav className="orbita-hoje-nav flex items-center justify-between gap-2 flex-wrap">
        <div className="orbita-segmented flex items-center gap-1 flex-wrap">
          {(
            [
              { id: 'visao', label: 'Hoje', icon: 'wb_sunny' },
              { id: 'conselho', label: 'Conselho', icon: 'forum' },
              {
                id: 'tarefas',
                label: loading && !data ? 'Tarefas (…)' : `Tarefas${categorizedTasks.length ? ` (${categorizedTasks.length})` : ''}`,
                icon: 'checklist',
              },
            ] as Array<{ id: HojeTab; label: string; icon: string }>
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playFeedback('press');
                  trackMedusaSignal('click', 'hoje', `subtab_${item.id}`);
                  setTab(item.id);
                }}
                aria-pressed={active}
                className={`motion-nav-item relative px-2.5 py-1 rounded-xl text-[12px] font-medium flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'text-text-primary font-semibold'
                    : 'text-text-muted hover:text-text-primary hover:bg-surface/60'
                }`}
              >
                {active && <m.span className="motion-selection" layoutId={reduced ? undefined : 'hoje-selection'} transition={motionSpring.precise} aria-hidden="true" />}
                <span className="material-symbols-outlined text-[15px]">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            playFeedback('press');
            setTab('visao');
            setMapStageOpen((v) => !v);
          }}
          className={`px-2.5 py-1 rounded-xl text-[12px] font-medium flex items-center gap-1.5 border transition-all ${
            mapStageOpen
              ? 'bg-[#9ACBF5]/28 border-[#9ACBF5]/60 text-text-primary font-semibold'
              : 'bg-surface border-border/70 text-text-secondary hover:text-text-primary'
          }`}
        >
          <span className="material-symbols-outlined text-[15px]">near_me</span>
          <span>{mapStageOpen ? 'Ocultar trajeto' : 'Trajeto & Mapa'}</span>
        </button>
      </nav>

      {/* ABA 1 — COCKPIT COMPLETO SEM ESPAÇOS VAZIOS */}
      {tab === 'visao' && (
        <div className="flex flex-col gap-3.5">
          <QuickCaptureBar onCapture={handleQuickCapture} />
          {mapStageOpen && (
            <MapaTrajetoHojeCard
              key={mapInitialDest}
              prominent
              weatherTemp={weatherTemp}
              initialDestination={mapInitialDest}
              onClose={() => setMapStageOpen(false)}
            />
          )}

          {(!!data?.insights.length || rule) && <div className="orbita-suggestions-filter">
            <span>Sugestões:</span>
            <div className="orbita-filter-chips" role="group" aria-label="Filtrar sugestões">
              <button type="button" aria-pressed={rule?.value !== 'urgent'} onClick={() => choose('all')}>Todas</button>
              <button type="button" aria-pressed={rule?.value === 'urgent'} onClick={() => choose('urgent')}>Só urgentes</button>
            </div>
            {rule && <details className="orbita-filter-settings"><summary>Preferência</summary>
              <span>Escolha neste navegador em {new Date(rule.confirmedAt).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'})}</span>
              <button type="button" className="underline" onClick={() => choose(null)}>Esquecer preferência</button>
            </details>}
            {failed && <span role="status">Não foi possível salvar a preferência.</span>}
          </div>}
          {visibleInsights.length > 0 && (
            <div className="orbita-alerts grid gap-2.5 grid-cols-[repeat(auto-fit,minmax(min(100%,268px),1fr))]">
              {visibleInsights.map((ins) => {
                const isUrgent = Boolean(ins.urgent || ins.tone === 'blush');
                const palette =
                  ins.tone === 'blush'
                    ? 'bg-[#F0A8B0]/24 dark:bg-[#F0A8B0]/14 border-[#D67280]/60'
                    : ins.tone === 'peach'
                      ? 'bg-[#F2CFA0]/28 dark:bg-[#F2CFA0]/14 border-[#C9964F]/60'
                      : ins.tone === 'lavender'
                        ? 'bg-[#C6B7F5]/22 dark:bg-[#C6B7F5]/14 border-[#9C88DB]/50'
                        : ins.tone === 'sky'
                          ? 'bg-[#9ACBF5]/24 dark:bg-[#9ACBF5]/14 border-[#9ACBF5]/65'
                          : 'bg-[#94DFC8]/20 dark:bg-[#94DFC8]/12 border-[#5EB89C]/50';

                const actionConfig =
                  ins.id === 'agenda-conflito' ? { label: 'Ver horários →', onClick: () => setActiveRoute('agenda') } : ins.id === 'caixa-faturas'
                    ? { label: 'Ver faturas →', onClick: () => setActiveRoute('financas') }
                    : ins.id === 'fadiga-tela'
                      ? { label: focusInfo?.active ? 'Encerrar foco' : focusInfo?.state === 'pending' ? 'Cancelar solicitação' : 'Ativar Foco', onClick: () => { if (focusInfo?.active || focusInfo?.state === 'pending') void handleToggleFocusAll(); else if (focusInfo) setFocusConfirmOpen(true); } }
                      : ins.id === 'energia-real'
                        ? { label: 'Revisão leve →', onClick: () => setActiveRoute('educacao') }
                        : ins.id === 'sexta-ciee'
                          ? { label: 'Abrir Finanças →', onClick: () => setActiveRoute('financas') }
                          : null;

                return (
                  <m.div
                    key={ins.id}
                    layout={reduced ? false : 'position'}
                    transition={motionSpring.precise}
                    data-attention={isUrgent ? 'urgent' : undefined}
                    className={`orbita-alert px-3.5 py-2.5 rounded-2xl border ${palette} flex justify-between gap-2`}
                  >
                    <div className="orbita-alert-text min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-1.5">
                        {isUrgent && <span className="w-1.5 h-1.5 rounded-full bg-[#C45565] dark:bg-[#F0A8B0] shrink-0" />}
                        <span className="text-[12.5px] font-semibold text-text-primary">{ins.title}</span>
                      </div>
                      <p className="text-[11.5px] text-text-secondary leading-snug">{ins.detail}</p>
                      {actionConfig && (
                        <button
                          type="button"
                          onClick={() => {
                            playFeedback('action');
                            trackMedusaSignal('accept', 'hoje', `insight_action_${ins.id}`);
                            actionConfig.onClick();
                          }}
                          className="mt-1 inline-flex items-center px-2.5 py-1 rounded-lg bg-surface/90 dark:bg-surface/80 border border-border/70 hover:border-[#94DFC8] text-[11px] font-semibold text-text-primary transition-colors"
                        >
                          {actionConfig.label}
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label="Ocultar sugestão nesta sessão"
                      onClick={() => {
                        dismiss(ins.id);
                        trackMedusaSignal('dismiss', 'hoje', `insight_${ins.id}`);
                      }}
                      className="text-text-muted hover:text-text-primary p-0.5 shrink-0"
                    >
                      <span className="material-symbols-outlined text-[15px]">close</span>
                    </button>
                  </m.div>
                );
              })}
            </div>
          )}

          {/* FAIXA 1 — 4 CARDS COMPACTOS LADO A LADO EM WIDESCREEN */}
          <div className="orbita-hoje-metrics grid gap-3">
            {/* 1. AGORA / PRÓXIMO */}
            <section className="orbita-metric orbita-metric-next min-h-[112px] p-3.5 rounded-2xl bg-surface border border-[#9ACBF5]/45 shadow-subtle flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-[#3B74A6] dark:text-[#9ACBF5]">schedule</span>
                  <span className="text-[11.5px] font-semibold text-text-secondary">
                    {data?.agenda.nextEvent && !data.agenda.nextEvent.allDay ? 'Próximo' : 'Agora'}
                  </span>
                </div>
                {data?.agenda.nextEvent && <span className="orbita-time-pill">{data.agenda.nextEvent.timeLabel}</span>}
              </div>
              {loading && !data ? (
                <div className="min-h-[52px] flex items-center text-[12px] text-text-muted" role="status" aria-busy="true">Carregando agenda…</div>
              ) : data?.agenda.nextEvent ? (
                <div
                  key={`${data.agenda.nextEvent.title}-${data.agenda.nextEvent.timeLabel}`}
                  className="motion-local-enter orbita-metric-value"
                >
                  <div className="min-w-0">
                    <div className="text-[14px] font-bold text-text-primary leading-snug truncate">{data.agenda.nextEvent.title}</div>
                    {data.agenda.nextEvent.location && <div className="text-[11px] text-text-muted truncate">{data.agenda.nextEvent.location}</div>}
                  </div>

                </div>
              ) : !data ? (
                <div className="min-h-[52px] flex items-center text-[12px] text-text-muted">Agenda indisponível</div>
              ) : (
                <div className="text-[13px] font-medium text-text-primary">Dia livre</div>
              )}
              <div className="orbita-metric-actions">
                <button type="button" onClick={() => setActiveRoute('agenda')} className="orbita-metric-action">Agenda</button>
                  {data?.agenda.nextEvent?.location && (
                    <button
                      type="button"
                      onClick={() => {
                        setMapInitialDest(data?.agenda.nextEvent?.location || '');
                        setMapStageOpen(true);
                      }}
                      className="orbita-metric-action px-2 py-0.5 rounded-lg bg-[#9ACBF5]/22 text-[#2A5E8A] dark:text-[#9ACBF5] text-[10.5px] font-semibold shrink-0 hover:bg-[#9ACBF5]/35"
                    >
                      Ver rota
                    </button>
                  )}
              </div>
            </section>

            {/* 2. LIVRE NO MÊS (com rótulo explícito do mês — zero divergência com Finanças!) */}
            <section
              className={`orbita-metric orbita-metric-money p-3.5 rounded-2xl bg-surface border shadow-subtle flex flex-col justify-between gap-2 ${
                data?.money.freeCash !== null && data?.money.freeCash !== undefined && data.money.freeCash < 0
                  ? 'border-[#D67280]/60 medusa-gentle-urgent'
                  : 'border-[#94DFC8]/45'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="material-symbols-outlined text-[16px] text-[#2E7D6A] dark:text-[#94DFC8]">account_balance_wallet</span>
                  <span className="text-[11.5px] font-semibold text-text-secondary truncate">
                    Livre · {data?.money.referenceMonth ? formatYmShortPt(data.money.referenceMonth) : 'Mês'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button type="button" onClick={() => setHideMoney((v) => !v)} aria-label={hideMoney ? "Mostrar valor" : "Ocultar valor"} aria-pressed={hideMoney} className="text-text-muted hover:text-text-primary">
                    <span className="material-symbols-outlined text-[14px]">{hideMoney ? 'visibility' : 'visibility_off'}</span>
                  </button>

                </div>
              </div>
              <div className="flex items-baseline justify-between gap-1.5 flex-wrap">
                <span
                  className={`text-[20px] font-bold tracking-tight tabular-nums ${
                    data?.money.freeCash !== null && data?.money.freeCash !== undefined && data.money.freeCash < 0
                      ? 'text-[#B95C68] dark:text-[#F0A8B0]'
                      : 'text-[#2E7D6A] dark:text-[#94DFC8]'
                  }`}
                >
                  {hideMoney ? 'R$ ••••' : data?.money.freeCash !== null && data?.money.freeCash !== undefined ? formatBrl(data.money.freeCash) : '—'}
                </span>
                {data && data.money.urgentInvoices.length > 0 && (() => {
                  const inv = data.money.urgentInvoices[0];
                  const absDays = Math.abs(inv.daysLeft);
                  const daysText =
                    inv.daysLeft < 0
                      ? `atrasada ${absDays} ${absDays === 1 ? 'dia' : 'dias'}`
                      : inv.daysLeft === 0
                        ? 'vence hoje'
                        : inv.daysLeft === 1
                          ? 'em 1 dia'
                          : `em ${inv.daysLeft} dias`;
                  return (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10.5px] font-semibold ${
                        inv.daysLeft < 0
                          ? 'bg-[#F0A8B0]/35 text-[#B95C68] dark:text-[#F0A8B0]'
                          : 'bg-[#F2CFA0]/35 text-[#8A5D24] dark:text-[#F2CFA0]'
                      }`}
                    >
                      {inv.cardName} · {daysText}
                    </span>
                  );
                })()}
              </div>
              <div className="text-[11px] text-text-muted">Saldo disponível estimado</div>
              <button type="button" onClick={() => setActiveRoute('financas')} className="orbita-metric-action">Finanças</button>
            </section>

            {/* 3. ESTUDO & REDES */}
            <section className="orbita-metric orbita-metric-study p-3.5 rounded-2xl bg-surface border border-[#C6B7F5]/45 shadow-subtle flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-[#7663B8] dark:text-[#C6B7F5]">school</span>
                  <span className="text-[11.5px] font-semibold text-text-secondary">Estudo & Redes</span>
                </div>
                <button type="button" onClick={() => setActiveRoute('educacao')} className="text-[11px] text-[#7663B8] dark:text-[#C6B7F5] hover:underline">
                  Começar →
                </button>
              </div>
              <div className="text-[13px] font-bold text-text-primary truncate">{data?.attention.studyMission.title || 'Bloco de estudo'}</div>
              {data?.attention.screenTime.hasData ? (
                <div className="flex items-center gap-2 text-[11px] text-text-muted">
                  <span>TikTok {data.attention.screenTime.tiktokMinutes}m</span>
                  <span>·</span>
                  <span>Insta {data.attention.screenTime.instagramMinutes}m</span>
                  <span>·</span>
                  <span>YT {data.attention.screenTime.youtubeMinutes}m</span>
                </div>
              ) : (
                <div className="text-[11px] text-text-muted">Sem leitura de redes hoje</div>
              )}
            </section>

            {/* 4. CORPO & ÁGUA */}
            <section className="orbita-metric orbita-metric-body p-3.5 rounded-2xl bg-surface border border-[#94DFC8]/40 shadow-subtle flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="material-symbols-outlined text-[16px] text-[#2E7D6A] dark:text-[#94DFC8]">watch</span>
                  <span className="text-[11.5px] font-semibold text-text-secondary truncate">Corpo &amp; Água</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveRoute('corpo')}
                  className="text-[11px] text-[#2E7D6A] dark:text-[#94DFC8] hover:underline shrink-0"
                >
                  Corpo →
                </button>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[12.5px] font-bold text-text-primary tabular-nums truncate">
                    {data?.energy.hasWatchData
                      ? data.energy.sleepMinutes > 0
                        ? `${formatSleep(data.energy.sleepMinutes)} · ${data.energy.steps.toLocaleString('pt-BR')} passos`
                        : `${data.energy.steps.toLocaleString('pt-BR')} passos`
                      : 'Sem leitura ainda'}
                  </div>
                  <div className="text-[10.5px] text-text-muted">
                    {data?.energy.hasWatchData
                      ? data.energy.isTodayWatchData === false
                        ? (() => {
                            const raw = data.energy.watchDate || data.energy.watchUpdatedAt || '';
                            const ddmm = raw.length >= 10 ? `${raw.slice(8, 10)}/${raw.slice(5, 7)}` : '';
                            return ddmm ? `Última leitura: ${ddmm}` : 'Leitura anterior';
                          })()
                        : formatRelativeTime(data.energy.watchUpdatedAt)
                      : 'Aguardando relógio'}
                  </div>
                </div>

              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-surface-secondary overflow-hidden">
                  {waterPct !== null && <m.div className="h-full rounded-full bg-gradient-to-r from-[#9ACBF5] to-[#94DFC8] origin-left" initial={false} animate={{ scaleX: waterPct / 100 }} transition={reduced ? {duration: 0} : motionSpring.precise} />}
                </div>
                <span className="text-[10.5px] text-text-muted tabular-nums">{data?.energy.waterMl == null ? 'Sem leitura' : (data.energy.waterMl / 1000).toFixed(2).replace('.', ',') + ' L'}</span>
              </div>
              <button type="button" disabled={addingWater} onClick={() => void handleAddWater()} className="orbita-metric-action orbita-water-action btn-interactive">
                <span aria-hidden="true" className="material-symbols-outlined text-[15px]">water_drop</span>{addingWater ? 'Registrando…' : '+250ml'}
              </button>
            </section>
          </div>

          {/* FAIXA 2 — PREENCHIMENTO INTELIGENTE DA TELA (ZERO VAZIO!) */}
          <div className="orbita-hoje-workspace grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            {/* ESQUERDA (7 cols): TAREFAS INTERATIVAS GOOGLE TASKS 2-VIAS */}
            <section className="orbita-task-panel lg:col-span-7 p-4 rounded-2xl bg-surface border border-border/70 shadow-subtle flex flex-col gap-3">
              <div className="orbita-task-header">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-[14px] font-bold text-text-primary"><span aria-hidden="true" className="material-symbols-outlined text-[17px] text-[#2E7D6A]">check_circle</span>Tarefas do Google</h2>
                  <span
                    aria-busy={loading && !data}
                    className="text-[11px] px-2 py-0.5 rounded-full bg-surface-secondary text-text-muted font-medium"
                  >
                    {!data ? (loading ? 'Carregando…' : '—') : `${filteredTasks.length} pendentes`}
                  </span>
                </div>
                <div className="orbita-filter-chips orbita-task-filters" role="group" aria-label="Filtrar tarefas">
                  {(
                    [
                      { id: 'todas', label: 'Todas' },
                      { id: 'atrasadas', label: !data ? 'Atrasadas (—)' : `Atrasadas (${overdueCount})` },
                      { id: 'estudo', label: 'Estudo' },
                      { id: 'trabalho', label: 'Trabalho' },
                      { id: 'saude', label: 'Saúde' },
                      { id: 'financas', label: 'Finanças' },
                    ] as Array<{ id: TaskCategory; label: string }>
                  ).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setTaskCat(c.id)}
                      aria-pressed={taskCat === c.id}
                      className={`px-2 py-0.5 rounded-lg text-[11px] font-medium transition-colors ${
                        taskCat === c.id
                          ? 'bg-[#94DFC8] text-[#10201B] font-semibold'
                          : 'bg-surface-secondary/70 text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Criar tarefa direto no Google Tasks */}
              <form onSubmit={handleCreateGoogleTask} className="orbita-task-form flex items-center gap-1.5 flex-wrap">
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Nova tarefa…" aria-label="Nova tarefa"
                  className="flex-1 min-w-[min(100%,172px)] px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12.5px] text-text-primary outline-none focus:border-[#94DFC8]"
                />
                <input
                  type="date" aria-label="Vencimento da tarefa"
                  value={newTaskDue}
                  onChange={(e) => setNewTaskDue(e.target.value)}
                  className="px-2 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[11.5px] text-text-secondary"
                />
                <button
                  type="submit"
                  disabled={creatingTask || !newTaskTitle.trim()}
                  className="btn-interactive px-3 py-1.5 rounded-xl bg-[#94DFC8] text-[#10201B] text-[12px] font-semibold disabled:opacity-45 shrink-0"
                >
                  {creatingTask ? '...' : '+ Adicionar'}
                </button>
              </form>

              <div className="orbita-task-list">
                {filteredTasks.length === 0 ? (
                  <p className="text-[12.5px] text-text-muted py-4 text-center">{!data ? (loading ? 'Carregando tarefas…' : 'Tarefas indisponíveis. Tente atualizar.') : 'Nenhuma tarefa nesta categoria.'}</p>
                ) : (
                  filteredTasks.slice(0, 12).map((t) => renderTaskRow(t))
                )}
              </div>

              {filteredTasks.length > 12 && (
                <button
                  type="button"
                  onClick={() => setTab('tarefas')}
                  className="self-start text-[11.5px] font-semibold text-[#2E7D6A] dark:text-[#94DFC8] hover:underline"
                >
                  Ver todas as {filteredTasks.length} tarefas →
                </button>
              )}
            </section>

            {/* DIREITA (5 cols): LINHA DO DIA + ATALHO DE TRAJETO + GASTOS RECENTES */}
            <div className="lg:col-span-5 flex flex-col gap-3.5">
              {/* Cronograma Real de Hoje (agrupa micro-recorrências repetidas como "Pausa para conversar com Deus · 4×") */}
              <section className="p-4 rounded-2xl bg-surface border border-border/70 shadow-subtle flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13.5px] font-bold text-text-primary">Compromissos de Hoje</h2>
                  <span className="text-[11px] text-text-muted">
                    {!data ? (loading ? 'Carregando…' : 'Indisponível') : data.agenda.todayEvents.length
                      ? data.agenda.todayEvents.length === 1
                        ? '1 hoje'
                        : `${data.agenda.todayEvents.length} hoje`
                      : 'Livre'}
                  </span>
                </div>
                {data && data.agenda.todayEvents.length > 0 ? (
                  <div className="space-y-1.5">
                    {(() => {
                      const grouped: Array<{ id: string; title: string; times: string[] }> = [];
                      const byTitle = new Map<string, { id: string; title: string; times: string[] }>();
                      for (const ev of data.agenda.todayEvents) {
                        const key = ev.title.trim().toLowerCase();
                        const hit = byTitle.get(key);
                        if (hit) {
                          hit.times.push(ev.timeLabel);
                        } else {
                          const entry = { id: ev.id, title: ev.title, times: [ev.timeLabel] };
                          byTitle.set(key, entry);
                          grouped.push(entry);
                        }
                      }
                      return grouped.slice(0, 6).map((g) => (
                        <div
                          key={g.id}
                          className="orbita-event-row px-2.5 py-1.5 rounded-xl bg-surface-secondary/50 flex items-center gap-2 text-[12px]"
                        >
                          <span className="font-medium text-text-primary truncate">
                            {g.title}
                            {g.times.length > 1 ? ` (${g.times.length}×)` : ''}
                          </span>
                          <span className="orbita-event-time text-[11px] text-text-muted tabular-nums shrink-0">
                            {g.times.length > 2 ? `${g.times[0]} … ${g.times[g.times.length - 1]}` : g.times.join(' · ')}
                          </span>
                        </div>
                      ));
                    })()}
                  </div>
                ) : (
                  <p className="min-h-[42px] flex items-center text-[12px] text-text-muted">{!data ? (loading ? 'Carregando agenda…' : 'Agenda indisponível') : 'Sem compromissos marcados para hoje.'}</p>
                )}
              </section>

              {/* Atalho Rápido de Trajeto (esconde quando o Mapa já está aberto no palco!) */}
              {!mapStageOpen && (
                <section className="orbita-route-card p-4 rounded-2xl bg-surface border border-[#9ACBF5]/40 shadow-subtle flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13.5px] font-bold text-text-primary">Ir para algum lugar?</h2>
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!quickDestInput.trim()) return;
                      setMapInitialDest(quickDestInput.trim());
                      setMapStageOpen(true);
                      setQuickDestInput('');
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={quickDestInput}
                      onChange={(e) => setQuickDestInput(e.target.value)}
                      placeholder='Ex.: "Maxi Shopping", "TOPPAN"...'
                      className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] text-text-primary outline-none focus:border-[#9ACBF5]"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-xl bg-[#9ACBF5]/30 hover:bg-[#9ACBF5]/45 text-text-primary text-[12px] font-semibold shrink-0"
                    >
                      Abrir
                    </button>
                  </form>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[
                      { label: 'Maxi Shopping', addr: 'Maxi Shopping Jundiaí, Jundiaí - SP' },
                      { label: 'TOPPAN', addr: 'TOPPAN Jundiaí, Jundiaí - SP' },
                      { label: 'Faculdade', addr: 'Universidade Cruzeiro do Sul, Jundiaí - SP' },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setMapInitialDest(p.addr);
                          setMapStageOpen(true);
                        }}
                        className="px-2.5 py-0.5 rounded-full bg-surface-secondary border border-border/60 hover:border-[#9ACBF5] text-[11px] text-text-secondary hover:text-text-primary"
                      >
                        → {p.label}
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Compras Recentes do Celular (separa pendentes de lançadas automaticamente) */}
              {data && data.money.recentPhoneExpenses.length === 0 && <div className="orbita-expense-empty"><span aria-hidden="true" className="material-symbols-outlined text-[18px]">receipt_long</span><div><strong>Últimas compras no celular</strong><p>Sem compras para revisar</p></div></div>}
              {data && data.money.recentPhoneExpenses.length > 0 && (
                <section className="p-4 rounded-2xl bg-surface border border-border/70 shadow-subtle flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[13px] font-bold text-text-primary">Últimas compras no celular</h2>
                    <button
                      type="button"
                      onClick={() => setActiveRoute('financas')}
                      className="text-[11px] text-[#2E7D6A] dark:text-[#94DFC8] hover:underline"
                    >
                      Ver todas →
                    </button>
                  </div>

                  {expenseFeedback && (
                    <p className="text-[11.5px] text-[#B95C68] dark:text-[#F0A8B0] bg-[#F0A8B0]/12 border border-[#F0A8B0]/35 px-2.5 py-1.5 rounded-lg">
                      {expenseFeedback}
                    </p>
                  )}

                  <div className="space-y-1.5">
                    {data.money.recentPhoneExpenses.slice(0, 4).map((exp) => {
                      const isPending = exp.status === 'pending';
                      const isBusy = expenseBusyId === exp.id;
                      return (
                        <div
                          key={exp.id}
                          className={`flex items-center justify-between gap-2 text-[12px] px-2.5 py-2 rounded-xl border ${
                            isPending
                              ? 'bg-[#F2CFA0]/15 border-[#F2CFA0]/45'
                              : 'bg-surface-secondary/50 border-border/50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate text-text-secondary">
                              <strong className="text-text-primary">{exp.merchant}</strong> · {exp.bank_name}
                            </div>
                            <span className="text-[10px] text-text-muted">
                              {isPending ? 'Aguardando sua confirmação' : 'Lançada automaticamente'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="font-semibold text-[#9E6F32] dark:text-[#F2CFA0] tabular-nums">
                              {hideMoney ? '•••' : formatBrl(exp.amount)}
                            </span>
                            {isPending ? (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handlePhoneExpenseAction(exp.id, 'confirm')}
                                  className="px-2 py-0.5 rounded-lg bg-[#94DFC8] text-[#10201B] text-[10.5px] font-semibold disabled:opacity-50"
                                >
                                  Lançar </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handlePhoneExpenseAction(exp.id, 'ignore')}
                                  className="px-1.5 py-0.5 rounded-lg bg-surface border border-border/70 text-[10.5px] text-text-muted hover:text-text-primary disabled:opacity-50"
                                >
                                  Ignorar
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handlePhoneExpenseAction(exp.id, 'undo')}
                                className="text-[11px] text-[#B95C68] dark:text-[#F0A8B0] hover:underline disabled:opacity-50"
                              >
                                {isBusy ? '...' : 'Desfazer'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ABA 2 — CONSELHO DE IAS (1 ÚNICA CAIXA!) */}
      {tab === 'conselho' && <IaHubV2LivePanel />}

      {/* ABA 3 — TODAS AS TAREFAS DO GOOGLE TASKS (CATEGORIZADAS + EDITÁVEIS EM 2 VIAS!) */}
      {tab === 'tarefas' && (
        <div ref={tasksPanelRef} tabIndex={-1} aria-label="Todas as tarefas" className="scroll-mt-4 focus:outline-none p-4 rounded-2xl bg-surface border border-border/70 shadow-subtle flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-[15px] font-bold text-text-primary">
                Google Tasks {data ? `(${filteredTasks.length} de ${categorizedTasks.length})` : '· Sem leitura'}
              </h2>
              {overdueCount > 0 && (
                <button
                  type="button"
                  onClick={handleAnalyzeOverdueTasks}
                  className="btn-interactive px-2.5 py-1 rounded-xl bg-[#F2CFA0]/28 border border-[#C9964F]/55 text-[11.5px] font-semibold text-text-primary flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[14px]">auto_fix_high</span>
                  <span>Analisar atrasadas ({overdueCount})</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: 'todas', label: 'Todas' },
                  { id: 'atrasadas', label: !data ? 'Atrasadas (—)' : `Atrasadas (${overdueCount})` },
                  { id: 'estudo', label: 'Estudo' },
                  { id: 'trabalho', label: 'Trabalho' },
                  { id: 'saude', label: 'Saúde' },
                  { id: 'financas', label: 'Finanças' },
                  { id: 'pessoal', label: 'Pessoal' },
                ] as Array<{ id: TaskCategory; label: string }>
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setTaskCat(c.id)}
                  className={`px-2.5 py-1 rounded-xl text-[11.5px] font-medium transition-colors ${
                    taskCat === c.id
                      ? 'bg-[#94DFC8] text-[#10201B] font-semibold'
                      : 'bg-surface-secondary/70 text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {overdueCleanNotice && (
            <p role="status" className="text-[12px] px-3 py-2 rounded-xl bg-[#94DFC8]/18 border border-[#5EB89C]/45 text-text-primary">
              {overdueCleanNotice}
            </p>
          )}

          {overdueAnalysis && (
            <div className="p-3.5 rounded-2xl bg-surface-secondary/60 border border-border/70 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-[12.5px] font-semibold text-text-primary">
                  {overdueAnalysis.toDelete.length} expiradas para excluir · {overdueAnalysis.toPreserve.length} preservadas (saúde, hábitos e finanças)
                </div>
                <div className="flex items-center gap-2">
                  {overdueAnalysis.toDelete.length > 0 && (
                    <button
                      type="button"
                      disabled={cleaningOverdue}
                      onClick={() => void handleConfirmCleanOverdue()}
                      className="px-3 py-1 rounded-xl bg-[#F0A8B0]/35 border border-[#D67280]/60 text-[11.5px] font-semibold text-text-primary disabled:opacity-50"
                    >
                      {cleaningOverdue ? 'Excluindo...' : `Excluir ${overdueAnalysis.toDelete.length} no Google Tasks`}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setOverdueAnalysis(null)}
                    className="px-2 py-1 rounded-lg text-[11.5px] text-text-muted hover:text-text-primary"
                  >
                    Fechar
                  </button>
                </div>
              </div>
              {overdueAnalysis.toDelete.length > 0 && (
                <ul className="max-h-40 overflow-y-auto space-y-1 text-[11.5px]">
                  {overdueAnalysis.toDelete.map((d) => (
                    <li key={d.task.id} className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-surface/80">
                      <span className="truncate text-text-primary">{d.task.title}</span>
                      <span className="text-[10.5px] font-mono text-text-muted shrink-0">{d.reason}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <form onSubmit={handleCreateGoogleTask} className="flex items-center gap-2 flex-wrap">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Nova tarefa (salva direto no seu Google Tasks)..."
              className="flex-1 min-w-[min(100%,172px)] px-3 py-2 rounded-xl bg-surface-secondary border border-border/70 text-[12.5px] text-text-primary outline-none focus:border-[#94DFC8]"
            />
            <input
              type="date"
              value={newTaskDue}
              onChange={(e) => setNewTaskDue(e.target.value)}
              className="px-2.5 py-2 rounded-xl bg-surface-secondary border border-border/70 text-[12px] text-text-secondary"
            />
            <button
              type="submit"
              disabled={creatingTask || !newTaskTitle.trim()}
              className="btn-interactive px-4 py-2 rounded-xl bg-[#94DFC8] text-[#10201B] text-[12px] font-semibold disabled:opacity-45 shrink-0"
            >
              {creatingTask ? 'Salvando...' : '+ Criar no Google Tasks'}
            </button>
          </form>

          <div className="space-y-1.5">
            {filteredTasks.length === 0 ? (
              <p className="text-[13px] text-text-muted py-6 text-center">{!data ? (loading ? 'Carregando tarefas…' : 'Tarefas indisponíveis. Tente atualizar.') : 'Nenhuma tarefa nesta categoria.'}</p>
            ) : (
              filteredTasks.map((t) => renderTaskRow(t))
            )}
          </div>
        </div>
      )}
    </main>
  );
}
