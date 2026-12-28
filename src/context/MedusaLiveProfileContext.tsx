'use client';

import {studyFields} from '@/lib/progress';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';

export interface LiveInvoiceCard {
  id: string;
  card: string;
  dueDay: string;
  months: Array<{ m: string; v: number; paid?: boolean }>;
}

export interface LiveFixedBill {
  id: string;
  title: string;
  amount: number | null;
  due: string;
  active: boolean;
  tag: 'essencial' | 'revisar' | 'cortar' | 'variavel';
}

export interface LiveMedicalExam {
  id: string;
  name: string;
  status: 'a_agendar' | 'agendado' | 'retirar_resultado' | 'concluido';
  dateLabel: string;
  notes: string;
}

export interface LiveVariableExpense {
  id: string;
  title: string;
  amount: number;
  date: string;
}

export interface LiveStudyTimelineItem {
  id: string;
  slot: string;
  title: string;
  track: string;
  done: boolean;
  updatedAt?: string;
}

export interface MedusaLiveProfile {
  saldoAtual: number;
  salarioMensal?: number;
  diasPagamento?: string;
  dividaPai: number;
  dividaPaiPaid: boolean;
  oculosMin: number;
  oculosMax: number;
  oculosBought: boolean;
  pesoKg: number;
  alturaM: number;
  dormirMeta: string;
  aacHoras: number;
  faturas: LiveInvoiceCard[];
  fixos: LiveFixedBill[];
  gastosVariaveis?: LiveVariableExpense[];
  pluggyItemIds?: string[];
  studyTimeline?: LiveStudyTimelineItem[];
  exames: LiveMedicalExam[];
  updatedAt?: string;
}

// Zero dado pessoal/financeiro/médico hardcoded no bundle público do cliente!
// Tudo é hidratado estritamente do perfil autenticado na nuvem (/api/iahub) e /api/financas.
const DEFAULT_PROFILE: MedusaLiveProfile = {
  saldoAtual: 0,
  salarioMensal: 0,
  diasPagamento: 'Dia 15 e Dia 30',
  dividaPai: 0,
  dividaPaiPaid: false,
  oculosMin: 600,
  oculosMax: 800,
  oculosBought: false,
  pesoKg: 57,
  alturaM: 1.67,
  dormirMeta: '22:30',
  aacHoras: 0,
  gastosVariaveis: [],
  pluggyItemIds: [],
  faturas: [],
  fixos: [],
  exames: [],
};

const STORAGE_KEY = 'medusa_live_profile_v1';

interface MedusaLiveProfileContextValue {
  profile: MedusaLiveProfile;
  metaAguaMl: number;
  janCardsOpen: number;
  activeFixedTotal: number;
  smartFitActive: boolean;
  councilTop3: string[];
  cloudSynced: boolean;
  profileLoaded: boolean;
  updateProfile: (updater: (prev: MedusaLiveProfile) => MedusaLiveProfile) => void;
  toggleInvoicePaid: (cardId: string, month: string) => void;
  toggleFixedActive: (billId: string) => void;
}

const MedusaLiveProfileContext = createContext<MedusaLiveProfileContextValue | undefined>(undefined);

// R2 estrita: ZERO dado bancário, fatura OU exame médico em localStorage!
// Persistimos no localStorage apenas preferências leves de UI/estudo; exames ficam somente na nuvem autenticada.
function pickCloudProfile(p: MedusaLiveProfile) {
  return {
    pesoKg: p.pesoKg,
    alturaM: p.alturaM,
    dormirMeta: p.dormirMeta,
    aacHoras: p.aacHoras,
    studyTimeline: p.studyTimeline,
    exames: p.exames,
    updatedAt: p.updatedAt,
  };
}

