'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { playFeedback } from '@/lib/audioFeedback';
import { useAgenda } from '@/context/AgendaContext';
import {
  buildDueRadar,
  computeMonthlyCashflowIntelligence,
  computePlan2027Projection,
  computeRealEquation,
} from '@/lib/finance/engine';
import {
  buildSpendingIntelligence,
  type SpendingIntelligenceReport,
} from '@/lib/finance/categorizer';
import type {
  DueRadarItem,
  FinanceBundle,
  MonthlyCashflowIntelligence,
  Plan2027Projection,
  RealEquationResult,
} from '@/lib/finance/types';

export type FinanceEntityType =
  | 'settings'
  | 'extra_income'
  | 'fixed'
  | 'variable'
  | 'card'
  | 'invoice'
  | 'debt'
  | 'goal';

export type FinanceTabId = 'visao' | 'insights' | 'cartoes' | 'fluxo' | 'openfinance';

interface FinanceContextValue {
  bundle: FinanceBundle | null;
  loading: boolean;
  saving: boolean;
  lastSavedAt: string | null;
  error: string | null;
  selectedMonth: string; // YYYY-MM
  setSelectedMonth: (ym: string) => void;
  activeTab: FinanceTabId;
  setActiveTab: (tab: FinanceTabId) => void;
  equation: RealEquationResult | null;
  cashflow: MonthlyCashflowIntelligence | null;
  radar: DueRadarItem[];
  projection2027: Plan2027Projection | null;
  intelligence: SpendingIntelligenceReport | null;
  agendaSyncedCount: number;
  refresh: () => Promise<void>;
  applyBundle: (next: FinanceBundle) => void;
  updateSettings: (patch: Record<string, unknown>) => Promise<boolean>;
  createEntity: (entity: Exclude<FinanceEntityType, 'settings'>, data: Record<string, unknown>) => Promise<boolean>;
  updateEntity: (entity: Exclude<FinanceEntityType, 'settings'>, id: string, data: Record<string, unknown>) => Promise<boolean>;
  deleteEntity: (entity: Exclude<FinanceEntityType, 'settings'>, id: string) => Promise<boolean>;
}

const FinanceContext = createContext<FinanceContextValue | undefined>(undefined);

