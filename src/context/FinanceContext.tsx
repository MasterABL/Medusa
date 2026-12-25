'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { playFeedback } from '@/lib/audioFeedback';
import {
  buildDueRadar,
  computePlan2027Projection,
  computeRealEquation,
} from '@/lib/finance/engine';
import type {
  DueRadarItem,
  FinanceBundle,
  Plan2027Projection,
  RealEquationResult,
} from '@/lib/finance/types';

export type FinanceEntityType = 'settings' | 'fixed' | 'variable' | 'card' | 'invoice' | 'debt' | 'goal';

interface FinanceContextValue {
  bundle: FinanceBundle | null;
  loading: boolean;
  saving: boolean;
  lastSavedAt: string | null;
  error: string | null;
  selectedMonth: string; // YYYY-MM
  setSelectedMonth: (ym: string) => void;
  equation: RealEquationResult | null;
  radar: DueRadarItem[];
  projection2027: Plan2027Projection | null;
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
  // In late Dec 2026 (day >= 20), default focus is Jan 2027 so upcoming Jan invoices are immediately visible
  if (now.getFullYear() === 2026 && now.getMonth() === 11 && now.getDate() >= 20) {
    return '2027-01';
  }
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [bundle, setBundle] = useState<FinanceBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>(getDefaultReferenceMonth);
  const dueAlertPlayedRef = useRef(false);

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

  const mutate = useCallback(
    async (method: 'POST' | 'PATCH' | 'DELETE', payload: Record<string, unknown>, playDeleteSound = false): Promise<boolean> => {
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
          setError(data.error || 'Não foi possível salvar no Supabase.');
          playFeedback('error');
          return false;
        }
        setBundle(data.bundle);
        setLastSavedAt(new Date().toISOString());
        playFeedback(playDeleteSound ? 'delete' : 'finance_confirm');
        return true;
      } catch {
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

  const radar = useMemo(
    () => (bundle ? buildDueRadar(bundle, todayIso, 15) : []),
    [bundle, todayIso],
  );

  const projection2027 = useMemo(
    () => (bundle ? computePlan2027Projection(bundle) : null),
    [bundle],
  );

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
        equation,
        radar,
        projection2027,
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