export function MedusaLiveProfileProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<MedusaLiveProfile>(DEFAULT_PROFILE);
  const [councilTop3, setCouncilTop3] = useState<string[]>([]);
  const [cloudSynced, setCloudSynced] = useState(false);
  const hydratedRef = useRef(false);
  const cloudLoadedRef = useRef(false);
  const edited = useRef(false);
  const [profileLoaded,setProfileLoaded] = useState(false);
  const loadedProfile = useRef(false);

  // 1. Limpa chaves financeiras legadas do localStorage e hidrata apenas dados não-financeiros + Supabase /api/financas em memória
  useEffect(() => {
    try {
      localStorage.removeItem('medusa_finance_real_decisions_v1');
      localStorage.removeItem('medusa_pluggy_last_item_id');
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          const clean = studyFields({ ...DEFAULT_PROFILE, ...parsed });
          setProfile((prev) => ({ ...prev, ...clean }));
          localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
        }
      }
    } catch {}
    hydratedRef.current = true;

    let alive = true;
    if (typeof window !== 'undefined' && window.location.pathname === '/login') {
      return () => {
        alive = false;
      };
    }
    (async () => {
      try {
        const res = await fetch('/api/iahub', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'medusa_cloud_load' }),
        });
        const data = await res.json();
        if (!alive || !res.ok || !data?.ok || edited.current) return;
        cloudLoadedRef.current = true;
        if (data.liveProfile && typeof data.liveProfile === 'object') {
          loadedProfile.current = true;
          setProfileLoaded(Number.isFinite(data.liveProfile.pesoKg) && Number.isFinite(data.liveProfile.alturaM));
          setProfile((prev) => {
            const localTs = Date.parse(prev.updatedAt || '1970-01-01T00:00:00Z') || 0;
            const remoteTs = Date.parse(data.liveProfile.updatedAt || '1970-01-01T00:00:00Z') || 0;
            const cleanRemote = pickCloudProfile({ ...prev, ...data.liveProfile });
            // The persisted timestamp refers only to study fields, never to cloud health data.
            return { ...prev, ...cleanRemote, ...(localTs > remoteTs ? studyFields(prev) : {}) };
          });
        }
        if (Array.isArray(data.councilState?.top3)) {
          setCouncilTop3(data.councilState.top3);
        }
        setCloudSynced(true);
      } catch {}
    })();

    return () => {
      alive = false;
    };
  }, []);

  // 2. Auto-save no localStorage APENAS dos campos não-financeiros (R2 estrita)
  useEffect(() => {
    if (!hydratedRef.current || !edited.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(studyFields(profile)));
    } catch {}
    if (!cloudLoadedRef.current) return;
    if (typeof window !== 'undefined' && window.location.pathname === '/login') return;

    let active = true;
    const timer = setTimeout(() => {
      fetch('/api/iahub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'medusa_profile_save', profile: loadedProfile.current ? pickCloudProfile(profile) : studyFields(profile) }),
      })
        .then((r) => r.json())
        .then((d) => {
          if (active && d?.ok) setCloudSynced(true);
        })
        .catch(() => {});
    }, 600);

    return () => { active = false; clearTimeout(timer); };
  }, [profile]);

  const updateProfile = (updater: (prev: MedusaLiveProfile) => MedusaLiveProfile) => {
    edited.current = true;
    setCloudSynced(false);
    setProfile((prev) => ({ ...updater(prev), updatedAt: new Date().toISOString() }));
  };

  const toggleInvoicePaid = (cardId: string, month: string) => {
    updateProfile((prev) => ({
      ...prev,
      faturas: prev.faturas.map((c) =>
        c.id !== cardId
          ? c
          : {
              ...c,
              months: c.months.map((m) => (m.m === month ? { ...m, paid: !m.paid } : m)),
            }
      ),
    }));
  };

  const toggleFixedActive = (billId: string) => {
    updateProfile((prev) => ({
      ...prev,
      fixos: prev.fixos.map((b) => (b.id === billId ? { ...b, active: !b.active } : b)),
    }));
  };

  const metaAguaMl = Math.max(1500, Math.round((profile.pesoKg * 35) / 50) * 50);
  const janCardsOpen = profile.faturas.reduce((acc, c) => {
    const jan = c.months.find((m) => m.m === 'Jan');
    return acc + (jan && !jan.paid ? jan.v : 0);
  }, 0);
  const activeFixedTotal = profile.fixos.reduce(
    (acc, b) => acc + (b.active && b.amount ? b.amount : 0),
    0
  );
  const smartFitActive = Boolean(profile.fixos.find((b) => b.id === 'fix-acad')?.active);

  return (
    <MedusaLiveProfileContext.Provider
      value={{
        profile,
        metaAguaMl,
        janCardsOpen,
        activeFixedTotal,
        smartFitActive,
        councilTop3,
        cloudSynced,
        profileLoaded,
        updateProfile,
        toggleInvoicePaid,
        toggleFixedActive,
      }}
    >
      {children}
    </MedusaLiveProfileContext.Provider>
  );
}

export function useMedusaLiveProfile() {
  const ctx = useContext(MedusaLiveProfileContext);
  if (!ctx) throw new Error('useMedusaLiveProfile deve ser usado dentro de MedusaLiveProfileProvider');
  return ctx;
}
