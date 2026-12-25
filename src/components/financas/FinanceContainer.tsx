'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useFinance } from '@/context/FinanceContext';
import { playFeedback } from '@/lib/audioFeedback';
import { useReactiveHighlight } from '@/lib/aiPanelBus';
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
import { AnimatedMoney, formatBrl } from './AnimatedMoney';
import { FinanceUploadPanel } from './FinanceUploadPanel';
import { FinanceRealDecisionsPanel } from './FinanceRealDecisionsPanel';
import { FinanceCategoryInsights } from './FinanceCategoryInsights';

type FinanceTabId = 'visao' | 'insights' | 'cartoes' | 'fluxo' | 'openfinance';

const FINANCE_TABS: Array<{ id: FinanceTabId; label: string; icon: string }> = [
  { id: 'visao', label: 'Visão Geral', icon: 'space_dashboard' },
  { id: 'insights', label: 'Raio-X de Gastos', icon: 'donut_large' },
  { id: 'cartoes', label: 'Cartões & Faturas', icon: 'credit_card' },
  { id: 'fluxo', label: 'Entradas & Gastos', icon: 'receipt_long' },
  { id: 'openfinance', label: 'Open Finance', icon: 'account_balance' },
];

function parseInputNum(raw: string): number {
  const parsed = parseBrazilianMoney(raw);
  return parsed !== null ? parsed : 0;
}

function defaultDateForMonth(ym: string): string {
  const today = new Date().toISOString().slice(0, 10);
  if (today.startsWith(ym)) return today;
  return `${ym}-15`;
}

