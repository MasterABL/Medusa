'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSystemReducedMotion } from '@/lib/useSystemReducedMotion';
import { AnimatePresence, motion } from 'framer-motion';
import { motionEase, motionSpring, motionTime } from '@/lib/medusaMotion';
import { useFinance, type FinanceTabId } from '@/context/FinanceContext';
import { playFeedback } from '@/lib/audioFeedback';
import { useReactiveHighlight } from '@/lib/aiPanelBus';
import { getDefaultFinanceReferenceMonth, getTodayBrtIso } from '@/lib/dateBrt';
import {
  addMonthsYm,
  computeInvoiceCycleProgress,
  formatYmLabel,
  parseBrazilianMoney,
} from '@/lib/finance/engine';
import type {
  FinanceCreditCard,
  FinanceDebt,
  FinanceExtraIncome,
  FinanceFixedBill,
  FinanceGoal,
  FinanceInvoice,
  FinanceVariableExpense,
  InvoiceStatus,
} from '@/lib/finance/types';
import { CashRiver } from './CashRiver';
import { AnimatedMoney, formatBrl } from './AnimatedMoney';
import { FinanceUploadPanel } from './FinanceUploadPanel';
import { AndroidPurchaseReviewStrip } from './AndroidPurchaseReviewStrip';
import { FinanceRealDecisionsPanel } from './FinanceRealDecisionsPanel';
import { DecisionSimulatorCard } from './DecisionSimulatorCard';
import { MonthlyReportAndGoalsCard } from './MonthlyReportAndGoalsCard';
import { FinanceCategoryInsights } from './FinanceCategoryInsights';
import './orbita-financas.css';

const FINANCE_TABS: Array<{ id: FinanceTabId; label: string; icon: string }> = [
  { id: 'visao', label: 'Visão Geral', icon: 'space_dashboard' },
  { id: 'cartoes', label: 'Cartões & Faturas', icon: 'credit_card' },
  { id: 'fluxo', label: 'Entradas, Fixos & Variáveis', icon: 'receipt_long' },
  { id: 'insights', label: 'Raio-X de Gastos', icon: 'donut_large' },
  { id: 'openfinance', label: 'Open Finance', icon: 'account_balance' },
];

function parseInputNum(raw: string): number {
  const parsed = parseBrazilianMoney(raw);
  return parsed !== null ? parsed : 0;
}

function defaultDateForMonth(ym: string): string {
  const today = getTodayBrtIso();
  if (today.startsWith(ym)) return today;
  return `${ym}-15`;
}

function cardInitials(slug: string, name: string): string {
  if (slug === 'inter') return 'INTER';
  if (slug === 'nubank') return 'NU';
  if (slug === 'picpay') return 'PIC';
  return name.slice(0, 4).toUpperCase();
}