function getDefaultReferenceMonth(): string {
  const now = new Date();
  if (now.getFullYear() === 2026 && now.getMonth() === 11 && now.getDate() >= 20) {
    return '2027-01';
  }
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function applyOptimisticPatch(
  prev: FinanceBundle,
  method: 'POST' | 'PATCH' | 'DELETE',
  payload: Record<string, unknown>,
): FinanceBundle {
  const entity = String(payload.entity || '');
  const id = String(payload.id || '');
  const data = (payload.data || {}) as Record<string, unknown>;

  if (method === 'PATCH' && entity === 'settings') {
    return {
      ...prev,
      settings: {
        ...prev.settings,
        ...(data as Partial<FinanceBundle['settings']>),
      },
    };
  }

  if (method === 'PATCH') {
    if (entity === 'fixed') {
      return {
        ...prev,
        fixedBills: prev.fixedBills.map((item) => (item.id === id ? { ...item, ...data } : item)),
      };
    }
    if (entity === 'variable') {
      return {
        ...prev,
        variableExpenses: prev.variableExpenses.map((item) => (item.id === id ? { ...item, ...data } : item)),
      };
    }
    if (entity === 'extra_income') {
      return {
        ...prev,
        extraIncomes: (prev.extraIncomes || []).map((item) => (item.id === id ? { ...item, ...data } : item)),
      };
    }
    if (entity === 'card') {
      return {
        ...prev,
        creditCards: prev.creditCards.map((item) => (item.id === id ? { ...item, ...data } : item)),
      };
    }
    if (entity === 'invoice') {
      return {
        ...prev,
        invoices: prev.invoices.map((item) => (item.id === id ? { ...item, ...data } : item)),
      };
    }
    if (entity === 'debt') {
      return {
        ...prev,
        debts: prev.debts.map((item) => (item.id === id ? { ...item, ...data } : item)),
      };
    }
    if (entity === 'goal') {
      return {
        ...prev,
        goals: prev.goals.map((item) => (item.id === id ? { ...item, ...data } : item)),
      };
    }
  }

  if (method === 'DELETE') {
    if (entity === 'fixed') return { ...prev, fixedBills: prev.fixedBills.filter((x) => x.id !== id) };
    if (entity === 'variable') return { ...prev, variableExpenses: prev.variableExpenses.filter((x) => x.id !== id) };
    if (entity === 'extra_income') return { ...prev, extraIncomes: (prev.extraIncomes || []).filter((x) => x.id !== id) };
    if (entity === 'card') {
      return {
        ...prev,
        creditCards: prev.creditCards.filter((x) => x.id !== id),
        invoices: prev.invoices.filter((x) => x.card_id !== id),
      };
    }
    if (entity === 'invoice') return { ...prev, invoices: prev.invoices.filter((x) => x.id !== id) };
    if (entity === 'debt') return { ...prev, debts: prev.debts.filter((x) => x.id !== id) };
    if (entity === 'goal') return { ...prev, goals: prev.goals.filter((x) => x.id !== id) };
  }

  return prev;
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { addExternalItem } = useAgenda();
  const [bundle, setBundle] = useState<FinanceBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>(getDefaultReferenceMonth);
  const [activeTab, setActiveTab] = useState<FinanceTabId>('visao');
  const dueAlertPlayedRef = useRef(false);
  const bundleRef = useRef<FinanceBundle | null>(null);
  bundleRef.current = bundle;

  const refresh = useCallback(async () => {
    if (pathname === '/login') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/financas', { cache: 'no-store' });
      if (res.status === 401) {
        setLoading(false);
        return;
      }
      const data = (await res.json()) as { ok?: boolean; bundle?: FinanceBundle; error?: string };
      if (!res.ok || !data.ok || !data.bundle) {
        setError(data.error || 'Falha ao carregar finanças do Supabase.');
      } else {
        setBundle(data.bundle);
      }
    } catch {
      setError('Sem conexão com /api/financas.');
    } finally {
      setLoading(false);
    }
  }, [pathname]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const applyBundle = useCallback((next: FinanceBundle) => {
    setBundle(next);
    setLastSavedAt(new Date().toISOString());
    setError(null);
  }, []);

  /**
   * Optimistic UI (0ms response!):
   * Applies local patch & subtle audio immediately; rolls back cleanly if Supabase rejects.
   */
  const mutate = useCallback(
    async (
      method: 'POST' | 'PATCH' | 'DELETE',
      payload: Record<string, unknown>,
      playDeleteSound = false,
    ): Promise<boolean> => {
      const snapshot = bundleRef.current;
      if (snapshot && (method === 'PATCH' || method === 'DELETE')) {
        setBundle(applyOptimisticPatch(snapshot, method, payload));
      }
      playFeedback(playDeleteSound ? 'delete' : 'finance_confirm');
      setSaving(true);
      setError(null);

      try {
        const res = await fetch('/api/financas', {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as { ok?: boolean; bundle?: FinanceBundle; error?: string };
        if (!res.ok || !data.ok || !data.bundle) {
          if (snapshot) setBundle(snapshot); // Safe rollback
          setError(data.error || 'Não foi possível salvar no Supabase.');
          playFeedback('error');
          return false;
        }
        setBundle(data.bundle);
        setLastSavedAt(new Date().toISOString());
        return true;
      } catch {
        if (snapshot) setBundle(snapshot); // Safe rollback
        setError('Erro de rede ao salvar no Supabase.');
        playFeedback('error');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [],
  );

  const updateSettings = useCallback(
    (patch: Record<string, unknown>) => mutate('PATCH', { entity: 'settings', data: patch }),
    [mutate],
  );

  const createEntity = useCallback(
    (entity: Exclude<FinanceEntityType, 'settings'>, data: Record<string, unknown>) =>
      mutate('POST', { entity, data }),
    [mutate],
  );

  const updateEntity = useCallback(
    (entity: Exclude<FinanceEntityType, 'settings'>, id: string, data: Record<string, unknown>) =>
      mutate('PATCH', { entity, id, data }),
    [mutate],
  );

  const deleteEntity = useCallback(
    (entity: Exclude<FinanceEntityType, 'settings'>, id: string) =>
      mutate('DELETE', { entity, id }, true),
    [mutate],
  );

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const equation = useMemo(
    () => (bundle ? computeRealEquation(bundle, selectedMonth) : null),
    [bundle, selectedMonth],
  );

  const cashflow = useMemo(
    () => (bundle ? computeMonthlyCashflowIntelligence(bundle, selectedMonth) : null),
    [bundle, selectedMonth],
  );

  const radar = useMemo(
    () => (bundle ? buildDueRadar(bundle, todayIso, 15) : []),
    [bundle, todayIso],
  );

  const projection2027 = useMemo(
    () => (bundle ? computePlan2027Projection(bundle) : null),
    [bundle],
  );

  const intelligence = useMemo(
    () => (bundle ? buildSpendingIntelligence(bundle) : null),
    [bundle],
  );

  // Automatic Finanças -> Agenda bridge: injects upcoming Radar deadlines into Agenda with high priority (deduplicated by ID)
  useEffect(() => {
    if (!radar.length || pathname === '/login') return;
    const nowIso = new Date().toISOString();
    for (const item of radar) {
      const amountBrl = item.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
      addExternalItem({
        id: `fin-radar-${item.id}-${item.dueDate}`,
        title: `${item.isUrgent ? '[URGENTE] ' : ''}${item.title} · ${amountBrl}`,
        kind: 'deadline',
        domain: 'finance',
        categoryId: 'cat-finance',
        colorId: item.isUrgent ? 'rose' : 'amber',
        date: item.dueDate,
        startTime: '09:00',
        endTime: '09:30',
        durationMinutes: 30,
        allDay: false,
        description: `${item.subtitle} — Sincronizado automaticamente do Radar de Finanças (Medusa).`,
        source: {
          sourceType: 'finance_deadline',
          sourceId: item.id,
          sourceLabel: 'Radar de Finanças',
        },
        status: 'scheduled',
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }
  }, [radar, addExternalItem, pathname]);

  // Subtle low tone ONCE per session if an item is due today or tomorrow
  useEffect(() => {
    if (dueAlertPlayedRef.current || !radar.length) return;
    if (radar.some((r) => r.isTomorrowOrToday)) {
      dueAlertPlayedRef.current = true;
      playFeedback('finance_due_alert');
    }
  }, [radar]);

  return (
    <FinanceContext.Provider
      value={{
        bundle,
        loading,
        saving,
        lastSavedAt,
        error,
        selectedMonth,
        setSelectedMonth,
        activeTab,
        setActiveTab,
        equation,
        cashflow,
        radar,
        projection2027,
        intelligence,
        agendaSyncedCount: radar.length,
        refresh,
        applyBundle,
        updateSettings,
        createEntity,
        updateEntity,
        deleteEntity,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance deve ser usado dentro de FinanceProvider');
  }
  return ctx;
}
