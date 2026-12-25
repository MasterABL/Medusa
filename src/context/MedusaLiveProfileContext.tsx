'use client';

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

const DEFAULT_PROFILE: MedusaLiveProfile = {
  saldoAtual: 282.76,
  salarioMensal: 1518,
  diasPagamento: 'Dias 15 e 30',
  dividaPai: 292,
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
  faturas: [
    {
      id: 'picpay',
      card: 'PicPay',
      dueDay: 'Dia 25 (paga dia 30)',
      months: [
        { m: 'Jan', v: 309.0, paid: false },
        { m: 'Fev', v: 309.0, paid: false },
        { m: 'Mar', v: 309.0, paid: false },
        { m: 'Abr', v: 309.0, paid: false },
        { m: 'Mai', v: 0, paid: true },
      ],
    },
    {
      id: 'nubank',
      card: 'Nubank',
      dueDay: 'Fatura mensal',
      months: [
        { m: 'Jan', v: 547.86, paid: false },
        { m: 'Fev', v: 332.67, paid: false },
        { m: 'Mar', v: 133.65, paid: false },
        { m: 'Abr', v: 36.8, paid: false },
        { m: 'Mai', v: 36.8, paid: false },
      ],
    },
    {
      id: 'inter',
      card: 'Banco Inter',
      dueDay: 'Fatura mensal',
      months: [
        { m: 'Jan', v: 750.8, paid: false },
        { m: 'Fev', v: 401.05, paid: false },
        { m: 'Mar', v: 306.34, paid: false },
        { m: 'Abr', v: 0, paid: true },
        { m: 'Mai', v: 0, paid: true },
      ],
    },
  ],
  fixos: [
    { id: 'fix-facul', title: 'Faculdade (ADM)', amount: 270, due: 'Todo dia 10', active: true, tag: 'essencial' },
    { id: 'fix-aluguel', title: 'Aluguel', amount: 150, due: 'Final do mês', active: true, tag: 'essencial' },
    { id: 'fix-net', title: 'Internet', amount: 70, due: 'Todo dia 15', active: true, tag: 'essencial' },
    { id: 'fix-assin', title: 'Assinaturas', amount: 100, due: 'Mensal', active: true, tag: 'revisar' },
    { id: 'fix-acad', title: 'Smart Fit (Academia)', amount: 150, due: 'Cancelada em 21/12 (taxa/última R$ 87,35)', active: false, tag: 'cortar' },
    { id: 'fix-cab', title: 'Cabeleireiro', amount: null, due: 'Variável', active: true, tag: 'variavel' },
  ],
  exames: [
    {
      id: 'ex-espiro',
      name: 'Prova de função pulmonar completa (Espirometria)',
      status: 'a_agendar',
      dateLabel: 'A agendar',
      notes: 'Tentando agendar hoje (21/12).',
    },
    {
      id: 'ex-seios',
      name: 'Raio-X Seios da Face',
      status: 'retirar_resultado',
      dateLabel: 'Retirar em 23/12/2026',
      notes: 'Exame já realizado; resultado sai dia 23/12.',
    },
    {
      id: 'ex-torax',
      name: 'Exame de Tórax',
      status: 'agendado',
      dateLabel: '06/01/2027 às 16:00',
      notes: 'Chegar às 15:50 (10 min antes).',
    },
  ],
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
  updateProfile: (updater: (prev: MedusaLiveProfile) => MedusaLiveProfile) => void;
  toggleInvoicePaid: (cardId: string, month: string) => void;
  toggleFixedActive: (billId: string) => void;
}

const MedusaLiveProfileContext = createContext<MedusaLiveProfileContextValue | undefined>(undefined);

// R2: ZERO dado bancário, saldo, fatura ou transação em localStorage!
// Persistimos em localStorage apenas preferências/perfil não-financeiro (peso, altura, sono, exames, timeline de estudo).
function pickNonFinancialProfile(p: MedusaLiveProfile) {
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

  // 1. Limpa chaves financeiras legadas do localStorage e hidrata apenas dados não-financeiros + Supabase /api/financas em memória
  useEffect(() => {
    try {
      localStorage.removeItem('medusa_finance_real_decisions_v1');
      localStorage.removeItem('medusa_pluggy_last_item_id');
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          const clean = pickNonFinancialProfile({ ...DEFAULT_PROFILE, ...parsed });
          setProfile((prev) => ({ ...prev, ...clean }));
          localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
        }
      }
    } catch {}
    hydratedRef.current = true;

    let alive = true;
    if (typeof window !== 'undefined' && window.location.pathname === '/login') {
      cloudLoadedRef.current = true;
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
        if (!alive || !data?.ok) return;
        if (data.liveProfile && typeof data.liveProfile === 'object') {
          setProfile((prev) => {
            const localTs = Date.parse(prev.updatedAt || '1970-01-01T00:00:00Z') || 0;
            const remoteTs = Date.parse(data.liveProfile.updatedAt || '1970-01-01T00:00:00Z') || 0;
            const cleanRemote = pickNonFinancialProfile({ ...prev, ...data.liveProfile });
            const merged = remoteTs >= localTs ? { ...prev, ...cleanRemote } : prev;
            if (!Array.isArray(merged.exames) || merged.exames.length === 0) {
              merged.exames = DEFAULT_PROFILE.exames;
            }
            return merged;
          });
        }
        if (Array.isArray(data.councilState?.top3)) {
          setCouncilTop3(data.councilState.top3);
        }
        setCloudSynced(true);
      } catch {}
      finally {
        cloudLoadedRef.current = true;
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  // 2. Auto-save no localStorage APENAS dos campos não-financeiros (R2 estrita)
  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pickNonFinancialProfile(profile)));
    } catch {}
    if (!cloudLoadedRef.current) return;
    if (typeof window !== 'undefined' && window.location.pathname === '/login') return;

    const timer = setTimeout(() => {
      fetch('/api/iahub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'medusa_profile_save', profile: pickNonFinancialProfile(profile) }),
      })
        .then((r) => r.json())
        .then((d) => {
          if (d?.ok) setCloudSynced(true);
        })
        .catch(() => {});
    }, 600);

    return () => clearTimeout(timer);
  }, [profile]);

  const updateProfile = (updater: (prev: MedusaLiveProfile) => MedusaLiveProfile) => {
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