export function FinanceContainer() {
  const {
    bundle,
    loading,
    saving,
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
    refresh,
    updateSettings,
    createEntity,
    updateEntity,
    deleteEntity,
  } = useFinance();

  const reduced = useSystemReducedMotion();
  const cardsHighlight = useReactiveHighlight('finance-cards');
  const fixedHighlight = useReactiveHighlight('finance-fixed');
  const varsHighlight = useReactiveHighlight('finance-variables');

  // Inline editors state
  const [editingIncome, setEditingIncome] = useState(false);
  const [balanceDraft, setBalanceDraft] = useState('');
  const [balanceAnchorDraft, setBalanceAnchorDraft] = useState('2027-01');
  const [sal15Draft, setSal15Draft] = useState('');
  const [sal30Draft, setSal30Draft] = useState('');
  const [premiumDraft, setPremiumDraft] = useState('150,00');
  const [vaDraft, setVaDraft] = useState('230,00');
  const [vaMotherDraft, setVaMotherDraft] = useState(true);
  const [payday1Draft, setPayday1Draft] = useState('15');
  const [payday2Draft, setPayday2Draft] = useState('30');

  // Quick-add bar on Visão Geral (variável / entrada extra sem trocar de aba)
  const [quickMode, setQuickMode] = useState<'variable' | 'extra_income'>('variable');
  const [quickName, setQuickName] = useState('');
  const [quickAmount, setQuickAmount] = useState('');
  const [quickDate, setQuickDate] = useState(() => defaultDateForMonth('2027-01'));
  const [showFullTimeline, setShowFullTimeline] = useState(false);

  // Extra incomes CRUD state
  const [extraName, setExtraName] = useState('');
  const [extraAmount, setExtraAmount] = useState('');
  const [extraDate, setExtraDate] = useState(() => defaultDateForMonth('2027-01'));
  const [editingExtraId, setEditingExtraId] = useState<string | null>(null);
  const [editExtraDraft, setEditExtraDraft] = useState<{ name: string; amount: string; received_date: string }>({
    name: '',
    amount: '',
    received_date: '',
  });

  // Fixed bills CRUD state
  const [addingFixed, setAddingFixed] = useState(false);
  const [newFixedName, setNewFixedName] = useState('');
  const [newFixedAmount, setNewFixedAmount] = useState('');
  const [newFixedDay, setNewFixedDay] = useState('10');
  const [newFixedCat, setNewFixedCat] = useState('essencial');
  const [editingFixedId, setEditingFixedId] = useState<string | null>(null);
  const [editFixedDraft, setEditFixedDraft] = useState<{ name: string; amount: string; due_day: string; category: string }>({
    name: '',
    amount: '',
    due_day: '10',
    category: 'essencial',
  });

  // Variable expenses CRUD state
  const [varName, setVarName] = useState('');
  const [varAmount, setVarAmount] = useState('');
  const [varDate, setVarDate] = useState(() => defaultDateForMonth('2027-01'));
  const [editingVarId, setEditingVarId] = useState<string | null>(null);
  const [editVarDraft, setEditVarDraft] = useState<{ name: string; amount: string; committed_date: string }>({
    name: '',
    amount: '',
    committed_date: '',
  });

  useEffect(() => {
    const nextDefault = defaultDateForMonth(selectedMonth);
    setVarDate(nextDefault);
    setExtraDate(nextDefault);
    setQuickDate(nextDefault);
  }, [selectedMonth]);

  // Cards & Invoices CRUD state
  const [addingCard, setAddingCard] = useState(false);
  const [newCardName, setNewCardName] = useState('');
  const [newCardColor, setNewCardColor] = useState('#94DFC8');
  const [newCardClose, setNewCardClose] = useState('18');
  const [newCardDue, setNewCardDue] = useState('25');
  const [newCardLimit, setNewCardLimit] = useState('1000');

  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [editCardDraft, setEditCardDraft] = useState<{
    name: string;
    closing_day: string;
    due_day: string;
    planned_pay_day: string;
    credit_limit: string;
  }>({ name: '', closing_day: '18', due_day: '25', planned_pay_day: '', credit_limit: '1000' });

  const [editingInvoiceKey, setEditingInvoiceKey] = useState<string | null>(null);
  const [editInvoiceDraft, setEditInvoiceDraft] = useState<{
    amount: string;
    status: InvoiceStatus;
    due_date: string;
  }>({ amount: '', status: 'aberta', due_date: '' });

  // Debts, Goals & Plan 2027 inline editors
  const [editingDebtId, setEditingDebtId] = useState<string | null>(null);
  const [editDebtDraft, setEditDebtDraft] = useState<{
    name: string;
    total_amount: string;
    monthly_installment: string;
    total_installments: string;
    paid_installments: string;
    due_day: string;
  }>({ name: '', total_amount: '', monthly_installment: '', total_installments: '1', paid_installments: '0', due_day: '15' });

  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [editGoalDraft, setEditGoalDraft] = useState<{
    name: string;
    target_amount: string;
    current_amount: string;
    target_date: string;
  }>({ name: '', target_amount: '', current_amount: '', target_date: '' });

  const [editingPlan2027, setEditingPlan2027] = useState(false);
  const [planMonthlyDraft, setPlanMonthlyDraft] = useState('450');
  const [planStartDraft, setPlanStartDraft] = useState('2027-01');

  const todayIso = useMemo(() => getTodayBrtIso(), []);
  const monthOptions = useMemo(() => {
    const anchor = getDefaultFinanceReferenceMonth();
    return [-1, 0, 1, 2, 3, 4].map((offset) => addMonthsYm(anchor, offset));
  }, []);

  const transition = reduced ? { duration: motionTime.reduced } : { duration: motionTime.contextual, ease: motionEase };
  const tapScale = reduced ? undefined : { scale: 0.97 };

  // Marcos completos da Linha do Caixa (todos os dias com evento, preservando Dia 15 e Dia 30, sem saída sobrescrever saldo positivo)
  const keyMilestones = useMemo(() => {
    if (!cashflow) return [];

    const shortenLabel = (raw: string): string => {
      const lower = raw.toLowerCase();
      if (lower.includes('salário') || lower.includes('salario')) return 'Salário';
      if (lower.includes('prêmio') || lower.includes('premio')) return 'Prêmio';
      if (lower.includes('virada') || lower.includes('saldo inicial')) return 'Virada';
      if (lower.startsWith('fatura ')) return raw.slice(7).trim();
      return raw;
    };

    const grouped = new Map<
      number,
      {
        day: number;
        inEvents: Array<{ label: string; amount: number }>;
        outEvents: Array<{ label: string; amount: number }>;
        totalIn: number;
        totalOut: number;
        count: number;
        details: string[];
        net: number;
        hasOut: boolean;
        hasIn: boolean;
      }
    >();

    for (const ev of cashflow.events) {
      if (ev.kind === 'info') continue;
      const existing = grouped.get(ev.day);
      const delta = ev.kind === 'in' ? ev.amount : -ev.amount;
      const detailLine = `${ev.label} (${formatBrl(delta, true)})`;
      if (!existing) {
        grouped.set(ev.day, {
          day: ev.day,
          inEvents: ev.kind === 'in' ? [{ label: ev.label, amount: ev.amount }] : [],
          outEvents: ev.kind === 'out' ? [{ label: ev.label, amount: ev.amount }] : [],
          totalIn: ev.kind === 'in' ? ev.amount : 0,
          totalOut: ev.kind === 'out' ? ev.amount : 0,
          count: 1,
          details: [detailLine],
          net: delta,
          hasIn: ev.kind === 'in',
          hasOut: ev.kind === 'out',
        });
      } else {
        existing.net = Math.round((existing.net + delta) * 100) / 100;
        existing.count += 1;
        existing.details.push(detailLine);
        if (ev.kind === 'in') {
          existing.hasIn = true;
          existing.totalIn = Math.round((existing.totalIn + ev.amount) * 100) / 100;
          existing.inEvents.push({ label: ev.label, amount: ev.amount });
        } else {
          existing.hasOut = true;
          existing.totalOut = Math.round((existing.totalOut + ev.amount) * 100) / 100;
          existing.outEvents.push({ label: ev.label, amount: ev.amount });
        }
      }
    }

    return Array.from(grouped.values())
      .sort((a, b) => a.day - b.day)
      .map((item) => {
        const topIn = [...item.inEvents].sort((a, b) => b.amount - a.amount)[0];
        const topOut = [...item.outEvents].sort((a, b) => b.amount - a.amount)[0];
        let label = '';
        let splitSummary: string | null = null;

        if (item.hasIn && item.hasOut && topIn && topOut) {
          const inShort = shortenLabel(topIn.label);
          const outShort = shortenLabel(topOut.label);
          label = item.net >= 0 ? `${inShort} − ${outShort}` : `${outShort} · ${inShort}`;
          splitSummary = `+${formatBrl(item.totalIn)} · −${formatBrl(item.totalOut)}`;
        } else if (item.hasIn && topIn) {
          label = topIn.label;
        } else if (topOut) {
          label = topOut.label;
        }

        const extraCount = item.hasIn && item.hasOut ? Math.max(0, item.count - 2) : Math.max(0, item.count - 1);

        return {
          day: item.day,
          label,
          extraCount,
          splitSummary,
          count: item.count,
          details: item.details,
          net: item.net,
          hasIn: item.hasIn,
          hasOut: item.hasOut,
        };
      });
  }, [cashflow]);

  const switchTab = (next: FinanceTabId) => {
    playFeedback('press');
    setActiveTab(next);
  };

  if (loading) {
    return (
      <main id="financas-main" className="w-full min-w-0 max-w-5xl mx-auto pb-20 px-4 sm:px-7 flex flex-col gap-5 pt-5 flex-1">
        <div className="h-10 w-56 rounded-2xl bg-surface animate-pulse" />
        <div className="h-44 rounded-3xl bg-surface border border-border/60 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-64 rounded-2xl bg-surface border border-border/60 animate-pulse" />
          <div className="h-64 rounded-2xl bg-surface border border-border/60 animate-pulse" />
        </div>
      </main>
    );
  }

  if (!bundle || !equation) {
    return (
      <main id="financas-main" className="w-full min-w-0 max-w-5xl mx-auto pb-20 px-4 sm:px-7 pt-6 flex-1">
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 space-y-2">
          <h1 className="text-lg font-semibold text-text-primary">Não foi possível carregar Finanças</h1>
          <p className="text-[13px] text-text-secondary">{error || 'Verifique sua sessão e tente recarregar.'}</p>
        </div>
      </main>
    );
  }

  // Isolamento estrito por mês
  const monthVariables = bundle.variableExpenses.filter(
    (v) => (v.reference_month || v.committed_date.slice(0, 7)) === selectedMonth,
  );
  const monthExtras = (bundle.extraIncomes || []).filter(
    (e) => (e.reference_month || e.received_date.slice(0, 7)) === selectedMonth,
  );
  const includeInitialBalance = bundle.settings.include_current_balance_in_equation !== false;

  // Faturas abertas sem cobertura de caixa (SOMENTE elas pulsam)
  const availableForInvoices = Math.max(
    0,
    Math.round((equation.entradas - equation.fixos - equation.variaveis - equation.parcelaDivida) * 100) / 100,
  );
  const openInvoicesThisMonth = bundle.invoices
    .filter((i) => i.reference_month === selectedMonth && i.status !== 'paga' && i.amount > 0)
    .sort((a, b) => (a.due_date || '').localeCompare(b.due_date || ''));
  const uncoveredInvoiceIds = new Set<string>();
  let runningInvSum = 0;
  for (const inv of openInvoicesThisMonth) {
    runningInvSum = Math.round((runningInvSum + inv.amount) * 100) / 100;
    if (runningInvSum > availableForInvoices) uncoveredInvoiceIds.add(inv.id);
  }
  const invoiceShortfall = Math.max(0, Math.round((equation.faturas - availableForInvoices) * 100) / 100);

  // Decomposição honesta Plano 2027
  const overdueInvoices = openInvoicesThisMonth.filter((invoice) => invoice.due_date && invoice.due_date < todayIso);
  const allOpenInvoices = bundle.invoices.filter((i) => i.status !== 'paga' && i.amount > 0);
  const futureInvoicesSum =
    Math.round(allOpenInvoices.filter((i) => i.reference_month > selectedMonth).reduce((a, i) => a + i.amount, 0) * 100) / 100;
  const pastOrCurrentInvoicesSum =
    Math.round(allOpenInvoices.filter((i) => i.reference_month <= selectedMonth).reduce((a, i) => a + i.amount, 0) * 100) / 100;
  const lastScheduledInvoiceMonth =
    allOpenInvoices.length > 0 ? allOpenInvoices.map((i) => i.reference_month).sort().slice(-1)[0] : null;

  // Mini Donut SVG geometry for Visão Geral Bento card (Modelo 1 Obsidian)
  const donutRadius = 46;
  const donutCirc = 2 * Math.PI * donutRadius;
  let donutCum = 0;
  const donutSlices = (intelligence?.categories || []).slice(0, 6).map((cat) => {
    const start = donutCum;
    donutCum += cat.pct;
    return {
      ...cat,
      strokeDasharray: `${(cat.pct / 100) * donutCirc} ${donutCirc}`,
      strokeDashoffset: -((start / 100) * donutCirc),
    };
  });

  const openEditIncome = () => {
    setBalanceDraft(String(bundle.settings.current_balance).replace('.', ','));
    setBalanceAnchorDraft(bundle.settings.balance_anchor_month || '2027-01');
    setSal15Draft(String(bundle.settings.salary_day_15).replace('.', ','));
    setSal30Draft(String(bundle.settings.salary_day_30).replace('.', ','));
    setPremiumDraft(String(bundle.settings.monthly_premium_amount ?? 150).replace('.', ','));
    setVaDraft(String(bundle.settings.va_amount ?? 230).replace('.', ','));
    setVaMotherDraft(bundle.settings.va_pass_through_mother !== false);
    setPayday1Draft(String(bundle.settings.payday_1));
    setPayday2Draft(String(bundle.settings.payday_2));
    setEditingIncome((v) => !v);
  };

  const openEditExtra = (item: FinanceExtraIncome) => {
    setEditingExtraId(item.id);
    setEditExtraDraft({
      name: item.name,
      amount: String(item.amount).replace('.', ','),
      received_date: item.received_date,
    });
  };

  const openEditFixed = (b: FinanceFixedBill) => {
    setEditingFixedId(b.id);
    setEditFixedDraft({
      name: b.name,
      amount: String(b.amount).replace('.', ','),
      due_day: String(b.due_day),
      category: b.category,
    });
  };

  const openEditVar = (v: FinanceVariableExpense) => {
    setEditingVarId(v.id);
    setEditVarDraft({
      name: v.name,
      amount: String(v.amount).replace('.', ','),
      committed_date: v.committed_date,
    });
  };

  const openEditCard = (c: FinanceCreditCard) => {
    setEditingCardId(c.id);
    setEditCardDraft({
      name: c.name,
      closing_day: String(c.closing_day),
      due_day: String(c.due_day),
      planned_pay_day: c.planned_pay_day ? String(c.planned_pay_day) : '',
      credit_limit: String(c.credit_limit).replace('.', ','),
    });
  };

  const openEditInvoice = (card: FinanceCreditCard, inv: FinanceInvoice | undefined) => {
    const key = `${card.id}:${selectedMonth}`;
    setEditingInvoiceKey(key);
    const cycle = computeInvoiceCycleProgress(card.closing_day, card.due_day, selectedMonth, todayIso);
    setEditInvoiceDraft({
      amount: String(inv?.amount ?? 0).replace('.', ','),
      status: inv?.status || 'aberta',
      due_date: inv?.due_date || cycle.dueDate,
    });
  };

  const openEditDebt = (d: FinanceDebt) => {
    setEditingDebtId(d.id);
    setEditDebtDraft({
      name: d.name,
      total_amount: String(d.total_amount).replace('.', ','),
      monthly_installment: String(d.monthly_installment).replace('.', ','),
      total_installments: String(d.total_installments),
      paid_installments: String(d.paid_installments),
      due_day: String(d.due_day),
    });
  };

  const openEditGoal = (g: FinanceGoal) => {
    setEditingGoalId(g.id);
    setEditGoalDraft({
      name: g.name,
      target_amount: String(g.target_amount).replace('.', ','),
      current_amount: String(g.current_amount).replace('.', ','),
      target_date: g.target_date || '',
    });
  };

  const bentoCardClass =
    'rounded-2xl bg-surface dark:bg-[#101419] border border-border/75 dark:border-white/[0.08] shadow-calm';

  return (
    <main
      id="financas-main"
      className="orbita-financas w-full min-w-0 max-w-5xl mx-auto pb-24 px-4 sm:px-7 flex flex-col gap-5 pt-5 flex-1"
      aria-label="Finanças reais"
    >
      {/* CABEÇALHO LIMPO + SELETOR DE MÊS PASTEL */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="w-8 h-8 rounded-xl bg-[#94DFC8]/15 border border-[#94DFC8]/30 flex items-center justify-center">
            <span className="material-symbols-outlined text-[18px] text-[var(--orbita-positive-ink)]">
              account_balance_wallet
            </span>
          </span>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-text-primary">Finanças</h1>
          {saving && (
            <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-surface dark:bg-[#101419] border border-border/70 dark:border-white/10 text-text-muted flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#94DFC8] animate-pulse" />
              Salvando...
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-surface dark:bg-[#101419] border border-border/70 dark:border-white/[0.08] flex-wrap max-w-full">
          {monthOptions.map((ym) => {
            const active = selectedMonth === ym;
            return (
              <motion.button
                key={ym}
                type="button"
                whileTap={tapScale}
                aria-pressed={active}
                onClick={() => {
                  playFeedback('press');
                  setSelectedMonth(ym);
                }}
                className={`relative px-2.5 py-1.5 rounded-lg text-[11.5px] font-mono transition-colors shrink-0 ${
                  active ? 'text-[var(--orbita-positive-ink)] font-semibold' : 'text-text-muted hover:text-text-primary'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={reduced ? undefined : 'finance-month-underline'}
                    transition={motionSpring.precise}
                    className="absolute inset-x-1.5 bottom-0.5 h-[2px] rounded-full bg-[#94DFC8]"
                  />
                )}
                <span className="relative z-10">{formatYmLabel(ym)}</span>
              </motion.button>
            );
          })}
        </div>
      </header>

      {error && (
        <div className="rounded-xl border border-[#F0A8B0]/40 bg-[#F0A8B0]/10 px-4 py-2.5 text-[12.5px] text-[var(--orbita-urgent-ink)]">
          {error}
        </div>
      )}

      {/* =================================================================== */}
      {/* HERO OBSIDIAN PASTEL — SALDO REAL DO MÊS                            */}
      {/* =================================================================== */}
      <section
        id="financas-equacao"
        aria-label="Equação do saldo real"
        data-orbita-tone={equation.isNegative ? 'urgent' : undefined}
        className={`relative overflow-hidden rounded-3xl p-4 sm:p-5 border shadow-calm space-y-3.5 transition-colors ${
          equation.isNegative
            ? 'bg-gradient-to-br from-[#F0A8B0]/[0.07] via-surface to-surface dark:from-[#1B1316] dark:via-[#111519] dark:to-[#0E1115] border-[#F0A8B0]/30'
            : 'bg-gradient-to-br from-[#94DFC8]/[0.08] via-surface to-surface dark:from-[#111B19] dark:via-[#111519] dark:to-[#0E1115] border-[#94DFC8]/30 dark:border-[#94DFC8]/25'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Esquerda: Saldo Real limpo */}
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-mono uppercase tracking-widest text-text-muted">
                {formatYmLabel(selectedMonth)}
              </span>
              <span
                data-finance-balance-status
                className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono font-semibold border ${
                  equation.isNegative
                    ? 'bg-[#F0A8B0]/15 border-[#F0A8B0]/30 text-[var(--orbita-urgent-ink)]'
                    : 'bg-[#94DFC8]/15 border-[#94DFC8]/30 text-[var(--orbita-positive-ink)]'
                }`}
              >
                {equation.isNegative ? 'Saldo insuficiente' : equation.saldoReal === 0 ? 'Saldo zerado' : 'Saldo positivo'}
              </span>
            </div>
            <div
              className={`orbita-finance-total text-4xl sm:text-[42px] font-bold font-mono tracking-tight tabular-nums leading-none pt-0.5 ${
                equation.isNegative ? 'text-[var(--orbita-urgent-ink)]' : 'text-text-primary dark:text-white'
              }`}
            >
              <AnimatedMoney value={equation.saldoReal} showSign />
            </div>
          </div>

          {/* Direita: Botões de controle limpos */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <motion.button
              type="button"
              whileTap={tapScale}
              onClick={() => switchTab('fluxo')}
              className="px-3.5 py-2 rounded-xl bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold flex items-center gap-1.5 shadow-subtle hover:bg-[#A6E6D2] transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]">add</span>
              Lançar gasto / extra
            </motion.button>
            <motion.button
              type="button"
              whileTap={tapScale}
              onClick={openEditIncome}
              className="px-3.5 py-2 rounded-xl bg-surface dark:bg-white/[0.05] border border-border/75 dark:border-white/10 hover:border-[#94DFC8]/50 text-[12px] font-semibold text-text-primary"
            >
              {editingIncome ? 'Fechar renda' : 'Editar renda & VA'}
            </motion.button>
          </div>
        </div>

        {/* MINI-LEDGER BENTO ESTRUTURADO (PASTEL SUAVE) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 2xl:grid-cols-6 gap-2.5">
          {/* 1. Virada */}
          {selectedMonth === equation.balanceAnchorMonth ? (
            <motion.button
              type="button"
              whileTap={tapScale}
              onClick={() =>
                void updateSettings({
                  include_current_balance_in_equation: !includeInitialBalance,
                })
              }
              className={`group p-3 rounded-xl border-l-2 border text-left transition-colors ${
                equation.balanceAppliedThisMonth
                  ? 'bg-surface/90 dark:bg-[#14191F] border-border/70 dark:border-white/[0.08] border-l-[#94DFC8]'
                  : 'bg-surface/50 dark:bg-[#101419] border-border/50 dark:border-white/[0.05] border-l-slate-500/40 opacity-80'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-text-muted">
                <span>Virada {formatYmLabel(equation.balanceAnchorMonth)}</span>
                <span className={equation.balanceAppliedThisMonth ? 'text-[var(--orbita-positive-ink)]' : 'text-text-muted'}>
                  {equation.balanceAppliedThisMonth ? 'Ativa' : 'Pausada'}
                </span>
              </div>
              <div className="text-[15px] font-bold font-mono tabular-nums text-[var(--orbita-positive-ink)] mt-1">
                <AnimatedMoney value={equation.saldoInicial} showSign />
              </div>
              <div className="text-[10px] text-text-muted truncate mt-0.5">
                {equation.balanceAppliedThisMonth
                  ? bundle.settings.balance_purpose || 'Sem finalidade cadastrada'
                  : 'Toque para incluir no mês'}
              </div>
            </motion.button>
          ) : (
            <div className="p-3 rounded-xl border-l-2 border bg-surface/55 dark:bg-[#101419] border-border/60 dark:border-white/[0.06] border-l-[#9ACBF5]/60 text-left flex flex-col justify-between">
              <div className="flex items-center justify-between gap-1 text-[10px] font-mono uppercase tracking-wider text-text-muted">
                <span className="truncate">Virada</span>
                <span className="text-[#3B74A6] dark:text-[#9ACBF5] shrink-0">
                  Só em {formatYmLabel(equation.balanceAnchorMonth)}
                </span>
              </div>
              <div className="text-[15px] font-bold font-mono tabular-nums text-text-muted mt-1">
                <AnimatedMoney value={0} />
              </div>
              <button
                type="button"
                onClick={() => {
                  playFeedback('press');
                  setSelectedMonth(equation.balanceAnchorMonth);
                }}
                className="text-[10.5px] font-medium text-[var(--orbita-positive-ink)] hover:underline text-left truncate mt-0.5"
              >
                Ver em {formatYmLabel(equation.balanceAnchorMonth)} →
              </button>
            </div>
          )}

          {/* 2. Salário + Prêmio + Extras */}
          <motion.button
            type="button"
            whileTap={tapScale}
            onClick={openEditIncome}
            className="p-3 rounded-xl bg-surface/90 dark:bg-[#14191F] border border-border/70 dark:border-white/[0.08] border-l-2 border-l-[#94DFC8] text-left hover:border-[#94DFC8]/60 transition-colors"
          >
            <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
              Salário + Prêmio
            </div>
            <div className="text-[15px] font-bold font-mono tabular-nums text-[var(--orbita-positive-ink)] mt-1">
              <AnimatedMoney value={equation.salaryDay15 + equation.salaryDay30 + equation.monthlyPremium + equation.entradasExtras} showSign />
            </div>
            <div className="text-[10px] text-text-muted truncate mt-0.5">
              Dia {bundle.settings.payday_1} e {bundle.settings.payday_2} · Prêmio {formatBrl(equation.monthlyPremium)}
            </div>
          </motion.button>

          {/* 3. VA */}
          <motion.button
            type="button"
            whileTap={tapScale}
            onClick={openEditIncome}
            className="p-3 rounded-xl bg-surface/90 dark:bg-[#14191F] border border-border/70 dark:border-white/[0.08] border-l-2 border-l-[#9ACBF5] text-left hover:border-[#9ACBF5]/60 transition-colors"
          >
            <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
              VA {equation.vaPassThroughMother ? '→ Mãe' : ''}
            </div>
            <div className="text-[15px] font-bold font-mono tabular-nums text-text-primary mt-1">
              {formatBrl(equation.vaAmount)}
            </div>
            <div className="text-[10px] text-text-muted truncate mt-0.5">
              {equation.vaPassThroughMother ? 'Repasse para mãe' : 'No caixa'}
            </div>
          </motion.button>

          {/* 4. Fixos ativos */}
          <motion.button
            type="button"
            whileTap={tapScale}
            onClick={() => switchTab('fluxo')}
            className={`p-3 rounded-xl bg-surface/90 dark:bg-[#14191F] border border-l-2 border-l-[#F2CFA0] text-left hover:border-[#F2CFA0]/60 transition-colors ${
              fixedHighlight ? 'border-[#F2CFA0]' : 'border-border/70 dark:border-white/[0.08]'
            }`}
          >
            <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">Fixos</div>
            <div className="text-[15px] font-bold font-mono tabular-nums text-text-primary mt-1">
              <AnimatedMoney value={-equation.fixos} showSign />
            </div>
            <div className="text-[10px] text-text-muted truncate mt-0.5">
              {bundle.fixedBills.filter((b) => b.is_active).length} contas
            </div>
          </motion.button>

          {/* 5. Variáveis */}
          <motion.button
            type="button"
            whileTap={tapScale}
            onClick={() => switchTab('fluxo')}
            className={`p-3 rounded-xl bg-surface/90 dark:bg-[#14191F] border border-l-2 border-l-[#C6B7F5] text-left hover:border-[#C6B7F5]/60 transition-colors ${
              varsHighlight ? 'border-[#C6B7F5]' : 'border-border/70 dark:border-white/[0.08]'
            }`}
          >
            <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">Variáveis</div>
            <div className="text-[15px] font-bold font-mono tabular-nums text-text-primary mt-1">
              <AnimatedMoney value={-equation.variaveis} showSign />
            </div>
            <div className="text-[10px] text-text-muted truncate mt-0.5">
              {cashflow && cashflow.variableSafeCeiling > 0
                ? `Livre ${formatBrl(cashflow.variableSafeCeiling)}`
                : `${monthVariables.length} no mês`}
            </div>
          </motion.button>

          {/* 6. Faturas e parcelas de dívidas */}
          <motion.button
            type="button"
            whileTap={tapScale}
            onClick={() => switchTab('cartoes')}
            className={`p-3 rounded-xl bg-surface/90 dark:bg-[#14191F] border border-l-2 border-l-[#F0A8B0] text-left hover:border-[#F0A8B0]/70 transition-colors ${
              uncoveredInvoiceIds.size > 0
                ? 'finance-due-soon'
                : cardsHighlight
                  ? 'border-[#F0A8B0]/50'
                  : 'border-border/70 dark:border-white/[0.08]'
            }`}
          >
            <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--orbita-urgent-ink)]">
              Faturas e dívidas
            </div>
            <div className="text-[15px] font-bold font-mono tabular-nums text-[var(--orbita-urgent-ink)] mt-1">
              <AnimatedMoney value={-(equation.faturas + equation.parcelaDivida)} showSign />
            </div>
            <div className="text-[10px] text-text-muted truncate mt-0.5">
              {invoiceShortfall > 0
                ? `Faltam ${formatBrl(invoiceShortfall)}`
                : `Cartões ${formatBrl(equation.faturas)} · Dívidas ${formatBrl(equation.parcelaDivida)}`}
            </div>
          </motion.button>
        </div>

        {/* Editor inline de Renda e Benefícios */}
        <AnimatePresence>
          {editingIncome && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={transition}
              onSubmit={async (e) => {
                e.preventDefault();
                const ok = await updateSettings({
                  current_balance: parseInputNum(balanceDraft),
                  balance_anchor_month: balanceAnchorDraft,
                  salary_day_15: parseInputNum(sal15Draft),
                  salary_day_30: parseInputNum(sal30Draft),
                  monthly_premium_amount: parseInputNum(premiumDraft),
                  va_amount: parseInputNum(vaDraft),
                  va_pass_through_mother: vaMotherDraft,
                  payday_1: Number(payday1Draft) || 15,
                  payday_2: Number(payday2Draft) || 30,
                });
                if (ok) setEditingIncome(false);
              }}
              className="overflow-hidden pt-3 border-t border-border/60 dark:border-white/10"
            >
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                  <span>Virada / Em conta (R$)</span>
                  <input
                    type="text"
                    value={balanceDraft}
                    onChange={(e) => setBalanceDraft(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl bg-surface dark:bg-[#0B0E11] border border-border/70 dark:border-white/10 font-mono text-[12px] text-text-primary"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                  <span>Mês da virada</span>
                  <input
                    type="month"
                    value={balanceAnchorDraft}
                    onChange={(e) => setBalanceAnchorDraft(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl bg-surface dark:bg-[#0B0E11] border border-border/70 dark:border-white/10 font-mono text-[12px] text-text-primary"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                  <span>1ª parcela salário · dia {payday1Draft} (R$)</span>
                  <input
                    type="text"
                    value={sal15Draft}
                    onChange={(e) => setSal15Draft(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl bg-surface dark:bg-[#0B0E11] border border-border/70 dark:border-white/10 font-mono text-[12px] text-text-primary"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                  <span>2ª parcela salário · dia {payday2Draft} (R$)</span>
                  <input
                    type="text"
                    value={sal30Draft}
                    onChange={(e) => setSal30Draft(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl bg-surface dark:bg-[#0B0E11] border border-border/70 dark:border-white/10 font-mono text-[12px] text-text-primary"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                  <span>Prêmio mensal (R$)</span>
                  <input
                    type="text"
                    value={premiumDraft}
                    onChange={(e) => setPremiumDraft(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl bg-surface dark:bg-[#0B0E11] border border-border/70 dark:border-white/10 font-mono text-[12px] text-text-primary"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                  <span>Vale Alimentação (R$)</span>
                  <input
                    type="text"
                    value={vaDraft}
                    onChange={(e) => setVaDraft(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl bg-surface dark:bg-[#0B0E11] border border-border/70 dark:border-white/10 font-mono text-[12px] text-text-primary"
                  />
                </label>
                <label className="col-span-2 flex items-center gap-2 pt-4 text-[11.5px] text-text-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vaMotherDraft}
                    onChange={(e) => setVaMotherDraft(e.target.checked)}
                    className="rounded border-border text-[#94DFC8]"
                  />
                  <span>VA vai para minha mãe</span>
                </label>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingIncome(false)}
                  className="px-3 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] text-text-secondary"
                >
                  Cancelar
                </button>
                <motion.button
                  type="submit"
                  whileTap={tapScale}
                  disabled={saving}
                  className="px-4 py-1.5 rounded-xl bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold"
                >
                  Salvar
                </motion.button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </section>

      {overdueInvoices.length > 0 && (
        <section className="orbita-finance-overdue rounded-xl border px-4 py-3" data-orbita-tone="urgent" aria-label="Faturas vencidas">
          <h2>Faturas vencidas</h2>
          <ul className="mt-1 space-y-1 text-xs">
            {overdueInvoices.map((invoice) => (
              <li key={invoice.id} className="flex flex-wrap justify-between gap-x-3">
                <span>{bundle.creditCards.find((card) => card.id === invoice.card_id)?.name || 'Fatura'}</span>
                <span><AnimatedMoney value={invoice.amount} /></span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* =================================================================== */}
      {/* NAVEGAÇÃO SLIDING PILL PASTEL                                       */}
      {/* =================================================================== */}
      <nav
        aria-label="Seções de Finanças"
        className="flex items-center gap-1 p-1.5 rounded-2xl bg-surface dark:bg-[#101419] border border-border/75 dark:border-white/[0.08] flex-wrap max-w-full"
      >
        {FINANCE_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const badge = tab.id === 'openfinance' ? String(bundle.pluggyConnections.length) : null;
          return (
            <motion.button
              key={tab.id}
              type="button"
              whileTap={tapScale}
              aria-pressed={isActive}
              onClick={() => switchTab(tab.id)}
              className={`relative flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-medium transition-colors shrink-0 ${
                isActive ? 'text-[#14221E] font-semibold' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId={reduced ? undefined : 'finance-v2-tab'}
                  transition={motionSpring.precise}
                  className="absolute inset-0 rounded-xl bg-[#94DFC8] -z-0"
                />
              )}
              <span className="material-symbols-outlined text-[16px] relative z-10">{tab.icon}</span>
              <span className="relative z-10">{tab.label}</span>
              {badge && (
                <span
                  className={`relative z-10 px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                    isActive ? 'bg-[#14221E]/15 text-[#14221E]' : 'bg-surface-secondary text-text-muted'
                  }`}
                >
                  {badge}
                </span>
              )}
            </motion.button>
          );
        })}
      </nav>

      {/* =================================================================== */}
      {/* CONTEÚDO DA ABA ATIVA (MODELO 1 OBSIDIAN BENTO)                     */}
      {/* =================================================================== */}
      <>
        {activeTab === 'visao' && (
          <motion.div
            key="tab-visao"
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
                        transition={transition}
            className="flex flex-col gap-5"
          >
            {/* T1 PRIORIDADE 2 (ACIMA DA DOBRA): RADAR DE VENCIMENTOS 15 DIAS */}
            <section
              id="financas-radar"
              aria-label="Radar de vencimentos dos próximos 15 dias"
              className={`${bentoCardClass} p-4 sm:p-5 space-y-3`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="text-[14.5px] font-semibold text-text-primary flex items-center gap-2">
                  <span className="material-symbols-outlined text-[17px] text-[var(--orbita-warning-ink)]">schedule</span>
                  Radar de vencimentos
                </h2>
                <span className="text-[11px] font-mono text-text-muted">
                  A partir de hoje · 15 dias · {radar.length}
                </span>
              </div>

              {radar.length === 0 ? (
                <p className="text-[12.5px] text-text-muted py-2">
                  Nenhum compromisso vencendo nos próximos 15 dias.
                </p>
              ) : (
                <div className="flex gap-2.5 overflow-x-auto pb-1">
                  {radar.map((item) => {
                    const isUncoveredInvoice =
                      item.kind === 'invoice' && uncoveredInvoiceIds.has(item.id.replace(/^inv-/, ''));
                    return (
                      <motion.button
                        key={item.id}
                        type="button"
                        whileTap={tapScale}
                        onClick={() =>
                          switchTab(
                            item.targetSection === 'cartoes'
                              ? 'cartoes'
                              : item.targetSection === 'fixos' || item.targetSection === 'variaveis'
                                ? 'fluxo'
                                : 'visao',
                          )
                        }
                        className={`min-w-[180px] p-3 rounded-xl bg-surface-secondary/50 dark:bg-[#141A21] border text-left flex flex-col justify-between gap-1.5 shrink-0 ${
                          isUncoveredInvoice
                            ? 'finance-due-soon'
                            : 'border-border/60 dark:border-white/[0.07] hover:border-[#94DFC8]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[9.5px] font-mono font-semibold ${
                              item.isUrgent
                                ? 'bg-[#F0A8B0]/15 text-[var(--orbita-urgent-ink)]'
                                : 'bg-surface dark:bg-[#0B0E11] text-text-muted'
                            }`}
                          >
                            {item.daysUntilDue < 0
                              ? `ATRASADA ${Math.abs(item.daysUntilDue)} ${Math.abs(item.daysUntilDue) === 1 ? 'DIA' : 'DIAS'}`
                              : item.daysUntilDue === 0
                                ? 'HOJE'
                                : item.daysUntilDue === 1
                                  ? 'AMANHÃ'
                                  : `EM ${item.daysUntilDue} DIAS`}
                          </span>
                          <span className="text-[10px] font-mono text-text-muted">
                            {item.dueDate.slice(8, 10)}/{item.dueDate.slice(5, 7)}
                          </span>
                        </div>
                        <div className="text-[12.5px] font-semibold text-text-primary truncate">{item.title}</div>
                        <div className="text-[13px] font-bold font-mono tabular-nums text-text-primary">
                          {formatBrl(item.amount)}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* T1 PRIORIDADE 3 (ACIMA DA DOBRA): LINHA DO CAIXA DO MÊS */}
            {cashflow && (
              <section
                id="financas-inteligencia-fluxo"
                aria-label="Linha do caixa dia 1 ao dia 30"
                className={`${bentoCardClass} p-4 sm:p-5 flex flex-col justify-between gap-4`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h2 className="text-[15px] font-semibold text-text-primary">
                    Linha do Caixa · {formatYmLabel(selectedMonth)}
                  </h2>
                  <div className="flex items-center gap-2 flex-wrap">
                    {cashflow.tightestDay !== null && (
                      <span
                        className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold border ${
                          cashflow.lowestBalance < 0
                            ? 'bg-[#F0A8B0]/15 border-[#F0A8B0]/35 text-[var(--orbita-urgent-ink)]'
                            : 'bg-[#94DFC8]/12 border-[#94DFC8]/30 text-[var(--orbita-positive-ink)]'
                        }`}
                      >
                        Menor saldo: Dia {String(cashflow.tightestDay).padStart(2, '0')} ({formatBrl(cashflow.lowestBalance, true)})
                      </span>
                    )}
                    <button
                      type="button"
                      aria-expanded={showFullTimeline}
                      onClick={() => setShowFullTimeline((v) => !v)}
                      className="px-2.5 py-1 rounded-lg bg-[#94DFC8]/12 border border-[#94DFC8]/30 text-[11px] font-mono text-[var(--orbita-positive-ink)]"
                    >
                      {showFullTimeline ? 'Resumo visual' : `Ver ${cashflow.events.length} eventos`}
                    </button>
                  </div>
                </div>

                {!showFullTimeline && <CashRiver events={cashflow.events} />}
                {!showFullTimeline ? (
                  <div className="motion-local-enter pt-3 pb-1 overflow-x-auto">
                    <div className="relative flex items-start gap-2.5 min-w-full w-max pb-1">
                      <div className="hidden sm:block absolute left-8 right-8 top-[16px] h-[1px] bg-border/80 dark:bg-white/10" />
                      {keyMilestones.map((m) => {
                        const isPositive = m.net >= 0;
                        const isCriticalDay = cashflow.tightestDay === m.day && cashflow.lowestBalance < 0;
                        return (
                          <div
                            key={m.day}
                            title={m.details.join(' · ')}
                            className={`relative z-10 min-w-[132px] max-w-[164px] shrink-0 flex flex-col items-center text-center gap-1 rounded-xl px-2 py-1.5 transition-colors ${
                              isCriticalDay ? 'bg-[#F0A8B0]/[0.09] border border-[#F0A8B0]/30' : ''
                            }`}
                          >
                            <span
                              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center bg-surface dark:bg-[#101419] ${
                                isCriticalDay
                                  ? 'border-[#F0A8B0] ring-4 ring-[#F0A8B0]/20'
                                  : isPositive
                                    ? 'border-[#94DFC8]'
                                    : 'border-[#F0A8B0]'
                              }`}
                            >
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  isCriticalDay ? 'bg-[#F0A8B0]' : isPositive ? 'bg-[#94DFC8]' : 'bg-[#F0A8B0]'
                                }`}
                              />
                            </span>
                            <div className={`text-[10.5px] font-mono ${isCriticalDay ? 'text-[var(--orbita-urgent-ink)] font-bold' : 'text-text-muted'}`}>
                              Dia {String(m.day).padStart(2, '0')}
                            </div>
                            <div className="text-[11px] font-semibold text-text-primary truncate max-w-full">
                              {m.extraCount > 0 ? `${m.label} (+${m.extraCount})` : m.label}
                            </div>
                            <div
                              className={`text-[11px] font-mono font-semibold tabular-nums ${
                                isPositive
                                  ? 'text-[var(--orbita-positive-ink)]'
                                  : 'text-[var(--orbita-urgent-ink)]'
                              }`}
                            >
                              {formatBrl(m.net, true)}
                            </div>
                            {m.splitSummary && (
                              <div className="text-[9.5px] font-mono text-text-muted leading-tight whitespace-nowrap">
                                {m.splitSummary}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {cashflow.events.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface-secondary/40 dark:bg-[#141A21] border border-border/50 dark:border-white/[0.06] text-[12px]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="px-2 py-0.5 rounded-lg bg-surface dark:bg-[#0B0E11] border border-border/60 font-mono text-[10.5px] text-text-muted shrink-0">
                            Dia {String(ev.day).padStart(2, '0')}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-medium text-text-primary">{ev.label}</div>
                            {ev.note && <div className="text-[10.5px] text-text-muted truncate">{ev.note}</div>}
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0 font-mono">
                          <span
                            className={`font-semibold ${
                              ev.kind === 'in'
                                ? 'text-[var(--orbita-positive-ink)]'
                                : ev.kind === 'info'
                                  ? 'text-text-muted'
                                  : 'text-[var(--orbita-urgent-ink)]'
                            }`}
                          >
                            {ev.kind === 'in' ? '+' : ev.kind === 'out' ? '−' : ''}
                            {formatBrl(ev.amount)}
                          </span>
                          <span
                            className={`text-[11px] min-w-[74px] text-right ${
                              ev.runningBalance < 0 ? 'text-[var(--orbita-urgent-ink)] font-semibold' : 'text-text-muted'
                            }`}
                          >
                            {formatBrl(ev.runningBalance, true)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {cashflow.insights.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2 border-t border-border/50 dark:border-white/[0.06]">
                    {cashflow.insights.slice(0, 2).map((ins) => (
                      <div
                        key={ins.id}
                        className={`p-3 rounded-xl border text-[11.5px] space-y-1 ${
                          ins.tone === 'warning'
                            ? 'bg-[#F2CFA0]/[0.07] border-[#F2CFA0]/30'
                            : ins.tone === 'good'
                              ? 'bg-[#94DFC8]/[0.07] border-[#94DFC8]/30'
                              : 'bg-surface-secondary/45 dark:bg-[#141A21] border-border/50 dark:border-white/[0.06]'
                        }`}
                      >
                        <div className="font-semibold text-text-primary leading-snug">{ins.title}</div>
                        <p className="text-[11px] text-text-secondary leading-snug">{ins.detail}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* T1 PRIORIDADE 4 — BENTO: CARTÕES & FATURAS (ESQ) + RAIO-X DE GASTOS DONUT (DIR) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Cartões & Faturas */}
              <section className={`${bentoCardClass} p-5 lg:col-span-5 flex flex-col justify-between gap-4`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[15px] font-semibold text-text-primary">Cartões &amp; Faturas</h2>
                  <span className="px-2.5 py-1 rounded-lg bg-[#F0A8B0]/12 border border-[#F0A8B0]/30 font-mono text-[11px] font-semibold text-[var(--orbita-urgent-ink)]">
                    Total {formatBrl(equation.faturas)}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {bundle.creditCards.map((card) => {
                    const inv = bundle.invoices.find(
                      (i) => i.card_id === card.id && i.reference_month === selectedMonth,
                    );
                    const isUncovered = Boolean(inv && uncoveredInvoiceIds.has(inv.id));
                    const isPaid = inv?.status === 'paga';
                    return (
                      <motion.button
                        key={card.id}
                        type="button"
                        whileTap={tapScale}
                        onClick={() => switchTab('cartoes')}
                        className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                          isUncovered
                            ? 'bg-[#F0A8B0]/[0.07] finance-due-soon'
                            : 'bg-surface-secondary/45 dark:bg-[#141A21] border-border/60 dark:border-white/[0.07] hover:border-[#94DFC8]/50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-10 h-7 rounded-lg border flex items-center justify-center font-mono text-[9.5px] font-bold shrink-0"
                            style={{
                              borderColor: `${card.brand_color}55`,
                              backgroundColor: `${card.brand_color}14`,
                              color: 'var(--color-text-primary)',
                            }}
                          >
                            {cardInitials(card.slug, card.name)}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[13px] font-semibold text-text-primary truncate">{card.name}</span>
                              {card.planned_pay_day && card.planned_pay_day !== card.due_day && (
                                <span className="px-1.5 py-0.5 rounded bg-[#94DFC8]/15 text-[9.5px] font-mono font-semibold text-[var(--orbita-positive-ink)]">
                                  Pagar dia {card.planned_pay_day}
                                </span>
                              )}
                            </div>
                            <div
                              className={`text-[11px] truncate ${
                                isUncovered ? 'text-[var(--orbita-urgent-ink)]' : 'text-text-muted'
                              }`}
                            >
                              {isUncovered
                                ? 'Sem cobertura no caixa'
                                : isPaid
                                  ? `Paga · fecha dia ${card.closing_day}`
                                  : `Fecha dia ${card.closing_day} · vence dia ${card.due_day}`}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div
                            className={`text-[13.5px] font-bold font-mono tabular-nums ${
                              isPaid
                                ? 'line-through text-text-muted'
                                : isUncovered
                                  ? 'text-[var(--orbita-urgent-ink)]'
                                  : 'text-text-primary'
                            }`}
                          >
                            {formatBrl(inv?.amount ?? 0)}
                          </div>
                          <div
                            className={`text-[10.5px] font-medium ${
                              isPaid
                                ? 'text-[var(--orbita-positive-ink)]'
                                : isUncovered
                                  ? 'text-[var(--orbita-urgent-ink)]'
                                  : 'text-[var(--orbita-positive-ink)]'
                            }`}
                          >
                            {isPaid ? 'Quitada ' : isUncovered ? 'Atenção' : 'Coberta'}
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => switchTab('cartoes')}
                  className="text-[11.5px] font-medium text-[var(--orbita-positive-ink)] hover:underline self-end"
                >
                  Gerenciar faturas →
                </button>
              </section>

              {/* Raio-X de Gastos (Donut Pastel direto na Visão Geral) */}
              <section className={`${bentoCardClass} p-5 lg:col-span-7 flex flex-col justify-between gap-4`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[15px] font-semibold text-text-primary">Raio-X de Gastos</h2>
                  <button
                    type="button"
                    onClick={() => switchTab('insights')}
                    className="text-[11.5px] font-mono text-[var(--orbita-positive-ink)] hover:underline shrink-0"
                  >
                    {intelligence?.categories.length || 0} categorias →
                  </button>
                </div>

                {intelligence && intelligence.categories.length > 0 ? (
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <div className="relative w-36 h-36 shrink-0">
                      <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                        <circle
                          cx="60"
                          cy="60"
                          r={donutRadius}
                          fill="none"
                          stroke="currentColor"
                          className="text-surface-secondary dark:text-white/[0.06]"
                          strokeWidth="12"
                        />
                        {donutSlices.map((s) => (
                          <motion.circle
                            key={s.id}
                            cx="60"
                            cy="60"
                            r={donutRadius}
                            fill="none"
                            stroke={s.color}
                            strokeWidth="12"
                            strokeDasharray={s.strokeDasharray}
                            strokeDashoffset={s.strokeDashoffset}
                            initial={reduced ? false : { opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.45 }}
                          />
                        ))}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                        <span className="text-[9.5px] font-mono uppercase text-text-muted">Total</span>
                        <span className="text-[13px] font-bold font-mono tabular-nums text-text-primary">
                          {formatBrl(intelligence.totalConsumed)}
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 w-full flex flex-col gap-2">
                      {intelligence.categories.slice(0, 6).map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => switchTab('insights')}
                          className="flex items-center justify-between gap-3 text-left hover:opacity-85 transition-opacity"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: cat.color }}
                            />
                            <span className="text-[12px] text-text-secondary leading-snug">{cat.label}</span>
                          </div>
                          <span className="text-[12px] font-mono font-semibold text-text-primary shrink-0">
                            {cat.pct}%
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-[12.5px] text-text-muted py-4">
                    Sincronize suas contas no Open Finance para ver a distribuição.
                  </p>
                )}

                {intelligence && intelligence.interestAndFeesTotal > 0 && (
                  <div className="pt-2 border-t border-border/50 dark:border-white/[0.06] flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="text-text-muted">
                      Juros e multas (60 dias):{' '}
                      <strong className="font-mono text-[var(--orbita-urgent-ink)]">
                        {formatBrl(intelligence.interestAndFeesTotal)}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => switchTab('insights')}
                      className="text-[var(--orbita-positive-ink)] font-medium hover:underline"
                    >
                      Plano de corte IA →
                    </button>
                  </div>
                )}
              </section>
            </div>

            {/* T1 PRIORIDADE 4B: LANÇAMENTO RÁPIDO (ESQ) + IMPORTAR CSV/PDF/FOTO (DIR) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <section className={`${bentoCardClass} p-5 lg:col-span-5 space-y-3`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[14.5px] font-semibold text-text-primary">Lançamento rápido</h2>
                  <div className="flex p-0.5 rounded-lg bg-surface-secondary dark:bg-[#0B0E11] border border-border/60 dark:border-white/10 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setQuickMode('variable')}
                      className={`px-2.5 py-1 rounded-md font-medium ${
                        quickMode === 'variable' ? 'bg-[#94DFC8] text-[#14221E] font-semibold' : 'text-text-muted'
                      }`}
                    >
                      − Variável
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickMode('extra_income')}
                      className={`px-2.5 py-1 rounded-md font-medium ${
                        quickMode === 'extra_income' ? 'bg-[#94DFC8] text-[#14221E] font-semibold' : 'text-text-muted'
                      }`}
                    >
                      + Extra
                    </button>
                  </div>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const val = parseInputNum(quickAmount);
                    if (!quickName.trim() || val <= 0) return;
                    const dt = quickDate || defaultDateForMonth(selectedMonth);
                    const ok =
                      quickMode === 'variable'
                        ? await createEntity('variable', {
                            name: quickName.trim(),
                            amount: val,
                            committed_date: dt,
                            reference_month: selectedMonth,
                          })
                        : await createEntity('extra_income', {
                            name: quickName.trim(),
                            amount: val,
                            received_date: dt,
                            reference_month: selectedMonth,
                          });
                    if (ok) {
                      setQuickName('');
                      setQuickAmount('');
                    }
                  }}
                  className="space-y-2.5"
                >
                  <input
                    type="text"
                    value={quickName}
                    onChange={(e) => setQuickName(e.target.value)}
                    placeholder={
                      quickMode === 'variable'
                        ? 'Ex.: Farmácia, Mercado, Cabeleireiro'
                        : 'Ex.: Freela, Reembolso, Venda'
                    }
                    className="w-full px-3 py-2 rounded-xl bg-surface-secondary dark:bg-[#0B0E11] border border-border/70 dark:border-white/10 text-[12px] text-text-primary"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={quickAmount}
                      onChange={(e) => setQuickAmount(e.target.value)}
                      placeholder="Valor R$"
                      className="w-28 px-3 py-2 rounded-xl bg-surface-secondary dark:bg-[#0B0E11] border border-border/70 dark:border-white/10 text-[12px] font-mono text-text-primary"
                    />
                    <input
                      type="date"
                      value={quickDate}
                      onChange={(e) => setQuickDate(e.target.value)}
                      className="flex-1 px-2.5 py-2 rounded-xl bg-surface-secondary dark:bg-[#0B0E11] border border-border/70 dark:border-white/10 text-[11.5px] font-mono text-text-primary"
                    />
                    <motion.button
                      type="submit"
                      whileTap={tapScale}
                      disabled={saving}
                      className="px-3.5 py-2 rounded-xl bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold shrink-0"
                    >
                      Salvar
                    </motion.button>
                  </div>
                </form>

                <div className="flex items-center justify-between pt-1 text-[11px] text-text-muted">
                  <span>Contas fixas: {formatBrl(equation.fixos)}</span>
                  <button
                    type="button"
                    onClick={() => switchTab('fluxo')}
                    className="text-[var(--orbita-positive-ink)] font-medium hover:underline"
                  >
                    Editar fixos &amp; lista →
                  </button>
                </div>
              </section>

              <div className="lg:col-span-7 space-y-4">
                <AndroidPurchaseReviewStrip onChanged={() => void refresh()} />
                <FinanceUploadPanel />
              </div>
            </div>

            {/* BENTO ROW 4: DÍVIDA COM O PAI + META ÓCULOS + PLANO ZERAR DÍVIDAS 2027 */}
            <section id="financas-longo-prazo" aria-label="Dívidas, metas e plano 2027" className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {bundle.debts.map((debt) => {
                const pct = Math.min(100, Math.round((debt.paid_installments / Math.max(1, debt.total_installments)) * 100));
                const remaining = Math.max(0, debt.total_amount - debt.paid_installments * debt.monthly_installment);
                const isEditing = editingDebtId === debt.id;
                return (
                  <div key={debt.id} className={`${bentoCardClass} p-5 flex flex-col justify-between gap-3`}>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-mono uppercase text-text-muted">Dívida programada</span>
                        <button
                          type="button"
                          onClick={() => (isEditing ? setEditingDebtId(null) : openEditDebt(debt))}
                          className="text-[11px] text-[var(--orbita-positive-ink)] hover:underline"
                        >
                          {isEditing ? 'Fechar' : 'Editar'}
                        </button>
                      </div>
                      <h3 className={`text-[15px] font-bold ${debt.is_paid_off ? 'line-through text-text-muted' : 'text-text-primary'}`}>
                        {debt.name}
                      </h3>
                      <div className="text-2xl font-bold font-mono tabular-nums text-text-primary">
                        <AnimatedMoney value={debt.is_paid_off ? 0 : remaining} />
                        <span className="text-[11px] font-normal text-text-muted ml-1.5">de {formatBrl(debt.total_amount)}</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-surface-secondary dark:bg-white/[0.06] overflow-hidden">
                        <div className="h-full bg-[#94DFC8] rounded-full transition-all" style={{ width: `${debt.is_paid_off ? 100 : pct}%` }} />
                      </div>
                      <p className="text-[11.5px] text-text-secondary">
                        {cashflow?.debtCountdownText ||
                          `Parcelas: ${debt.paid_installments}/${debt.total_installments} · ${formatBrl(debt.monthly_installment)}/mês`}
                      </p>
                    </div>

                    {isEditing ? (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const totalInst = Math.max(1, Number(editDebtDraft.total_installments) || 1);
                          const paidInst = Math.max(0, Math.min(totalInst, Number(editDebtDraft.paid_installments) || 0));
                          const ok = await updateEntity('debt', debt.id, {
                            name: editDebtDraft.name,
                            total_amount: parseInputNum(editDebtDraft.total_amount),
                            monthly_installment: parseInputNum(editDebtDraft.monthly_installment),
                            total_installments: totalInst,
                            paid_installments: paidInst,
                            due_day: Number(editDebtDraft.due_day) || 15,
                            is_paid_off: paidInst >= totalInst,
                          });
                          if (ok) setEditingDebtId(null);
                        }}
                        className="space-y-2 pt-2 border-t border-border/50"
                      >
                        <input
                          type="text"
                          value={editDebtDraft.name}
                          onChange={(e) => setEditDebtDraft((d) => ({ ...d, name: e.target.value }))}
                          className="w-full px-2.5 py-1 rounded-lg bg-surface-secondary border border-border/70 text-[12px] text-text-primary"
                        />
                        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                          <input
                            type="text"
                            value={editDebtDraft.total_amount}
                            onChange={(e) => setEditDebtDraft((d) => ({ ...d, total_amount: e.target.value }))}
                            placeholder="Total R$"
                            className="px-2 py-1 rounded-lg bg-surface-secondary border border-border/70 font-mono text-text-primary"
                          />
                          <input
                            type="text"
                            value={editDebtDraft.monthly_installment}
                            onChange={(e) => setEditDebtDraft((d) => ({ ...d, monthly_installment: e.target.value }))}
                            placeholder="Parcela R$"
                            className="px-2 py-1 rounded-lg bg-surface-secondary border border-border/70 font-mono text-text-primary"
                          />
                          <input
                            type="number"
                            min={0}
                            value={editDebtDraft.paid_installments}
                            onChange={(e) => setEditDebtDraft((d) => ({ ...d, paid_installments: e.target.value }))}
                            placeholder="Pagas"
                            className="px-2 py-1 rounded-lg bg-surface-secondary border border-border/70 font-mono text-text-primary"
                          />
                          <input
                            type="number"
                            min={1}
                            value={editDebtDraft.total_installments}
                            onChange={(e) => setEditDebtDraft((d) => ({ ...d, total_installments: e.target.value }))}
                            placeholder="Total parc."
                            className="px-2 py-1 rounded-lg bg-surface-secondary border border-border/70 font-mono text-text-primary"
                          />
                        </div>
                        <button
                          type="submit"
                          className="w-full py-1.5 rounded-lg bg-[#94DFC8] text-[#14221E] text-[11.5px] font-semibold"
                        >
                          Salvar dívida
                        </button>
                      </form>
                    ) : (
                      <motion.button
                        type="button"
                        whileTap={tapScale}
                        onClick={() => {
                          if (!debt.is_paid_off) {
                            const nextPaid = Math.min(debt.total_installments, debt.paid_installments + 1);
                            void updateEntity('debt', debt.id, {
                              paid_installments: nextPaid,
                              is_paid_off: nextPaid >= debt.total_installments,
                            });
                          } else {
                            void updateEntity('debt', debt.id, {
                              is_paid_off: false,
                              paid_installments: Math.max(0, debt.total_installments - 1),
                            });
                          }
                        }}
                        className="w-full py-1.5 rounded-xl bg-[#94DFC8]/12 border border-[#94DFC8]/35 text-[11.5px] font-semibold text-text-primary"
                      >
                        {debt.is_paid_off ? 'Reabrir dívida' : '+ Registrar 1 parcela paga'}
                      </motion.button>
                    )}
                  </div>
                );
              })}

              {bundle.goals.slice(0, 1).map((goal) => {
                const pct = goal.target_amount > 0 ? Math.min(100, Math.round((goal.current_amount / goal.target_amount) * 100)) : 0;
                const isEditing = editingGoalId === goal.id;
                return (
                  <div key={goal.id} className={`${bentoCardClass} p-5 flex flex-col justify-between gap-3`}>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-mono uppercase text-text-muted">Meta · direção</span>
                        <button
                          type="button"
                          onClick={() => (isEditing ? setEditingGoalId(null) : openEditGoal(goal))}
                          className="text-[11px] text-[var(--orbita-positive-ink)] hover:underline"
                        >
                          {isEditing ? 'Fechar' : 'Editar'}
                        </button>
                      </div>
                      <h3 className="text-[15px] font-bold text-text-primary">{goal.name}</h3>
                      <div className="text-2xl font-bold font-mono tabular-nums text-text-primary">
                        <AnimatedMoney value={goal.current_amount} />
                        <span className="text-[11px] font-normal text-text-muted ml-1.5">/ {formatBrl(goal.target_amount)}</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-surface-secondary dark:bg-white/[0.06] overflow-hidden">
                        <div className="h-full bg-[#94DFC8] rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-[11.5px] text-text-secondary">
                        {cashflow?.goalOculosProjectionText || `${pct}% concluído`}
                      </p>
                    </div>

                    {isEditing ? (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const cur = parseInputNum(editGoalDraft.current_amount);
                          const tgt = parseInputNum(editGoalDraft.target_amount);
                          const ok = await updateEntity('goal', goal.id, {
                            name: editGoalDraft.name,
                            target_amount: tgt,
                            current_amount: cur,
                            target_date: editGoalDraft.target_date || null,
                            is_completed: tgt > 0 && cur >= tgt,
                          });
                          if (ok) setEditingGoalId(null);
                        }}
                        className="space-y-2 pt-2 border-t border-border/50"
                      >
                        <input
                          type="text"
                          value={editGoalDraft.name}
                          onChange={(e) => setEditGoalDraft((d) => ({ ...d, name: e.target.value }))}
                          className="w-full px-2.5 py-1 rounded-lg bg-surface-secondary border border-border/70 text-[12px] text-text-primary"
                        />
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            type="text"
                            value={editGoalDraft.current_amount}
                            onChange={(e) => setEditGoalDraft((d) => ({ ...d, current_amount: e.target.value }))}
                            placeholder="Atual R$"
                            className="px-2 py-1 rounded-lg bg-surface-secondary border border-border/70 text-[12px] font-mono text-text-primary"
                          />
                          <input
                            type="text"
                            value={editGoalDraft.target_amount}
                            onChange={(e) => setEditGoalDraft((d) => ({ ...d, target_amount: e.target.value }))}
                            placeholder="Alvo R$"
                            className="px-2 py-1 rounded-lg bg-surface-secondary border border-border/70 text-[12px] font-mono text-text-primary"
                          />
                        </div>
                        <input
                          type="date"
                          value={editGoalDraft.target_date}
                          onChange={(e) => setEditGoalDraft((d) => ({ ...d, target_date: e.target.value }))}
                          className="w-full px-2 py-1 rounded-lg bg-surface-secondary border border-border/70 text-[11.5px] font-mono text-text-primary"
                        />
                        <button
                          type="submit"
                          className="w-full py-1.5 rounded-lg bg-[#94DFC8] text-[#14221E] text-[11.5px] font-semibold"
                        >
                          Salvar meta
                        </button>
                      </form>
                    ) : equation.isNegative ? (
                      <div className="w-full py-2 px-3 rounded-xl bg-[#F2CFA0]/18 border border-[#C9964F]/40 text-[11.5px] text-text-secondary text-center">
                        Mês no aperto — cubra as faturas antes de novos aportes.
                      </div>
                    ) : (
                      <motion.button
                        type="button"
                        whileTap={tapScale}
                        onClick={() =>
                          void updateEntity('goal', goal.id, {
                            current_amount: Math.min(goal.target_amount, goal.current_amount + 100),
                            is_completed: goal.current_amount + 100 >= goal.target_amount,
                          })
                        }
                        className="w-full py-1.5 rounded-xl bg-surface-secondary dark:bg-white/[0.05] border border-border/70 dark:border-white/10 hover:border-[#94DFC8] text-[11.5px] font-semibold text-text-primary"
                      >
                        + Aportar R$ 100
                      </motion.button>
                    )}
                  </div>
                );
              })}

              {projection2027 && (
                <div className={`${bentoCardClass} p-5 border-[#94DFC8]/35 flex flex-col justify-between gap-3`}>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-mono uppercase text-[var(--orbita-positive-ink)]">
                        Plano Zerar Dívidas 2027
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setPlanMonthlyDraft(String(bundle.settings.plan_2027_monthly_commitment).replace('.', ','));
                          setPlanStartDraft(bundle.settings.plan_2027_start_month);
                          setEditingPlan2027((v) => !v);
                        }}
                        className="text-[11px] text-[var(--orbita-positive-ink)] hover:underline"
                      >
                        {editingPlan2027 ? 'Fechar' : 'Ajustar'}
                      </button>
                    </div>
                    <h3 className="text-[14.5px] font-bold text-text-primary leading-snug">
                      {projection2027.totalDebtLoad <= 0
                        ? 'Todas as dívidas zeradas '
                        : projection2027.estimatedZeroMonth
                          ? `Previsão com seu aporte: zera em ${formatYmLabel(projection2027.estimatedZeroMonth)}`
                          : 'Defina um aporte mensal'}
                    </h3>
                    <div className="text-[11.5px] text-text-secondary space-y-0.5">
                      {lastScheduledInvoiceMonth && (
                        <div className="flex justify-between">
                          <span>Última parcela agendada:</span>
                          <strong className="font-mono text-text-primary">{formatYmLabel(lastScheduledInvoiceMonth)}</strong>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>Seu aporte mensal:</span>
                        <strong className="font-mono text-[var(--orbita-positive-ink)]">
                          {formatBrl(projection2027.monthlyCommitment)}/mês
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Faturas até {formatYmLabel(selectedMonth)}:</span>
                        <strong className="font-mono text-text-primary">{formatBrl(pastOrCurrentInvoicesSum)}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Parcelas futuras:</span>
                        <strong className="font-mono text-text-primary">{formatBrl(futureInvoicesSum)}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Dívidas (ex.: Pai):</span>
                        <strong className="font-mono text-text-primary">{formatBrl(projection2027.totalRemainingDebts)}</strong>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-border/50 dark:border-white/10">
                        <span>Total ({allOpenInvoices.length} fat.):</span>
                        <strong className="font-mono text-[var(--orbita-positive-ink)]">
                          {formatBrl(projection2027.totalDebtLoad)}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {editingPlan2027 ? (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const ok = await updateSettings({
                          plan_2027_monthly_commitment: parseInputNum(planMonthlyDraft),
                          plan_2027_start_month: planStartDraft,
                        });
                        if (ok) setEditingPlan2027(false);
                      }}
                      className="space-y-2 pt-2 border-t border-border/50"
                    >
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          value={planMonthlyDraft}
                          onChange={(e) => setPlanMonthlyDraft(e.target.value)}
                          placeholder="Aporte R$/mês"
                          className="px-2 py-1 rounded-lg bg-surface-secondary border border-border/70 text-[12px] font-mono text-text-primary"
                        />
                        <input
                          type="month"
                          value={planStartDraft}
                          onChange={(e) => setPlanStartDraft(e.target.value)}
                          className="px-2 py-1 rounded-lg bg-surface-secondary border border-border/70 text-[11.5px] font-mono text-text-primary"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-1.5 rounded-lg bg-[#94DFC8] text-[#14221E] text-[11.5px] font-semibold"
                      >
                        Recalcular plano 2027
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => switchTab('cartoes')}
                      className="w-full py-1.5 rounded-xl bg-surface-secondary dark:bg-white/[0.05] border border-border/70 dark:border-white/10 text-[11.5px] font-semibold text-[var(--orbita-positive-ink)]"
                    >
                      Revisar faturas em aberto →
                    </button>
                  )}
                </div>
              )}
            </section>
          </motion.div>
        )}

        {activeTab === 'insights' && (
          <motion.div
            key="tab-insights"
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
                        transition={transition}
          >
            <FinanceCategoryInsights />
          </motion.div>
        )}

        {activeTab === 'cartoes' && (
          <motion.section
            key="tab-cartoes"
            id="financas-cartoes"
            aria-label="Cartões e faturas"
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
                        transition={transition}
            className={`${bentoCardClass} p-5 space-y-4`}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-[15px] font-semibold text-text-primary">
                Cartões &amp; Faturas · {formatYmLabel(selectedMonth)}
              </h2>
              <motion.button
                type="button"
                whileTap={tapScale}
                onClick={() => setAddingCard((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/70 hover:border-[#94DFC8] text-[12px] font-semibold text-text-primary"
              >
                {addingCard ? 'Fechar' : '+ Novo cartão'}
              </motion.button>
            </div>

            <AnimatePresence>
              {addingCard && (
                <motion.form
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={transition}
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!newCardName.trim()) return;
                    const ok = await createEntity('card', {
                      name: newCardName.trim(),
                      brand_color: newCardColor,
                      closing_day: Number(newCardClose) || 18,
                      due_day: Number(newCardDue) || 25,
                      credit_limit: parseInputNum(newCardLimit),
                    });
                    if (ok) {
                      setNewCardName('');
                      setAddingCard(false);
                    }
                  }}
                  className="overflow-hidden rounded-2xl bg-surface-secondary/50 border border-border/60 p-4"
                >
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    <input
                      type="text"
                      value={newCardName}
                      onChange={(e) => setNewCardName(e.target.value)}
                      placeholder="Nome (ex.: C6 Bank)"
                      className="col-span-2 sm:col-span-1 px-3 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] text-text-primary"
                    />
                    <input
                      type="number"
                      min={1}
                      max={31}
                      value={newCardClose}
                      onChange={(e) => setNewCardClose(e.target.value)}
                      placeholder="Fecha dia"
                      className="px-3 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] font-mono text-text-primary"
                    />
                    <input
                      type="number"
                      min={1}
                      max={31}
                      value={newCardDue}
                      onChange={(e) => setNewCardDue(e.target.value)}
                      placeholder="Vence dia"
                      className="px-3 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] font-mono text-text-primary"
                    />
                    <input
                      type="text"
                      value={newCardLimit}
                      onChange={(e) => setNewCardLimit(e.target.value)}
                      placeholder="Limite R$"
                      className="px-3 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] font-mono text-text-primary"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={newCardColor}
                        onChange={(e) => setNewCardColor(e.target.value)}
                        aria-label="Cor do cartão"
                        className="w-9 h-8 rounded cursor-pointer bg-transparent"
                      />
                      <button
                        type="submit"
                        className="flex-1 px-3 py-1.5 rounded-xl bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold"
                      >
                        Criar
                      </button>
                    </div>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {bundle.creditCards.map((card) => {
                const invoice = bundle.invoices.find(
                  (i) => i.card_id === card.id && i.reference_month === selectedMonth,
                );
                const cycle = computeInvoiceCycleProgress(card.closing_day, card.due_day, selectedMonth, todayIso);
                const dueDate = invoice?.due_date || cycle.dueDate;
                const isUncoveredCard = Boolean(invoice && uncoveredInvoiceIds.has(invoice.id));
                const isOverdue = Boolean(invoice && invoice.status !== 'paga' && invoice.amount > 0 && dueDate < todayIso);
                const invKey = `${card.id}:${selectedMonth}`;
                const isEditingInv = editingInvoiceKey === invKey;
                const isEditingCard = editingCardId === card.id;

                const statusBadge =
                  invoice?.status === 'paga'
                    ? 'bg-[#94DFC8]/15 text-[var(--orbita-positive-ink)] border-[#94DFC8]/35'
                    : isUncoveredCard
                      ? 'bg-[#F0A8B0]/15 text-[var(--orbita-urgent-ink)] border-[#F0A8B0]/35'
                      : invoice?.status === 'fechada'
                        ? 'bg-[#F2CFA0]/15 text-[var(--orbita-warning-ink)] border-[#F2CFA0]/35'
                        : 'bg-surface text-text-secondary border-border/70';

                return (
                  <div
                    key={card.id}
                    data-orbita-tone={isOverdue || isUncoveredCard ? 'urgent' : undefined}
                    className={`min-w-0 p-4 rounded-2xl bg-surface-secondary/45 dark:bg-[#141A21] border flex flex-col justify-between gap-3 ${
                      isUncoveredCard ? 'finance-due-soon' : 'border-border/60 dark:border-white/[0.07]'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: card.brand_color }} />
                          <div className="min-w-0">
                            <h3 className="text-[14px] font-bold text-text-primary truncate">{card.name}</h3>
                            <p className="text-[10.5px] font-mono text-text-muted">
                              Fecha dia {card.closing_day} · Vence dia {card.due_day}
                              {card.planned_pay_day && card.planned_pay_day !== card.due_day
                                ? ` (pago dia ${card.planned_pay_day})`
                                : ''}
                            </p>
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold capitalize shrink-0 ${statusBadge}`}>
                          {isOverdue ? 'Vencida' : isUncoveredCard ? 'Saldo insuficiente' : invoice?.status || 'Sem fatura'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div
                          className={`text-2xl font-bold font-mono tabular-nums ${
                            invoice?.status === 'paga' ? 'line-through text-text-muted' : 'text-text-primary'
                          }`}
                        >
                          {invoice ? <AnimatedMoney value={invoice.amount} /> : '—'}
                        </div>
                        <span className="text-[11px] font-mono text-text-muted">
                          vence {dueDate.slice(8, 10)}/{dueDate.slice(5, 7)}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-mono text-text-muted">
                          <span>Fecha {cycle.closingDate.slice(8, 10)}/{cycle.closingDate.slice(5, 7)}</span>
                          <span>Hoje</span>
                          <span>Vence {dueDate.slice(8, 10)}/{dueDate.slice(5, 7)}</span>
                        </div>
                        <div className="relative w-full h-2 rounded-full bg-surface dark:bg-white/[0.06] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${cycle.progressPct}%`, backgroundColor: card.brand_color }}
                          />
                        </div>
                      </div>
                    </div>

                    {isEditingInv ? (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const ok = await createEntity('invoice', {
                            card_id: card.id,
                            reference_month: selectedMonth,
                            amount: parseInputNum(editInvoiceDraft.amount),
                            status: editInvoiceDraft.status,
                            due_date: editInvoiceDraft.due_date || dueDate,
                            closing_date: cycle.closingDate,
                          });
                          if (ok) setEditingInvoiceKey(null);
                        }}
                        className="space-y-2 pt-2 border-t border-border/50"
                      >
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={editInvoiceDraft.amount}
                            onChange={(e) => setEditInvoiceDraft((d) => ({ ...d, amount: e.target.value }))}
                            placeholder="Valor R$"
                            className="px-2.5 py-1.5 rounded-lg bg-surface border border-border/70 text-[12px] font-mono text-text-primary"
                          />
                          <select
                            value={editInvoiceDraft.status}
                            onChange={(e) => setEditInvoiceDraft((d) => ({ ...d, status: e.target.value as InvoiceStatus }))}
                            className="px-2.5 py-1.5 rounded-lg bg-surface border border-border/70 text-[12px] text-text-primary"
                          >
                            <option value="aberta">Aberta</option>
                            <option value="fechada">Fechada</option>
                            <option value="paga">Paga</option>
                          </select>
                        </div>
                        <input
                          type="date"
                          value={editInvoiceDraft.due_date}
                          onChange={(e) => setEditInvoiceDraft((d) => ({ ...d, due_date: e.target.value }))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-surface border border-border/70 text-[11.5px] font-mono text-text-primary"
                        />
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingInvoiceKey(null)}
                            className="px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[11px] text-text-secondary"
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            className="px-3 py-1 rounded-lg bg-[#94DFC8] text-[#14221E] text-[11px] font-semibold"
                          >
                            Salvar
                          </button>
                        </div>
                      </form>
                    ) : isEditingCard ? (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const plannedRaw = editCardDraft.planned_pay_day.trim();
                          const parsedPlanned = plannedRaw ? Number(plannedRaw) : null;
                          const validPlanned =
                            parsedPlanned && parsedPlanned >= 1 && parsedPlanned <= 31 ? parsedPlanned : null;
                          const ok = await updateEntity('card', card.id, {
                            name: editCardDraft.name,
                            closing_day: Number(editCardDraft.closing_day) || card.closing_day,
                            due_day: Number(editCardDraft.due_day) || card.due_day,
                            planned_pay_day: validPlanned,
                            credit_limit: parseInputNum(editCardDraft.credit_limit),
                          });
                          if (ok) setEditingCardId(null);
                        }}
                        className="space-y-2 pt-2 border-t border-border/50"
                      >
                        <input
                          type="text"
                          value={editCardDraft.name}
                          onChange={(e) => setEditCardDraft((d) => ({ ...d, name: e.target.value }))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-surface border border-border/70 text-[12px] text-text-primary"
                        />
                        <div className="grid grid-cols-2 gap-1.5">
                          <label className="flex flex-col gap-0.5 text-[10px] text-text-muted">
                            <span>Fecha dia</span>
                            <input
                              type="number"
                              min={1}
                              max={31}
                              value={editCardDraft.closing_day}
                              onChange={(e) => setEditCardDraft((d) => ({ ...d, closing_day: e.target.value }))}
                              className="px-2 py-1 rounded-lg bg-surface border border-border/70 text-[11.5px] font-mono text-text-primary"
                            />
                          </label>
                          <label className="flex flex-col gap-0.5 text-[10px] text-text-muted">
                            <span>Vence dia</span>
                            <input
                              type="number"
                              min={1}
                              max={31}
                              value={editCardDraft.due_day}
                              onChange={(e) => setEditCardDraft((d) => ({ ...d, due_day: e.target.value }))}
                              className="px-2 py-1 rounded-lg bg-surface border border-border/70 text-[11.5px] font-mono text-text-primary"
                            />
                          </label>
                          <label className="flex flex-col gap-0.5 text-[10px] text-text-muted">
                            <span>Dia planejado pag.</span>
                            <input
                              type="number"
                              min={1}
                              max={31}
                              placeholder="Ex.: 30"
                              value={editCardDraft.planned_pay_day}
                              onChange={(e) => setEditCardDraft((d) => ({ ...d, planned_pay_day: e.target.value }))}
                              className="px-2 py-1 rounded-lg bg-surface border border-border/70 text-[11.5px] font-mono text-text-primary"
                            />
                          </label>
                          <label className="flex flex-col gap-0.5 text-[10px] text-text-muted">
                            <span>Limite R$</span>
                            <input
                              type="text"
                              value={editCardDraft.credit_limit}
                              onChange={(e) => setEditCardDraft((d) => ({ ...d, credit_limit: e.target.value }))}
                              className="px-2 py-1 rounded-lg bg-surface border border-border/70 text-[11.5px] font-mono text-text-primary"
                            />
                          </label>
                        </div>
                        <div className="flex justify-between items-center">
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Excluir o cartão "${card.name}" e todas as faturas dele?`)) {
                                void deleteEntity('card', card.id);
                                setEditingCardId(null);
                              }
                            }}
                            className="text-[11px] text-[var(--orbita-urgent-ink)] hover:underline"
                          >
                            Excluir cartão
                          </button>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingCardId(null)}
                              className="px-2 py-1 rounded-lg bg-surface border border-border/70 text-[11px] text-text-secondary"
                            >
                              Cancelar
                            </button>
                            <button
                              type="submit"
                              className="px-2.5 py-1 rounded-lg bg-[#94DFC8] text-[#14221E] text-[11px] font-semibold"
                            >
                              OK
                            </button>
                          </div>
                        </div>
                      </form>
                    ) : (
                      <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-border/40 text-[11px]">
                        <div className="flex items-center gap-1.5">
                          <motion.button
                            type="button"
                            whileTap={tapScale}
                            onClick={() => openEditInvoice(card, invoice)}
                            className="px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-text-primary hover:border-[#94DFC8] font-medium"
                          >
                            {invoice ? 'Editar fatura' : 'Lançar fatura'}
                          </motion.button>
                          {invoice && (
                            <motion.button
                              type="button"
                              whileTap={tapScale}
                              onClick={() =>
                                void updateEntity('invoice', invoice.id, {
                                  status: invoice.status === 'paga' ? 'fechada' : 'paga',
                                })
                              }
                              className="px-2.5 py-1 rounded-lg bg-[#94DFC8]/15 border border-[#94DFC8]/40 text-text-primary font-semibold"
                            >
                              {invoice.status === 'paga' ? 'Reabrir' : 'Marcar paga'}
                            </motion.button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => openEditCard(card)}
                          className="text-text-muted hover:text-text-primary"
                          title="Editar configurações do cartão"
                        >
                          Config
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.section>
        )}

        {activeTab === 'fluxo' && (
          <motion.div
            key="tab-fluxo"
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
                        transition={transition}
            className="flex flex-col gap-4"
          >
            <MonthlyReportAndGoalsCard />
            <DecisionSimulatorCard />

            {/* ENTRADAS ADICIONAIS */}
            <section id="financas-extras" aria-label="Entradas adicionais" className={`${bentoCardClass} p-5 border-[#94DFC8]/30 space-y-3`}>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="text-[14.5px] font-semibold text-text-primary flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-[var(--orbita-positive-ink)]">add_circle</span>
                  Entradas adicionais · {formatYmLabel(selectedMonth)}
                </h2>
                <span className="text-[12.5px] font-mono font-bold text-[var(--orbita-positive-ink)]">
                  {formatBrl(equation.entradasExtras, true)}
                </span>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const val = parseInputNum(extraAmount);
                  if (!extraName.trim() || val <= 0) return;
                  const chosenDate = extraDate || defaultDateForMonth(selectedMonth);
                  const ok = await createEntity('extra_income', {
                    name: extraName.trim(),
                    amount: val,
                    received_date: chosenDate,
                    reference_month: selectedMonth,
                  });
                  if (ok) {
                    setExtraName('');
                    setExtraAmount('');
                  }
                }}
                className="flex items-center gap-2 flex-wrap"
              >
                <input
                  type="text"
                  value={extraName}
                  onChange={(e) => setExtraName(e.target.value)}
                  placeholder="Ex.: Freela, Reembolso, Venda"
                  className="flex-1 min-w-[160px] px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] text-text-primary"
                />
                <input
                  type="text"
                  value={extraAmount}
                  onChange={(e) => setExtraAmount(e.target.value)}
                  placeholder="R$"
                  className="w-24 px-2.5 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] font-mono text-text-primary"
                />
                <input
                  type="date"
                  value={extraDate}
                  onChange={(e) => setExtraDate(e.target.value)}
                  aria-label="Data da entrada adicional"
                  className="px-2.5 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[11.5px] font-mono text-text-primary"
                />
                <motion.button
                  type="submit"
                  whileTap={tapScale}
                  disabled={saving}
                  className="px-3.5 py-1.5 rounded-xl bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold"
                >
                  + Adicionar entrada
                </motion.button>
              </form>

              {monthExtras.length === 0 ? (
                <p className="text-[12px] text-text-muted py-1">
                  Nenhuma entrada extra lançada em {formatYmLabel(selectedMonth)}.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {monthExtras.map((item) => (
                    <div key={item.id} className="p-2.5 rounded-xl bg-surface-secondary/45 dark:bg-[#141A21] border border-border/50 text-[12px]">
                      {editingExtraId === item.id ? (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const ok = await updateEntity('extra_income', item.id, {
                              name: editExtraDraft.name,
                              amount: parseInputNum(editExtraDraft.amount),
                              received_date: editExtraDraft.received_date,
                            });
                            if (ok) setEditingExtraId(null);
                          }}
                          className="flex items-center gap-1.5 flex-wrap"
                        >
                          <input
                            type="text"
                            value={editExtraDraft.name}
                            onChange={(e) => setEditExtraDraft((d) => ({ ...d, name: e.target.value }))}
                            className="flex-1 min-w-[100px] px-2 py-1 rounded-lg bg-surface border border-border/70 text-[12px] text-text-primary"
                          />
                          <input
                            type="text"
                            value={editExtraDraft.amount}
                            onChange={(e) => setEditExtraDraft((d) => ({ ...d, amount: e.target.value }))}
                            className="w-20 px-2 py-1 rounded-lg bg-surface border border-border/70 text-[12px] font-mono text-text-primary"
                          />
                          <input
                            type="date"
                            value={editExtraDraft.received_date}
                            onChange={(e) => setEditExtraDraft((d) => ({ ...d, received_date: e.target.value }))}
                            className="px-2 py-1 rounded-lg bg-surface border border-border/70 text-[11px] font-mono text-text-primary"
                          />
                          <button type="submit" className="px-2.5 py-1 rounded-lg bg-[#94DFC8] text-[#14221E] text-[11px] font-semibold">
                            OK
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingExtraId(null)}
                            className="px-2 py-1 rounded-lg bg-surface border border-border/70 text-[11px] text-text-secondary"
                          >
                            ×
                          </button>
                        </form>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex items-center gap-2">
                            <span className="text-[10.5px] font-mono text-text-muted shrink-0">
                              {item.received_date.slice(8, 10)}/{item.received_date.slice(5, 7)}
                            </span>
                            <span className="truncate text-text-primary font-medium">{item.name}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono font-semibold text-[var(--orbita-positive-ink)]">
                              {formatBrl(item.amount, true)}
                            </span>
                            <button
                              type="button"
                              onClick={() => openEditExtra(item)}
                              className="text-[11px] text-text-muted hover:text-text-primary"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Excluir entrada "${item.name}"?`)) {
                                  void deleteEntity('extra_income', item.id);
                                }
                              }}
                              className="text-text-muted hover:text-[var(--orbita-urgent-ink)] font-semibold"
                              aria-label={`Excluir ${item.name}`}
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* FIXOS & VARIÁVEIS LADO A LADO */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* CONTAS FIXAS */}
              <section id="financas-fixos" aria-label="Contas fixas" className={`${bentoCardClass} p-5 space-y-3`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[14.5px] font-semibold text-text-primary">Contas fixas</h2>
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-mono font-semibold text-text-primary">{formatBrl(equation.fixos)}</span>
                    <motion.button
                      type="button"
                      whileTap={tapScale}
                      onClick={() => setAddingFixed((v) => !v)}
                      className="px-2.5 py-1 rounded-xl bg-[#94DFC8] text-[#14221E] text-[11.5px] font-semibold"
                    >
                      {addingFixed ? 'Fechar' : '+ Fixa'}
                    </motion.button>
                  </div>
                </div>

                <AnimatePresence>
                  {addingFixed && (
                    <motion.form
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={transition}
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!newFixedName.trim()) return;
                        const ok = await createEntity('fixed', {
                          name: newFixedName.trim(),
                          amount: parseInputNum(newFixedAmount),
                          due_day: Number(newFixedDay) || 10,
                          category: newFixedCat,
                          is_active: true,
                        });
                        if (ok) {
                          setNewFixedName('');
                          setNewFixedAmount('');
                          setAddingFixed(false);
                        }
                      }}
                      className="overflow-hidden p-3 rounded-xl bg-surface-secondary/50 border border-border/60 space-y-2"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <input
                          type="text"
                          value={newFixedName}
                          onChange={(e) => setNewFixedName(e.target.value)}
                          placeholder="Nome (ex.: Celular, Aluguel)"
                          className="flex-1 min-w-[130px] px-2.5 py-1.5 rounded-lg bg-surface border border-border/70 text-[12px] text-text-primary"
                        />
                        <input
                          type="text"
                          value={newFixedAmount}
                          onChange={(e) => setNewFixedAmount(e.target.value)}
                          placeholder="R$"
                          className="w-20 px-2.5 py-1.5 rounded-lg bg-surface border border-border/70 text-[12px] font-mono text-text-primary"
                        />
                        <input
                          type="number"
                          min={1}
                          max={31}
                          value={newFixedDay}
                          onChange={(e) => setNewFixedDay(e.target.value)}
                          title="Dia de vencimento"
                          className="w-14 px-2 py-1.5 rounded-lg bg-surface border border-border/70 text-[12px] font-mono text-text-primary text-center"
                        />
                        <select
                          value={newFixedCat}
                          onChange={(e) => setNewFixedCat(e.target.value)}
                          className="px-2 py-1.5 rounded-lg bg-surface border border-border/70 text-[11.5px] text-text-primary"
                        >
                          <option value="essencial">Essencial</option>
                          <option value="revisar">Revisar</option>
                          <option value="cortar">Cortar</option>
                        </select>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 rounded-lg bg-[#94DFC8] text-[#14221E] text-[11.5px] font-semibold"
                        >
                          Salvar conta fixa
                        </button>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>

                <div className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
                  {bundle.fixedBills.map((b) => (
                    <div
                      key={b.id}
                      className={`p-3 rounded-xl border transition-opacity ${
                        b.is_active
                          ? 'bg-surface-secondary/45 dark:bg-[#141A21] border-border/60 dark:border-white/[0.07]'
                          : 'bg-surface-secondary/20 border-border/40 opacity-60'
                      }`}
                    >
                      {editingFixedId === b.id ? (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const ok = await updateEntity('fixed', b.id, {
                              name: editFixedDraft.name,
                              amount: parseInputNum(editFixedDraft.amount),
                              due_day: Number(editFixedDraft.due_day) || b.due_day,
                              category: editFixedDraft.category,
                            });
                            if (ok) setEditingFixedId(null);
                          }}
                          className="space-y-2"
                        >
                          <div className="flex gap-1.5 flex-wrap">
                            <input
                              type="text"
                              value={editFixedDraft.name}
                              onChange={(e) => setEditFixedDraft((d) => ({ ...d, name: e.target.value }))}
                              className="flex-1 min-w-[120px] px-2 py-1 rounded-lg bg-surface border border-border/70 text-[12px] text-text-primary"
                            />
                            <input
                              type="text"
                              value={editFixedDraft.amount}
                              onChange={(e) => setEditFixedDraft((d) => ({ ...d, amount: e.target.value }))}
                              className="w-20 px-2 py-1 rounded-lg bg-surface border border-border/70 text-[12px] font-mono text-text-primary"
                            />
                            <input
                              type="number"
                              min={1}
                              max={31}
                              value={editFixedDraft.due_day}
                              onChange={(e) => setEditFixedDraft((d) => ({ ...d, due_day: e.target.value }))}
                              className="w-14 px-2 py-1 rounded-lg bg-surface border border-border/70 text-[12px] font-mono text-text-primary text-center"
                            />
                          </div>
                          <div className="flex justify-between items-center text-[11px]">
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Excluir definitivamente "${b.name}"?`)) {
                                  void deleteEntity('fixed', b.id);
                                  setEditingFixedId(null);
                                }
                              }}
                              className="text-[var(--orbita-urgent-ink)] hover:underline"
                            >
                              Excluir
                            </button>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingFixedId(null)}
                                className="px-2 py-1 rounded-lg bg-surface border border-border/70 text-text-secondary"
                              >
                                Cancelar
                              </button>
                              <button
                                type="submit"
                                className="px-2.5 py-1 rounded-lg bg-[#94DFC8] text-[#14221E] font-semibold"
                              >
                                Salvar
                              </button>
                            </div>
                          </div>
                        </form>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className={`text-[13px] font-semibold truncate ${b.is_active ? 'text-text-primary' : 'line-through text-text-muted'}`}>
                              {b.name}
                            </div>
                            <div className="text-[11px] text-text-muted font-mono">
                              Dia {b.due_day} · {b.category}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono text-[13px] font-bold text-text-primary">{formatBrl(b.amount)}</span>
                            <button
                              type="button"
                              onClick={() => openEditFixed(b)}
                              className="text-[11px] text-text-muted hover:text-text-primary"
                            >
                              Editar
                            </button>
                            <motion.button
                              type="button"
                              whileTap={tapScale}
                              onClick={() => void updateEntity('fixed', b.id, { is_active: !b.is_active })}
                              className="px-2 py-0.5 rounded-lg bg-surface border border-border/70 text-[10.5px] font-medium text-text-secondary hover:text-text-primary"
                            >
                              {b.is_active ? 'Inativar' : 'Reativar'}
                            </motion.button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              {/* GASTOS VARIÁVEIS */}
              <section id="financas-variaveis" aria-label="Gastos variáveis" className={`${bentoCardClass} p-5 space-y-3`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[14.5px] font-semibold text-text-primary">
                      Gastos variáveis · {formatYmLabel(selectedMonth)}
                    </h2>
                    {cashflow && cashflow.variableSafeCeiling > 0 && (
                      <p className="text-[11px] text-text-muted">
                        Teto livre: {formatBrl(cashflow.variableSafeCeiling)}
                      </p>
                    )}
                  </div>
                  <span className="text-[12px] font-mono font-semibold text-text-primary">{formatBrl(equation.variaveis)}</span>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const val = parseInputNum(varAmount);
                    if (!varName.trim() || val <= 0) return;
                    const chosenDate = varDate || defaultDateForMonth(selectedMonth);
                    const ok = await createEntity('variable', {
                      name: varName.trim(),
                      amount: val,
                      committed_date: chosenDate,
                      reference_month: selectedMonth,
                    });
                    if (ok) {
                      setVarName('');
                      setVarAmount('');
                    }
                  }}
                  className="flex items-center gap-2 flex-wrap"
                >
                  <input
                    type="text"
                    value={varName}
                    onChange={(e) => setVarName(e.target.value)}
                    placeholder="Ex.: Cabeleireiro, Uber, Farmácia"
                    className="flex-1 min-w-[130px] px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] text-text-primary"
                  />
                  <input
                    type="text"
                    value={varAmount}
                    onChange={(e) => setVarAmount(e.target.value)}
                    placeholder="R$"
                    className="w-20 px-2.5 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] font-mono text-text-primary"
                  />
                  <input
                    type="date"
                    value={varDate}
                    onChange={(e) => setVarDate(e.target.value)}
                    aria-label="Dia escolhido para o gasto variável"
                    className="px-2.5 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[11.5px] font-mono text-text-primary"
                  />
                  <motion.button
                    type="submit"
                    whileTap={tapScale}
                    disabled={saving}
                    className="px-3 py-1.5 rounded-xl bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold"
                  >
                    Lançar
                  </motion.button>
                </form>

                {monthVariables.length === 0 ? (
                  <p className="text-[12px] text-text-muted py-3">
                    Nenhum gasto variável comprometido em {formatYmLabel(selectedMonth)}.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
                    {monthVariables.map((v) => (
                      <div key={v.id} className="p-2.5 rounded-xl bg-surface-secondary/45 dark:bg-[#141A21] border border-border/50 text-[12px]">
                        {editingVarId === v.id ? (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              const ok = await updateEntity('variable', v.id, {
                                name: editVarDraft.name,
                                amount: parseInputNum(editVarDraft.amount),
                                committed_date: editVarDraft.committed_date,
                              });
                              if (ok) setEditingVarId(null);
                            }}
                            className="flex items-center gap-1.5 flex-wrap"
                          >
                            <input
                              type="text"
                              value={editVarDraft.name}
                              onChange={(e) => setEditVarDraft((d) => ({ ...d, name: e.target.value }))}
                              className="flex-1 min-w-[100px] px-2 py-1 rounded-lg bg-surface border border-border/70 text-[12px] text-text-primary"
                            />
                            <input
                              type="text"
                              value={editVarDraft.amount}
                              onChange={(e) => setEditVarDraft((d) => ({ ...d, amount: e.target.value }))}
                              className="w-20 px-2 py-1 rounded-lg bg-surface border border-border/70 text-[12px] font-mono text-text-primary"
                            />
                            <input
                              type="date"
                              value={editVarDraft.committed_date}
                              onChange={(e) => setEditVarDraft((d) => ({ ...d, committed_date: e.target.value }))}
                              className="px-2 py-1 rounded-lg bg-surface border border-border/70 text-[11px] font-mono text-text-primary"
                            />
                            <button
                              type="submit"
                              className="px-2.5 py-1 rounded-lg bg-[#94DFC8] text-[#14221E] text-[11px] font-semibold"
                            >
                              OK
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingVarId(null)}
                              className="px-2 py-1 rounded-lg bg-surface border border-border/70 text-[11px] text-text-secondary"
                            >
                              ×
                            </button>
                          </form>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0 flex items-center gap-2">
                              <span className="text-[10.5px] font-mono text-text-muted shrink-0">
                                {v.committed_date.slice(8, 10)}/{v.committed_date.slice(5, 7)}
                              </span>
                              <span className="truncate text-text-primary font-medium">{v.name}</span>
                              {v.source === 'ai_upload' && (
                                <span className="px-1.5 py-0.5 rounded bg-[#94DFC8]/15 text-[9.5px] font-mono text-text-secondary">
                                  IA
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono font-semibold text-text-primary">{formatBrl(v.amount)}</span>
                              <button
                                type="button"
                                onClick={() => openEditVar(v)}
                                className="text-[11px] text-text-muted hover:text-text-primary"
                              >
                                Editar
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`Excluir gasto variável "${v.name}"?`)) {
                                    void deleteEntity('variable', v.id);
                                  }
                                }}
                                className="text-text-muted hover:text-[var(--orbita-urgent-ink)] font-semibold"
                                aria-label={`Excluir ${v.name}`}
                              >
                                ×
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </motion.div>
        )}

        {activeTab === 'openfinance' && (
          <motion.div
            key="tab-openfinance"
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
                        transition={transition}
          >
            <FinanceRealDecisionsPanel />
          </motion.div>
        )}
      </>
    </main>
  );
}