export function FinanceContainer() {
  const {
    bundle,
    loading,
    saving,
    lastSavedAt,
    error,
    selectedMonth,
    setSelectedMonth,
    equation,
    cashflow,
    radar,
    projection2027,
    agendaSyncedCount,
    updateSettings,
    createEntity,
    updateEntity,
    deleteEntity,
  } = useFinance();

  const reduced = useReducedMotion();
  const cardsHighlight = useReactiveHighlight('finance-cards');
  const fixedHighlight = useReactiveHighlight('finance-fixed');
  const varsHighlight = useReactiveHighlight('finance-variables');

  const [activeTab, setActiveTab] = useState<FinanceTabId>('visao');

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

  // Variable expenses CRUD state (date always follows selectedMonth)
  const [varName, setVarName] = useState('');
  const [varAmount, setVarAmount] = useState('');
  const [varDate, setVarDate] = useState(() => defaultDateForMonth('2027-01'));
  const [editingVarId, setEditingVarId] = useState<string | null>(null);
  const [editVarDraft, setEditVarDraft] = useState<{ name: string; amount: string; committed_date: string }>({
    name: '',
    amount: '',
    committed_date: '',
  });

  // Sync default dates whenever selectedMonth changes so entries never land in the wrong month
  useEffect(() => {
    const nextDefault = defaultDateForMonth(selectedMonth);
    setVarDate(nextDefault);
    setExtraDate(nextDefault);
  }, [selectedMonth]);

  // Cards & Invoices CRUD state
  const [addingCard, setAddingCard] = useState(false);
  const [newCardName, setNewCardName] = useState('');
  const [newCardColor, setNewCardColor] = useState('#71DBD2');
  const [newCardClose, setNewCardClose] = useState('18');
  const [newCardDue, setNewCardDue] = useState('25');
  const [newCardLimit, setNewCardLimit] = useState('1000');

  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [editCardDraft, setEditCardDraft] = useState<{
    name: string;
    closing_day: string;
    due_day: string;
    credit_limit: string;
  }>({ name: '', closing_day: '18', due_day: '25', credit_limit: '1000' });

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

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const monthOptions = useMemo(
    () => [-1, 0, 1, 2, 3, 4].map((offset) => addMonthsYm('2027-01', offset)),
    [],
  );

  const transition = reduced ? { duration: 0.01 } : { duration: 0.24, ease: [0.16, 1, 0.3, 1] as const };
  const tapScale = reduced ? undefined : { scale: 0.96 };

  const switchTab = (next: FinanceTabId) => {
    playFeedback('press');
    setActiveTab(next);
  };

  if (loading) {
    return (
      <main id="financas-main" className="w-full min-w-0 max-w-full pb-20 px-4 sm:px-7 max-w-5xl mx-auto flex flex-col gap-5 pt-6 flex-1">
        <div className="h-10 w-52 rounded-2xl bg-surface animate-pulse" />
        <div className="h-44 rounded-3xl bg-surface border border-border/60 animate-pulse" />
        <div className="h-12 rounded-2xl bg-surface border border-border/60 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-48 rounded-2xl bg-surface border border-border/60 animate-pulse" />
          <div className="h-48 rounded-2xl bg-surface border border-border/60 animate-pulse" />
          <div className="h-48 rounded-2xl bg-surface border border-border/60 animate-pulse" />
        </div>
      </main>
    );
  }

  if (!bundle || !equation) {
    return (
      <main id="financas-main" className="w-full min-w-0 max-w-full pb-20 px-4 sm:px-7 max-w-5xl mx-auto pt-6 flex-1">
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 space-y-2">
          <h1 className="text-lg font-semibold text-text-primary">Não foi possível carregar Finanças</h1>
          <p className="text-[13px] text-text-secondary">{error || 'Verifique sua sessão e tente recarregar.'}</p>
        </div>
      </main>
    );
  }

  // Isolamento estrito por mês (nunca vaza bônus/variável para outro mês)
  const monthVariables = bundle.variableExpenses.filter(
    (v) => (v.reference_month || v.committed_date.slice(0, 7)) === selectedMonth,
  );
  const monthExtras = (bundle.extraIncomes || []).filter(
    (e) => (e.reference_month || e.received_date.slice(0, 7)) === selectedMonth,
  );
  const includeInitialBalance = bundle.settings.include_current_balance_in_equation !== false;

  // Identifica EXATAMENTE quais faturas abertas do mês não cabem no caixa disponível (somente elas pulsam)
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
    if (runningInvSum > availableForInvoices) {
      uncoveredInvoiceIds.add(inv.id);
    }
  }
  const invoiceShortfall = Math.max(0, Math.round((equation.faturas - availableForInvoices) * 100) / 100);

  // Decomposição honesta das faturas para o Plano 2027 (mês atual vs parcelas futuras + último mês agendado)
  const allOpenInvoices = bundle.invoices.filter((i) => i.status !== 'paga' && i.amount > 0);
  const futureInvoicesSum =
    Math.round(
      allOpenInvoices
        .filter((i) => i.reference_month > selectedMonth)
        .reduce((acc, i) => acc + i.amount, 0) * 100,
    ) / 100;
  const pastOrCurrentInvoicesSum =
    Math.round(
      allOpenInvoices
        .filter((i) => i.reference_month <= selectedMonth)
        .reduce((acc, i) => acc + i.amount, 0) * 100,
    ) / 100;
  const lastScheduledInvoiceMonth =
    allOpenInvoices.length > 0
      ? allOpenInvoices.map((i) => i.reference_month).sort().slice(-1)[0]
      : null;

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

  return (
    <main
      id="financas-main"
      className="w-full min-w-0 max-w-5xl mx-auto pb-24 px-4 sm:px-7 flex flex-col gap-5 pt-5 flex-1 overflow-x-hidden"
      aria-label="Finanças reais"
    >
      {/* CABEÇALHO + SELETOR DE MÊS + BADGES DE STATUS */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">Finanças</h1>
          <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-surface border border-border/70 text-text-muted">
            {saving ? 'Sincronizando...' : lastSavedAt ? 'salvo ✓' : 'Supabase ativo'}
          </span>
          {agendaSyncedCount > 0 && (
            <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-medusa-primary/10 border border-medusa-primary/35 text-text-primary flex items-center gap-1">
              <span className="material-symbols-outlined text-[13px] text-medusa-primary">event_available</span>
              {agendaSyncedCount} na Agenda
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 p-1 rounded-2xl bg-surface border border-border/70 shadow-subtle overflow-x-auto max-w-full">
          {monthOptions.map((ym) => {
            const active = selectedMonth === ym;
            return (
              <motion.button
                key={ym}
                type="button"
                whileTap={tapScale}
                onClick={() => {
                  playFeedback('press');
                  setSelectedMonth(ym);
                }}
                className={`relative px-2.5 py-1.5 rounded-xl text-[11.5px] font-mono transition-colors shrink-0 ${
                  active ? 'text-[#1C2420] font-semibold' : 'text-text-muted hover:text-text-primary'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="finance-month-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-medusa-primary -z-0"
                  />
                )}
                <span className="relative z-10">{formatYmLabel(ym)}</span>
              </motion.button>
            );
          })}
        </div>
      </header>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-[12.5px] text-rose-700 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* =================================================================== */}
      {/* HERO — EQUAÇÃO VIVA 2.0 (REATIVA EM TEMPO REAL A QUALQUER EDIÇÃO)   */}
      {/* =================================================================== */}
      <section
        id="financas-equacao"
        aria-label="Equação do saldo real"
        className={`relative overflow-hidden rounded-3xl p-5 sm:p-6 border shadow-calm space-y-4 transition-colors ${
          equation.isNegative
            ? 'bg-gradient-to-br from-rose-500/[0.08] via-surface to-surface border-rose-500/40'
            : 'bg-gradient-to-br from-medusa-primary/[0.09] via-surface to-surface border-medusa-primary/40'
        }`}
      >
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="space-y-1">
            <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
              Equação viva · {formatYmLabel(selectedMonth)}
            </span>
            <div className="flex items-baseline gap-3 flex-wrap">
              <div
                className={`text-3xl sm:text-4xl font-bold font-mono tracking-tight ${
                  equation.isNegative ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                <AnimatedMoney value={equation.saldoReal} showSign />
              </div>
              <span className="text-[12px] text-text-secondary">
                {equation.isNegative
                  ? 'Déficit previsto no mês · priorize faturas e corte juros'
                  : 'Saldo livre previsto após todas as obrigações do mês'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {equation.vaAmount > 0 && (
              <div
                title={
                  equation.vaPassThroughMother
                    ? 'Vale Alimentação registrado como repasse integral para sua mãe (não infla o saldo das faturas)'
                    : 'Vale Alimentação somado nas entradas livres'
                }
                className="px-3 py-1.5 rounded-xl bg-surface-secondary/70 border border-border/60 text-left"
              >
                <div className="text-[9.5px] font-mono text-text-muted uppercase">
                  VA {equation.vaPassThroughMother ? '→ Mãe (repasse)' : '· livre'}
                </div>
                <div className="text-[13px] font-bold font-mono text-text-primary">
                  {formatBrl(equation.vaAmount)}
                </div>
              </div>
            )}

            <motion.button
              type="button"
              whileTap={tapScale}
              onClick={() =>
                void updateSettings({
                  include_current_balance_in_equation: !includeInitialBalance,
                })
              }
              title={`Saldo de virada isolado apenas em ${formatYmLabel(equation.balanceAnchorMonth)} (não entra nos outros meses)`}
              className={`px-3 py-1.5 rounded-xl border text-left transition-colors ${
                equation.balanceAppliedThisMonth
                  ? 'bg-emerald-500/10 border-emerald-500/40'
                  : 'bg-surface-secondary/70 border-border/60 opacity-75'
              }`}
            >
              <div className="text-[9.5px] font-mono text-text-muted uppercase flex items-center gap-1">
                <span>Virada {formatYmLabel(equation.balanceAnchorMonth)}</span>
                <span className={equation.balanceAppliedThisMonth ? 'text-emerald-500' : 'text-text-muted'}>
                  {equation.balanceAppliedThisMonth
                    ? '· ativa aqui ✓'
                    : includeInitialBalance
                      ? '· só lá'
                      : '· fora'}
                </span>
              </div>
              <div className="text-[14px] font-bold font-mono text-text-primary">
                <AnimatedMoney value={bundle.settings.current_balance} />
              </div>
            </motion.button>

            <motion.button
              type="button"
              whileTap={tapScale}
              onClick={openEditIncome}
              className="px-3.5 py-2 rounded-xl bg-surface border border-border/70 hover:border-medusa-primary text-[12px] font-semibold text-text-primary shadow-subtle"
            >
              {editingIncome ? 'Fechar edição' : 'Editar renda & benefícios'}
            </motion.button>
          </div>
        </div>

        {/* 5 cards clicáveis da Equação */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
          <motion.button
            type="button"
            whileTap={tapScale}
            onClick={openEditIncome}
            className="p-3 rounded-2xl bg-surface/90 border border-emerald-500/35 text-left hover:border-emerald-500 transition-colors"
          >
            <div className="text-[10.5px] font-mono text-emerald-600 dark:text-emerald-400">
              + Entradas totais
            </div>
            <div className="text-[15px] font-bold font-mono text-text-primary mt-0.5">
              <AnimatedMoney value={equation.entradas} />
            </div>
            <div className="text-[10px] text-text-muted truncate">
              {equation.balanceAppliedThisMonth ? `Virada ${formatBrl(equation.saldoInicial)} + ` : ''}
              Sal {formatBrl(equation.salaryDay15 + equation.salaryDay30)}
              {equation.monthlyPremium > 0 ? ` + Prêm ${formatBrl(equation.monthlyPremium)}` : ''}
              {equation.entradasExtras > 0 ? ` + Ext ${formatBrl(equation.entradasExtras)}` : ''}
            </div>
          </motion.button>

          <motion.button
            type="button"
            whileTap={tapScale}
            onClick={() => switchTab('fluxo')}
            className={`p-3 rounded-2xl bg-surface/90 border text-left hover:border-medusa-primary transition-colors ${
              fixedHighlight ? 'medusa-breathe-focus' : 'border-border/70'
            }`}
          >
            <div className="text-[10.5px] font-mono text-text-muted">− Fixos ativos</div>
            <div className="text-[15px] font-bold font-mono text-text-primary mt-0.5">
              <AnimatedMoney value={equation.fixos} />
            </div>
            <div className="text-[10px] text-text-muted">
              {bundle.fixedBills.filter((b) => b.is_active).length} compromisso(s)
            </div>
          </motion.button>

          <motion.button
            type="button"
            whileTap={tapScale}
            onClick={() => switchTab('fluxo')}
            className={`p-3 rounded-2xl bg-surface/90 border text-left hover:border-medusa-primary transition-colors ${
              varsHighlight ? 'medusa-breathe-focus' : 'border-border/70'
            }`}
          >
            <div className="text-[10.5px] font-mono text-text-muted">− Variáveis</div>
            <div className="text-[15px] font-bold font-mono text-text-primary mt-0.5">
              <AnimatedMoney value={equation.variaveis} />
            </div>
            <div className="text-[10px] text-text-muted">{monthVariables.length} em {formatYmLabel(selectedMonth)}</div>
          </motion.button>

          <motion.button
            type="button"
            whileTap={tapScale}
            onClick={() => switchTab('cartoes')}
            className={`p-3 rounded-2xl bg-surface/90 border text-left hover:border-medusa-primary transition-colors ${
              uncoveredInvoiceIds.size > 0
                ? 'finance-due-soon'
                : cardsHighlight
                  ? 'border-rose-500/50'
                  : 'border-border/70'
            }`}
          >
            <div className="text-[10.5px] font-mono text-medusa-alert">− Faturas abertas</div>
            <div className="text-[15px] font-bold font-mono text-medusa-alert mt-0.5">
              <AnimatedMoney value={equation.faturas} />
            </div>
            <div className="text-[10px] text-text-muted">
              {invoiceShortfall > 0 ? `faltam ${formatBrl(invoiceShortfall)} no caixa` : 'cobertas pelo mês'}
            </div>
          </motion.button>

          <motion.button
            type="button"
            whileTap={tapScale}
            onClick={() => switchTab('visao')}
            className="p-3 rounded-2xl bg-surface/90 border border-border/70 text-left hover:border-medusa-primary transition-colors col-span-2 sm:col-span-1"
          >
            <div className="text-[10.5px] font-mono text-text-muted">− Parcela dívida</div>
            <div className="text-[15px] font-bold font-mono text-text-primary mt-0.5">
              <AnimatedMoney value={equation.parcelaDivida} />
            </div>
            <div className="text-[10px] text-text-muted">amortização mensal</div>
          </motion.button>
        </div>

        {/* Editor inline de Saldo atual e Salário Dias 15 / 30 */}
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
              className="overflow-hidden pt-2 border-t border-border/60"
            >
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                  <span>Virada / Em conta (R$)</span>
                  <input
                    type="text"
                    value={balanceDraft}
                    onChange={(e) => setBalanceDraft(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl bg-surface border border-border/70 font-mono text-[12px] text-text-primary"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                  <span>Mês exclusivo da virada</span>
                  <input
                    type="month"
                    value={balanceAnchorDraft}
                    onChange={(e) => setBalanceAnchorDraft(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl bg-surface border border-border/70 font-mono text-[12px] text-text-primary"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                  <span>1ª parcela salário d{payday1Draft} (R$)</span>
                  <input
                    type="text"
                    value={sal15Draft}
                    onChange={(e) => setSal15Draft(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl bg-surface border border-border/70 font-mono text-[12px] text-text-primary"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                  <span>2ª parcela salário d{payday2Draft} (R$)</span>
                  <input
                    type="text"
                    value={sal30Draft}
                    onChange={(e) => setSal30Draft(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl bg-surface border border-border/70 font-mono text-[12px] text-text-primary"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                  <span>Prêmio mensal (R$)</span>
                  <input
                    type="text"
                    value={premiumDraft}
                    onChange={(e) => setPremiumDraft(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl bg-surface border border-border/70 font-mono text-[12px] text-text-primary"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                  <span>Vale Alimentação (R$)</span>
                  <input
                    type="text"
                    value={vaDraft}
                    onChange={(e) => setVaDraft(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl bg-surface border border-border/70 font-mono text-[12px] text-text-primary"
                  />
                </label>
                <label className="col-span-2 flex items-center gap-2 pt-4 text-[11.5px] text-text-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vaMotherDraft}
                    onChange={(e) => setVaMotherDraft(e.target.checked)}
                    className="rounded border-border text-medusa-primary"
                  />
                  <span>VA vai 100% para minha mãe (neutro no caixa das faturas)</span>
                </label>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setEditingIncome(false);
                    switchTab('fluxo');
                  }}
                  className="text-[11.5px] text-medusa-primary hover:underline font-medium"
                >
                  + Adicionar entrada extra (freela, reembolso, bônus) →
                </button>
                <div className="flex gap-2">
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
                    className="px-4 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold"
                  >
                    Salvar entradas
                  </motion.button>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </section>

      {/* =================================================================== */}
      {/* NAVEGAÇÃO SLIDING PILL (60fps SPRING · ZERO PAREDE DE SCROLL)       */}
      {/* =================================================================== */}
      <nav
        aria-label="Seções de Finanças"
        className="flex items-center gap-1 p-1.5 rounded-2xl bg-surface border border-border/70 shadow-subtle overflow-x-auto max-w-full"
      >
        {FINANCE_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const badge =
            tab.id === 'openfinance' ? String(bundle.pluggyConnections.length) : null;
          return (
            <motion.button
              key={tab.id}
              type="button"
              whileTap={tapScale}
              onClick={() => switchTab(tab.id)}
              className={`relative flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-medium transition-colors shrink-0 ${
                isActive ? 'text-[#1C2420] font-semibold' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="finance-v2-tab"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-medusa-primary -z-0"
                />
              )}
              <span className="material-symbols-outlined text-[16px] relative z-10">{tab.icon}</span>
              <span className="relative z-10">{tab.label}</span>
              {badge && (
                <span
                  className={`relative z-10 px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                    isActive
                      ? 'bg-[#1C2420]/15 text-[#1C2420]'
                      : 'bg-surface-secondary text-text-muted'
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
      {/* CONTEÚDO DA ABA ATIVA COM TRANSIÇÃO SUAVE (AnimatePresence)         */}
      {/* =================================================================== */}
      <AnimatePresence mode="wait">
        {activeTab === 'visao' && (
          <motion.div
            key="tab-visao"
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -6 }}
            transition={transition}
            className="flex flex-col gap-5"
          >
            {/* INTELIGÊNCIA INTEGRADA DO MÊS (CRUZA TODOS OS BLOCOS: D01 -> D30) */}
            {cashflow && (
              <section
                id="financas-inteligencia-fluxo"
                aria-label="Inteligência do mês e fluxo de caixa dia a dia"
                className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm space-y-4"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h2 className="text-[15px] font-semibold text-text-primary flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-medusa-primary">timeline</span>
                      Inteligência do Fluxo · {formatYmLabel(selectedMonth)} (dia 01 → dia 30)
                    </h2>
                    <p className="text-[11.5px] text-text-muted">
                      Cruza virada isolada, salários d15/d30, prêmio, VA, fixos, variáveis, faturas (PicPay d30) e saldo real do Open Finance.
                    </p>
                  </div>
                  {cashflow.tightestDay !== null && (
                    <span
                      className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full border ${
                        cashflow.lowestBalance < 0
                          ? 'bg-rose-500/10 border-rose-500/35 text-rose-500'
                          : 'bg-emerald-500/10 border-emerald-500/35 text-emerald-500'
                      }`}
                    >
                      Ponto crítico: dia {String(cashflow.tightestDay).padStart(2, '0')} ({formatBrl(cashflow.lowestBalance, true)})
                    </span>
                  )}
                </div>

                {cashflow.insights.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {cashflow.insights.map((ins) => (
                      <div
                        key={ins.id}
                        className={`p-3 rounded-xl border text-[12px] space-y-0.5 ${
                          ins.tone === 'warning'
                            ? 'bg-amber-500/[0.07] border-amber-500/35'
                            : ins.tone === 'good'
                              ? 'bg-emerald-500/[0.07] border-emerald-500/35'
                              : 'bg-surface-secondary/50 border-border/60'
                        }`}
                      >
                        <div className="font-semibold text-text-primary">{ins.title}</div>
                        <p className="text-[11.5px] text-text-secondary leading-snug">{ins.detail}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {cashflow.events.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface-secondary/40 border border-border/50 text-[12px]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-9 text-center py-0.5 rounded-lg bg-surface border border-border/60 font-mono text-[10.5px] text-text-muted shrink-0">
                          d{String(ev.day).padStart(2, '0')}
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
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : ev.kind === 'info'
                                ? 'text-text-muted'
                                : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {ev.kind === 'in' ? '+' : ev.kind === 'out' ? '−' : ''}
                          {formatBrl(ev.amount)}
                        </span>
                        <span
                          className={`text-[11px] min-w-[76px] text-right ${
                            ev.runningBalance < 0 ? 'text-rose-500 font-semibold' : 'text-text-muted'
                          }`}
                        >
                          {formatBrl(ev.runningBalance, true)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* RADAR DE VENCIMENTOS (15 DIAS · SINCRONIZADO COM A AGENDA) */}
            <section
              id="financas-radar"
              aria-label="Radar de vencimentos dos próximos 15 dias"
              className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm space-y-3"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h2 className="text-[15px] font-semibold text-text-primary flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-amber-500">schedule</span>
                    Radar de vencimentos · próximos 15 dias
                  </h2>
                  <p className="text-[11.5px] text-text-muted">
                    Sincronizado automaticamente com a aba Agenda · apenas faturas abertas sem cobertura de caixa pulsam.
                  </p>
                </div>
                <span className="text-[11px] font-mono text-text-muted">{radar.length} item(ns) no radar</span>
              </div>

              {radar.length === 0 ? (
                <p className="text-[12.5px] text-text-muted py-2">
                  Nenhum compromisso vencendo nos próximos 15 dias.
                </p>
              ) : (
                <div className="flex gap-3 overflow-x-auto pb-1">
                  {radar.map((item, idx) => {
                    const isUncoveredInvoice =
                      item.kind === 'invoice' && uncoveredInvoiceIds.has(item.id.replace(/^inv-/, ''));
                    return (
                      <motion.button
                        key={item.id}
                        type="button"
                        whileTap={tapScale}
                        initial={reduced ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={reduced ? { duration: 0.01 } : { delay: Math.min(idx * 0.05, 0.3), duration: 0.2 }}
                        onClick={() =>
                          switchTab(
                            item.targetSection === 'cartoes'
                              ? 'cartoes'
                              : item.targetSection === 'fixos' || item.targetSection === 'variaveis'
                                ? 'fluxo'
                                : 'visao',
                          )
                        }
                        className={`min-w-[190px] p-3.5 rounded-2xl bg-surface-secondary/50 border text-left flex flex-col justify-between gap-2 shrink-0 ${
                          isUncoveredInvoice ? 'finance-due-soon' : 'border-border/60 hover:border-medusa-primary/60'
                        }`}
                      >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold ${
                            item.isUrgent
                              ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                              : 'bg-surface text-text-muted border border-border/60'
                          }`}
                        >
                          {item.daysUntilDue === 0
                            ? 'HOJE'
                            : item.daysUntilDue === 1
                              ? 'AMANHÃ'
                              : `EM ${item.daysUntilDue}D`}
                        </span>
                        <span className="text-[10.5px] font-mono text-text-muted">
                          {item.dueDate.slice(8, 10)}/{item.dueDate.slice(5, 7)}
                        </span>
                      </div>
                      <div>
                        <div className="text-[13px] font-semibold text-text-primary truncate">{item.title}</div>
                        <div className="text-[11px] text-text-muted truncate">{item.subtitle}</div>
                      </div>
                      <div className="text-[14px] font-bold font-mono text-text-primary">{formatBrl(item.amount)}</div>
                    </motion.button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* DÍVIDA COM O PAI + META ÓCULOS + PLANO ZERAR DÍVIDAS 2027 */}
            <section id="financas-longo-prazo" aria-label="Dívidas, metas e plano 2027" className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {bundle.debts.map((debt) => {
                const pct = Math.min(100, Math.round((debt.paid_installments / Math.max(1, debt.total_installments)) * 100));
                const remaining = Math.max(0, debt.total_amount - debt.paid_installments * debt.monthly_installment);
                const isEditing = editingDebtId === debt.id;
                return (
                  <div key={debt.id} className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono uppercase text-text-muted">Dívida programada</span>
                        <button
                          type="button"
                          onClick={() => (isEditing ? setEditingDebtId(null) : openEditDebt(debt))}
                          className="text-[11px] text-medusa-primary hover:underline"
                        >
                          {isEditing ? 'Fechar' : 'Editar'}
                        </button>
                      </div>
                      <h3 className={`text-[15px] font-bold ${debt.is_paid_off ? 'line-through text-text-muted' : 'text-text-primary'}`}>
                        {debt.name}
                      </h3>
                      <div className="text-2xl font-bold font-mono text-text-primary">
                        <AnimatedMoney value={debt.is_paid_off ? 0 : remaining} />
                        <span className="text-[11px] font-normal text-text-muted ml-1.5">de {formatBrl(debt.total_amount)}</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-surface-secondary overflow-hidden">
                        <div className="h-full bg-medusa-primary rounded-full transition-all" style={{ width: `${debt.is_paid_off ? 100 : pct}%` }} />
                      </div>
                      <p className="text-[11.5px] text-text-secondary">
                        Parcelas: <strong>{debt.paid_installments}/{debt.total_installments}</strong> · {formatBrl(debt.monthly_installment)}/mês (dia {debt.due_day})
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
                          className="w-full py-1.5 rounded-lg bg-medusa-primary text-[#1C2420] text-[11.5px] font-semibold"
                        >
                          Salvar dívida
                        </button>
                      </form>
                    ) : (
                      <div className="flex items-center gap-2 pt-1">
                        {!debt.is_paid_off ? (
                          <motion.button
                            type="button"
                            whileTap={tapScale}
                            onClick={() => {
                              const nextPaid = Math.min(debt.total_installments, debt.paid_installments + 1);
                              void updateEntity('debt', debt.id, {
                                paid_installments: nextPaid,
                                is_paid_off: nextPaid >= debt.total_installments,
                              });
                            }}
                            className="flex-1 py-1.5 rounded-xl bg-medusa-primary/15 border border-medusa-primary/40 text-[11.5px] font-semibold text-text-primary"
                          >
                            + Registrar 1 parcela paga
                          </motion.button>
                        ) : (
                          <motion.button
                            type="button"
                            whileTap={tapScale}
                            onClick={() =>
                              void updateEntity('debt', debt.id, {
                                is_paid_off: false,
                                paid_installments: Math.max(0, debt.total_installments - 1),
                              })
                            }
                            className="flex-1 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[11.5px] text-text-secondary"
                          >
                            Reabrir dívida
                          </motion.button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {bundle.goals.slice(0, 1).map((goal) => {
                const pct = goal.target_amount > 0 ? Math.min(100, Math.round((goal.current_amount / goal.target_amount) * 100)) : 0;
                const isEditing = editingGoalId === goal.id;
                return (
                  <div key={goal.id} className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono uppercase text-text-muted">Meta · direção</span>
                        <button
                          type="button"
                          onClick={() => (isEditing ? setEditingGoalId(null) : openEditGoal(goal))}
                          className="text-[11px] text-medusa-primary hover:underline"
                        >
                          {isEditing ? 'Fechar' : 'Editar'}
                        </button>
                      </div>
                      <h3 className="text-[15px] font-bold text-text-primary">{goal.name}</h3>
                      <div className="text-2xl font-bold font-mono text-text-primary">
                        <AnimatedMoney value={goal.current_amount} />
                        <span className="text-[11px] font-normal text-text-muted ml-1.5">/ {formatBrl(goal.target_amount)}</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-surface-secondary overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-[11.5px] text-text-secondary">
                        {pct}% concluído
                        {goal.target_date
                          ? ` · prazo ${goal.target_date.slice(8, 10)}/${goal.target_date.slice(5, 7)}/${goal.target_date.slice(0, 4)}`
                          : ''}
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
                          className="w-full py-1.5 rounded-lg bg-medusa-primary text-[#1C2420] text-[11.5px] font-semibold"
                        >
                          Salvar meta
                        </button>
                      </form>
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
                        className="w-full py-1.5 rounded-xl bg-surface-secondary border border-border/70 hover:border-medusa-primary text-[11.5px] font-semibold text-text-primary"
                      >
                        + Aportar R$ 100
                      </motion.button>
                    )}
                  </div>
                );
              })}

              {projection2027 && (
                <div className="bg-surface rounded-2xl p-5 border border-medusa-primary/40 shadow-calm flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono uppercase text-medusa-primary">Plano Zerar Dívidas 2027</span>
                      <button
                        type="button"
                        onClick={() => {
                          setPlanMonthlyDraft(String(bundle.settings.plan_2027_monthly_commitment).replace('.', ','));
                          setPlanStartDraft(bundle.settings.plan_2027_start_month);
                          setEditingPlan2027((v) => !v);
                        }}
                        className="text-[11px] text-medusa-primary hover:underline"
                      >
                        {editingPlan2027 ? 'Fechar' : 'Ajustar'}
                      </button>
                    </div>
                    <h3 className="text-[15px] font-bold text-text-primary">
                      {projection2027.totalDebtLoad <= 0
                        ? 'Todas as dívidas zeradas ✓'
                        : lastScheduledInvoiceMonth
                          ? `Última parcela em ${formatYmLabel(lastScheduledInvoiceMonth)}`
                          : projection2027.estimatedZeroMonth
                            ? `Zera em ${formatYmLabel(projection2027.estimatedZeroMonth)}`
                            : 'Defina um aporte mensal'}
                    </h3>
                    <div className="text-[11.5px] text-text-secondary space-y-0.5">
                      <div className="flex justify-between">
                        <span>Faturas até {formatYmLabel(selectedMonth)}:</span>
                        <strong className="font-mono text-text-primary">{formatBrl(pastOrCurrentInvoicesSum)}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Parcelas futuras ({allOpenInvoices.filter((i) => i.reference_month > selectedMonth).length} fat.):</span>
                        <strong className="font-mono text-text-primary">{formatBrl(futureInvoicesSum)}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Dívidas (ex.: Pai):</span>
                        <strong className="font-mono text-text-primary">{formatBrl(projection2027.totalRemainingDebts)}</strong>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-border/50">
                        <span>Total acumulado ({allOpenInvoices.length} fat.):</span>
                        <strong className="font-mono text-medusa-primary">{formatBrl(projection2027.totalDebtLoad)}</strong>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[10.5px] text-text-muted pt-0.5">
                      <span>
                        Aporte {formatBrl(projection2027.monthlyCommitment)}/mês
                        {projection2027.estimatedZeroMonth ? ` → ${formatYmLabel(projection2027.estimatedZeroMonth)}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => switchTab('cartoes')}
                        className="text-medusa-primary hover:underline font-medium shrink-0"
                      >
                        Revisar faturas →
                      </button>
                    </div>
                  </div>

                  {editingPlan2027 && (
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
                        className="w-full py-1.5 rounded-lg bg-medusa-primary text-[#1C2420] text-[11.5px] font-semibold"
                      >
                        Recalcular plano 2027
                      </button>
                    </form>
                  )}
                </div>
              )}
            </section>

            {/* UPLOAD INTELIGENTE (P1) */}
            <FinanceUploadPanel />
          </motion.div>
        )}

        {activeTab === 'insights' && (
          <motion.div
            key="tab-insights"
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -6 }}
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
            exit={reduced ? undefined : { opacity: 0, y: -6 }}
            transition={transition}
            className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm space-y-4"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h2 className="text-[15px] font-semibold text-text-primary">
                  Cartões &amp; Faturas · {formatYmLabel(selectedMonth)}
                </h2>
                <p className="text-[11.5px] text-text-muted">
                  Sincroniza com o endpoint oficial <code>/bills</code> do Open Finance (edições manuais ficam protegidas contra sobrescrita).
                </p>
              </div>
              <motion.button
                type="button"
                whileTap={tapScale}
                onClick={() => setAddingCard((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/70 hover:border-medusa-primary text-[12px] font-semibold text-text-primary"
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
                        className="flex-1 px-3 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold"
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
                const invKey = `${card.id}:${selectedMonth}`;
                const isEditingInv = editingInvoiceKey === invKey;
                const isEditingCard = editingCardId === card.id;

                const statusBadge =
                  invoice?.status === 'paga'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35'
                    : isUncoveredCard
                      ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/40'
                      : invoice?.status === 'fechada'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35'
                        : 'bg-surface text-text-secondary border-border/70';

                return (
                  <div
                    key={card.id}
                    className={`p-4 rounded-2xl bg-surface-secondary/45 border flex flex-col justify-between gap-3 ${
                      isUncoveredCard ? 'finance-due-soon' : 'border-border/60'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: card.brand_color }} />
                          <div className="min-w-0">
                            <h3 className="text-[14px] font-bold text-text-primary truncate">{card.name}</h3>
                            <p className="text-[10.5px] font-mono text-text-muted">
                              Fecha d{card.closing_day} · Vence d{card.due_day} · Lim {formatBrl(card.credit_limit)}
                            </p>
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold capitalize shrink-0 ${statusBadge}`}>
                          {isUncoveredCard ? 'sem caixa' : invoice?.status || 'sem fatura'}
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between gap-2">
                        <div
                          className={`text-2xl font-bold font-mono ${
                            invoice?.status === 'paga' ? 'line-through text-text-muted' : 'text-text-primary'
                          }`}
                        >
                          <AnimatedMoney value={invoice?.amount ?? 0} />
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
                        <div className="relative w-full h-2 rounded-full bg-surface overflow-hidden">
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
                            className="px-3 py-1 rounded-lg bg-medusa-primary text-[#1C2420] text-[11px] font-semibold"
                          >
                            Salvar
                          </button>
                        </div>
                      </form>
                    ) : isEditingCard ? (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const ok = await updateEntity('card', card.id, {
                            name: editCardDraft.name,
                            closing_day: Number(editCardDraft.closing_day) || card.closing_day,
                            due_day: Number(editCardDraft.due_day) || card.due_day,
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
                        <div className="grid grid-cols-3 gap-1.5">
                          <input
                            type="number"
                            min={1}
                            max={31}
                            value={editCardDraft.closing_day}
                            onChange={(e) => setEditCardDraft((d) => ({ ...d, closing_day: e.target.value }))}
                            title="Dia de fechamento"
                            className="px-2 py-1 rounded-lg bg-surface border border-border/70 text-[11.5px] font-mono text-text-primary"
                          />
                          <input
                            type="number"
                            min={1}
                            max={31}
                            value={editCardDraft.due_day}
                            onChange={(e) => setEditCardDraft((d) => ({ ...d, due_day: e.target.value }))}
                            title="Dia de vencimento"
                            className="px-2 py-1 rounded-lg bg-surface border border-border/70 text-[11.5px] font-mono text-text-primary"
                          />
                          <input
                            type="text"
                            value={editCardDraft.credit_limit}
                            onChange={(e) => setEditCardDraft((d) => ({ ...d, credit_limit: e.target.value }))}
                            title="Limite R$"
                            className="px-2 py-1 rounded-lg bg-surface border border-border/70 text-[11.5px] font-mono text-text-primary"
                          />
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
                            className="text-[11px] text-rose-500 hover:underline"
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
                              className="px-2.5 py-1 rounded-lg bg-medusa-primary text-[#1C2420] text-[11px] font-semibold"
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
                            className="px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-text-primary hover:border-medusa-primary font-medium"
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
                              className="px-2.5 py-1 rounded-lg bg-medusa-primary/15 border border-medusa-primary/40 text-text-primary font-semibold"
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
            exit={reduced ? undefined : { opacity: 0, y: -6 }}
            transition={transition}
            className="flex flex-col gap-4"
          >
            {/* ENTRADAS ADICIONAIS (SOMA DIRETO NA EQUAÇÃO VIVA) */}
            <section
              id="financas-extras"
              aria-label="Entradas adicionais"
              className="bg-surface rounded-2xl p-5 border border-emerald-500/35 shadow-calm space-y-3"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h2 className="text-[14.5px] font-semibold text-text-primary flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-emerald-500">add_circle</span>
                    Entradas adicionais · {formatYmLabel(selectedMonth)}
                  </h2>
                  <p className="text-[11px] text-text-muted">
                    Freela, 13º, reembolso, bônus ou venda — soma na hora no Saldo Real.
                  </p>
                </div>
                <span className="text-[12.5px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  +{formatBrl(equation.entradasExtras)}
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
                    reference_month: chosenDate.slice(0, 7),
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
                  placeholder="Ex.: Freela, Reembolso, Adiantamento, Bônus"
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
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-500 text-white text-[12px] font-semibold"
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
                    <div key={item.id} className="p-2.5 rounded-xl bg-surface-secondary/45 border border-border/50 text-[12px]">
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
                          <button type="submit" className="px-2.5 py-1 rounded-lg bg-emerald-500 text-white text-[11px] font-semibold">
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
                            <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                              +{formatBrl(item.amount)}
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
                              className="text-text-muted hover:text-rose-500 font-semibold"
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
              <section
                id="financas-fixos"
                aria-label="Contas fixas"
                className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[14.5px] font-semibold text-text-primary">Contas fixas</h2>
                    <p className="text-[11px] text-text-muted">Inativar preserva histórico; excluir apaga do banco.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-mono font-semibold text-text-primary">{formatBrl(equation.fixos)}</span>
                    <motion.button
                      type="button"
                      whileTap={tapScale}
                      onClick={() => setAddingFixed((v) => !v)}
                      className="px-2.5 py-1 rounded-xl bg-medusa-primary text-[#1C2420] text-[11.5px] font-semibold"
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
                          className="px-3.5 py-1.5 rounded-lg bg-medusa-primary text-[#1C2420] text-[11.5px] font-semibold"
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
                        b.is_active ? 'bg-surface-secondary/45 border-border/60' : 'bg-surface-secondary/20 border-border/40 opacity-60'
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
                              className="text-rose-500 hover:underline"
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
                                className="px-2.5 py-1 rounded-lg bg-medusa-primary text-[#1C2420] font-semibold"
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

              {/* GASTOS VARIÁVEIS (COM DATA SINCRONIZADA AO MÊS SELECIONADO) */}
              <section
                id="financas-variaveis"
                aria-label="Gastos variáveis"
                className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[14.5px] font-semibold text-text-primary">
                      Gastos variáveis · {formatYmLabel(selectedMonth)}
                    </h2>
                    <p className="text-[11px] text-text-muted">
                      A data acompanha automaticamente o mês selecionado e recalcula a Equação na hora.
                    </p>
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
                      reference_month: chosenDate.slice(0, 7),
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
                    className="px-3 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold"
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
                      <div key={v.id} className="p-2.5 rounded-xl bg-surface-secondary/45 border border-border/50 text-[12px]">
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
                              className="px-2.5 py-1 rounded-lg bg-medusa-primary text-[#1C2420] text-[11px] font-semibold"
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
                                <span className="px-1.5 py-0.5 rounded bg-medusa-primary/15 text-[9.5px] font-mono text-text-secondary">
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
                                className="text-text-muted hover:text-rose-500 font-semibold"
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
            exit={reduced ? undefined : { opacity: 0, y: -6 }}
            transition={transition}
          >
            <FinanceRealDecisionsPanel />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
