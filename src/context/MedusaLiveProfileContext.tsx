'use client';

import {mergeStudyProfile, studyFields} from '@/lib/progress';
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
  const [draft, setDraft] = useState({ profile: DEFAULT_PROFILE, pending: false });
  const { profile, pending } = draft;
  const [cloudReady, setCloudReady] = useState(false);
  const [retry, setRetry] = useState(0);
  const saveInFlight = useRef(false);
  const [councilTop3, setCouncilTop3] = useState<string[]>([]);

  const [localReady, setLocalReady] = useState(false);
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
          setDraft(prev => prev.pending ? prev : {profile:{...prev.profile, ...clean}, pending:false});
          localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
        }
      }
    } catch {}
    setLocalReady(true);

    let alive = true;
    if (typeof window !== 'undefined' && window.location.pathname === '/login') {
      return () => {
        alive = false;
      };
    }
    const controller = new AbortController();
    let reading = false;
    async function loadCloud() {
      if (reading) return;
      reading = true;
      try {
        const response = await fetch('/api/iahub', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'medusa_cloud_load' }),
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]),
        });
        const data = await response.json();
        if (!alive || !response.ok || !data?.ok) return;
        const remote = data.liveProfile && typeof data.liveProfile === 'object'
          ? pickCloudProfile({ ...DEFAULT_PROFILE, ...data.liveProfile }) : null;
        loadedProfile.current = remote !== null;
        setProfileLoaded(Number.isFinite(data.liveProfile?.pesoKg) && Number.isFinite(data.liveProfile?.alturaM));
        setDraft(prev => mergeStudyProfile(prev.profile, remote, prev.pending));
        if (Array.isArray(data.councilState?.top3)) {
          setCouncilTop3(data.councilState.top3);
        }
        setCloudReady(true);
        window.removeEventListener('online', loadCloud);
      } catch { /* Retry on the next reconnect. */ }
      finally { reading = false; }
    }
    void loadCloud();
    window.addEventListener('online', loadCloud);
    return () => {
      alive = false;
      controller.abort();
      window.removeEventListener('online', loadCloud);
    };
  }, []);

  useEffect(() => {
    if (!localReady) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(studyFields(profile)));
    } catch { /* The in-memory profile remains usable. */ }
  }, [profile, localReady]);

  useEffect(() => {
    const reconnect = () => setRetry(value => value + 1);
    window.addEventListener('online', reconnect);
    return () => window.removeEventListener('online', reconnect);
  }, []);

  useEffect(() => {
    if (!pending || !cloudReady || saveInFlight.current) return;
    let current = true;
    const timer = setTimeout(async () => {
      saveInFlight.current = true;
      try {
        const response = await fetch('/api/iahub', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'medusa_profile_save',
            profile: loadedProfile.current ? pickCloudProfile(profile) : studyFields(profile),
          }),
          signal: AbortSignal.timeout(12000),
        });
        const result = await response.json();
        if (response.ok && result?.ok) {
          const updatedAt = typeof result.updatedAt === 'string' ? result.updatedAt : profile.updatedAt;
          setDraft(prev => prev.profile === profile
            ? { profile: {...profile, updatedAt}, pending: false } : prev);
        }
      } catch { /* Pending changes can be retried on reconnect. */ }
      finally {
        saveInFlight.current = false;
        if (!current) setRetry(value => value + 1);
      }
    }, 600);
    return () => { current = false; clearTimeout(timer); };
  }, [profile, pending, cloudReady, retry]);

  const updateProfile = (updater: (prev: MedusaLiveProfile) => MedusaLiveProfile) => {
    const updatedAt = new Date().toISOString();
    setDraft(prev => ({ profile: { ...updater(prev.profile), updatedAt }, pending: true }));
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
        cloudSynced: cloudReady && !pending,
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
