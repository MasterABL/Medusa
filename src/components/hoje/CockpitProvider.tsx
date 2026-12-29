'use client';
import type { BriefingEvent } from '@/lib/hoje/dailyBriefing';
import { useHiddenSuggestions } from './useHiddenSuggestions';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { trackMedusaSignal } from '@/lib/learning/medusaLearner';

export interface GoogleTaskItem {
  id: string;
  title: string;
  notes?: string | null;
  due_iso: string | null;
  status: string;
}

interface CockpitData {
  ok: boolean;
  now: {
    greeting: string;
    dayContextLabel: string;
    todayIso: string;
    brtHour: number;
    isFridayCiee: boolean;
  };
  agenda: {
    nextEvent: { id: string; title: string; timeLabel: string; location: string | null; allDay: boolean } | null;
    todayEvents: Array<{ id: string; title: string; timeLabel: string; location: string | null; allDay: boolean }>;
    openTasks: GoogleTaskItem[];
    briefingDate?: string;
    briefingEvents?: BriefingEvent[] | null;
    tasksAvailable?: boolean;
  };
  money: {
    freeCash: number | null;
    urgentInvoices: Array<{ id: string; cardName: string; amount: number; dueDate: string; daysLeft: number }>;
    recentPhoneExpenses: Array<{
      id: string;
      bank_name: string;
      merchant: string;
      amount: number;
      remaining_free_cash: number | null;
      status: string;
      detected_at: string;
    }>;
    referenceMonth: string;
  };
  energy: {
    hasWatchData: boolean;
    isTodayWatchData?: boolean;
    watchDate?: string | null;
    steps: number;
    sleepMinutes: number;
    activeCalories: number;
    avgHeartRate: number | null;
    watchUpdatedAt: string | null;
    waterMl: number | null;
    waterGoalMl: number;
  };
  phone: {
    connected: boolean;
    placeLabel: string | null;
    batteryPct: number | null;
    isCharging: boolean;
    lastSeenAt: string | null;
  };
  attention: {
    studyMission: { title: string; durationLabel: string; subtitle: string };
    focus: { active: boolean; state: 'idle' | 'pending' | 'applied' | 'blocked'; reason: string | null; ackedAt: string | null };
    screenTime: {
      hasData: boolean;
      tiktokMinutes: number;
      instagramMinutes: number;
      youtubeMinutes: number;
      limitMinutes: number;
      shieldActive: boolean;
      updatedAt: string | null;
    };
  };
  insights: Array<{
    id: string;
    tone: 'mint' | 'peach' | 'blush' | 'lavender' | 'sky';
    urgent?: boolean;
    title: string;
    detail: string;
  }>;
}


function useTodayState() {
  const { activeRoute, triggerIslandNotification, toggleQuiet } = useShell();
  const [data, setData] = useState<CockpitData | null>(null);
  const [loading, setLoading] = useState(true);
  const [stale, setStale] = useState(false);
  const [togglingFocus, setTogglingFocus] = useState(false);
  const read = useRef<AbortController | null>(null);
  const ownsQuiet = useRef(false);
  const busy = useRef(false);

  const loadCockpit = useCallback(async (silent = false) => {
    read.current?.abort();
    const controller = new AbortController();
    read.current = controller;
    const deadline = setTimeout(() => controller.abort(), 15000);
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/hoje/cockpit', { cache: 'no-store', signal: controller.signal });
      const next: CockpitData = await res.json();
      if (!res.ok || !next?.ok || !next.now?.todayIso || !next.attention?.focus ||
          !Array.isArray(next.agenda?.openTasks) || !next.money || !next.energy || !next.phone ||
          !Array.isArray(next.insights)) throw new Error('Painel indisponível');
      if (read.current !== controller) return;
      if (ownsQuiet.current && !next.attention.focus.active) {
        toggleQuiet(false);
        ownsQuiet.current = false;
      }
      setData(next);
      setStale(false);
    } catch {
      if (read.current === controller) setStale(true);
    } finally {
      clearTimeout(deadline);
      if (read.current === controller) {
        read.current = null;
        setLoading(false);
      }
    }
  }, [toggleQuiet]);

  useEffect(() => {
    if (activeRoute !== 'hoje') return;
    const refresh = () => {
      if (!document.hidden && !read.current && !busy.current) void loadCockpit(true);
    };
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refresh, 30000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      read.current?.abort();
      read.current = null;
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('online', refresh);
    };
  }, [activeRoute, loadCockpit]);

  const toggleFocus = async () => {
    if (busy.current || !data) return;
    const isPending = data.attention.focus.state === 'pending';
    const isConfirmedActive = data.attention.focus.active;
    const command = isPending ? 'cancel_pending' : isConfirmedActive ? 'disable_dnd' : 'enable_dnd';
    busy.current = true;
    setTogglingFocus(true);
    try {
      const response = await fetch('/api/android/focus', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          command,
          durationMinutes: 45,
          reason:
            command === 'enable_dnd'
              ? 'Foco em tudo · Hoje'
              : command === 'cancel_pending'
                ? 'Solicitação cancelada pelo usuário'
                : 'Foco encerrado · Hoje',
        }),
      });
      const result = await response.json();
      if (!response.ok || !result?.ok) throw new Error();
      if (command !== 'cancel_pending' && !result.commandId) throw new Error();
      read.current?.abort();
      read.current = null;
      setLoading(false);

      if (command === 'cancel_pending') {
        setData(prev => prev && ({ ...prev, attention: { ...prev.attention,
          focus: { active: false, state: 'idle', reason: 'Solicitação cancelada', ackedAt: null } } }));
        ownsQuiet.current = false;
        toggleQuiet(false);
        playFeedback('press');
        triggerIslandNotification({
          title: 'Solicitação cancelada',
          desc: 'Nenhum foco ativo no celular',
          state: 'idle',
          durationMs: 2600,
        });
      } else {
        const enabling = command === 'enable_dnd';
        setData(prev => prev && ({ ...prev, attention: { ...prev.attention,
          focus: {
            active: false,
            state: 'pending',
            reason: enabling ? 'Solicitado · aguardando confirmação do celular' : 'Cancelamento solicitado · aguardando celular',
            ackedAt: null,
          } } }));
        ownsQuiet.current = enabling;
        toggleQuiet(enabling);
        playFeedback('action');
        triggerIslandNotification({
          title: enabling ? 'Foco solicitado' : 'Encerramento solicitado',
          desc: 'Aguardando confirmação do celular',
          state: 'active',
          durationMs: 2600,
        });
        trackMedusaSignal('focus_start', 'hoje', enabling ? 'focus_on' : 'focus_off');
      }
    } catch {
      triggerIslandNotification({ title: 'Foco sem confirmação', desc: 'Confira a conexão e tente novamente.', state: 'error' });
    } finally {
      busy.current = false;
      setTogglingFocus(false);
    }
  };
  const suggestions = useHiddenSuggestions(data?.now.todayIso ?? '');
  return { ...suggestions, data, setData, loading, stale, loadCockpit, togglingFocus, toggleFocus };
}
const Cockpit = createContext<ReturnType<typeof useTodayState> | null>(null);
export function CockpitProvider({children}: React.PropsWithChildren) {
  const state = useTodayState();
  return <Cockpit.Provider value={state}>{children}</Cockpit.Provider>;
}
export function useCockpit() {
  const state = useContext(Cockpit);
  if (!state) throw new Error('Painel Hoje indisponível');
  return state;
}
