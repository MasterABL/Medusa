import { getTodayBrtIso } from '@/lib/dateBrt';
import { addMonthsYm, clampDayInMonth, computeInvoiceCycleProgress } from './engine';
import type { CashSetting, FinanceBundle } from './types';

type SourceKind = 'settings' | 'extraIncome' | 'fixedBill' | 'variableExpense' | 'invoice' | 'debt' | 'simulation';
interface Source {
  kind: SourceKind;
  id: string;
  label: string;
}

interface CashEntry {
  date: string;
  cents: number;
  source: Source;
}

interface DataGap extends Source {
  month: string;
  field: 'balance' | 'amount' | 'date' | 'invoice' | 'records';
}

interface Shortfall {
  date: string;
  missingCents: number;
}

export const MAX_SIMULATED_INSTALLMENTS = 120;
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
type CardOffer = { cardId: string; total: number; installments: number };
type CardSchedule =
  | { status: 'unavailable'; reason: 'card' | 'terms' | 'cycle' }
  | { status: 'ready'; totalCents: number; payments: CashEntry[] };

function toCents(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const cents = Math.sign(value) * Math.round((Math.abs(value) + Number.EPSILON) * 100);
  return Number.isSafeInteger(cents) ? cents : null;
}

function scheduledDate(month: string, day: unknown): string | null {
  if (!MONTH_PATTERN.test(month) || typeof day !== 'number' || !Number.isInteger(day) || day < 1 || day > 31) return null;
  const [year, monthNumber] = month.split('-').map(Number);
  return clampDayInMonth(year, monthNumber, day);
}

function validDate(value: string | null | undefined): value is string {
  return typeof value === 'string' && value.length === 10
    && scheduledDate(value.slice(0, 7), Number(value.slice(8))) === value;
}

function paidDate(value: string | null | undefined): string | null {
  if (validDate(value)) return value;
  if (!value || !/(?:Z|[+-]\d{2}:\d{2})$/i.test(value)) return null;
  const instant = new Date(value);
  return Number.isFinite(instant.getTime()) ? getTodayBrtIso(instant) : null;
}

function scheduleCard(bundle: FinanceBundle | null, offer: CardOffer, today: string): CardSchedule {
  const card = bundle?.creditCards.find((item) => item.id === offer.cardId && item.is_active);
  if (!bundle || !card) return { status: 'unavailable', reason: 'card' };

  const totalCents = toCents(offer.total);
  const { installments } = offer;
  if (totalCents === null || totalCents < installments || !Number.isInteger(installments)
    || installments < 2 || installments > MAX_SIMULATED_INSTALLMENTS) {
    return { status: 'unavailable', reason: 'terms' };
  }

  const currentMonth = today.slice(0, 7);
  const invoices = new Map(bundle.invoices.filter((invoice) => invoice.card_id === card.id)
    .map((invoice) => [invoice.reference_month, invoice]));
  const cycleConfigured = scheduledDate(currentMonth, card.closing_day) && scheduledDate(currentMonth, card.due_day);
  const installmentCents = Math.floor(totalCents / installments);
  const remainder = totalCents % installments;
  const payments: CashEntry[] = [];

  for (let offset = 0; offset < installments + 3 && payments.length < installments; offset += 1) {
    const month = addMonthsYm(currentMonth, offset);
    const invoice = invoices.get(month);
    const cycle = cycleConfigured ? computeInvoiceCycleProgress(card.closing_day, card.due_day, month, today) : null;
    const recordedDue = validDate(invoice?.due_date);
    const due = recordedDue ? invoice.due_date : cycle?.dueDate;

    if (!payments.length) {
      if ((due && due <= today) || (invoice && invoice.status !== 'aberta')) continue;
      const closing = validDate(invoice?.closing_date) ? invoice.closing_date : cycle?.closingDate;
      if (!closing) return { status: 'unavailable', reason: 'cycle' };
      // Compras no dia do fechamento são projetadas no ciclo seguinte.
      if (closing <= today) continue;
      if (!due || closing >= due) return { status: 'unavailable', reason: 'cycle' };
    }

    const previous = payments[payments.length - 1];
    if (!due || (previous && due <= previous.date)) return { status: 'unavailable', reason: 'cycle' };
    const index = payments.length;
    payments.push({
      date: due,
      cents: -(installmentCents + (index < remainder ? 1 : 0)),
      source: {
        kind: 'simulation',
        id: recordedDue ? invoice.id : card.id,
        label: `${card.name} · parcela ${index + 1}/${installments} · ${recordedDue ? 'fatura cadastrada' : 'ciclo do cartão'}`,
      },
    });
  }

  return payments.length === installments
    ? { status: 'ready', totalCents, payments }
    : { status: 'unavailable', reason: 'cycle' };
}

function readCommitments(bundle: FinanceBundle, months: string[], today: string) {
  const entries: CashEntry[] = [];
  const gaps: DataGap[] = [];
  const cards = new Map(bundle.creditCards.map((card) => [card.id, card]));
  const invoiceMonths = new Set(bundle.invoices.map((invoice) => `${invoice.card_id}:${invoice.reference_month}`));

  function add(month: string, date: string | null, amount: unknown, sign: 1 | -1, source: Source) {
    if (!months.includes(month)) return;
    const cents = toCents(amount);
    if (cents === null || cents < 0) gaps.push({ ...source, month, field: 'amount' });
    else if (cents && !date) gaps.push({ ...source, month, field: 'date' });
    else if (cents && date) entries.push({ date, cents: sign * cents, source });
  }

  const { settings } = bundle;
  const income = (key: 'salary_day_15' | 'salary_day_30' | 'monthly_premium_amount') =>
    bundle.missingCashSettings?.includes(key) ? undefined : settings[key];
  for (let offset = 0; offset < months.length; offset += 1) {
    const month = months[offset];
    add(month, scheduledDate(month, settings.payday_1), income('salary_day_15'), 1,
      { kind: 'settings', id: 'salary_day_15', label: '1ª parcela do salário' });
    add(month, scheduledDate(month, settings.payday_2), income('salary_day_30'), 1,
      { kind: 'settings', id: 'salary_day_30', label: '2ª parcela do salário' });
    if (settings.monthly_premium_amount !== undefined || bundle.missingCashSettings?.includes('monthly_premium_amount')) {
      add(month, scheduledDate(month, settings.payday_1), income('monthly_premium_amount'), 1,
        { kind: 'settings', id: 'monthly_premium_amount', label: 'Prêmio mensal' });
    }
    for (const bill of bundle.fixedBills) {
      if (bill.is_active) add(month, scheduledDate(month, bill.due_day), bill.amount, -1,
        { kind: 'fixedBill', id: bill.id, label: bill.name });
    }
    for (const debt of bundle.debts) {
      const paidCount = debt.paid_installments + offset;
      if (debt.is_paid_off || paidCount >= debt.total_installments) continue;
      const source = { kind: 'debt', id: debt.id, label: debt.name } as const;
      const total = toCents(debt.total_amount);
      const installment = toCents(debt.monthly_installment);
      if (total === null || total <= 0 || installment === null || installment <= 0
        || !Number.isInteger(debt.paid_installments) || debt.paid_installments < 0
        || !Number.isInteger(debt.total_installments)) {
        gaps.push({ ...source, month, field: 'amount' });
        continue;
      }
      const remaining = total - paidCount * installment;
      if (remaining > 0) add(month, scheduledDate(month, debt.due_day), Math.min(installment, remaining) / 100, -1, source);
    }
    if (!bundle.extraIncomes) {
      gaps.push({ kind: 'extraIncome', id: 'extraIncomes', label: 'Entradas adicionais', month, field: 'records' });
    }
    for (const card of bundle.creditCards) {
      if (card.is_active && !invoiceMonths.has(`${card.id}:${month}`)) {
        gaps.push({ kind: 'invoice', id: card.id, label: `Fatura ${card.name}`, month, field: 'invoice' });
      }
    }
  }

  for (const income of bundle.extraIncomes ?? []) {
    const date = validDate(income.received_date) ? income.received_date : null;
    add(date?.slice(0, 7) ?? income.reference_month, date, income.amount, 1,
      { kind: 'extraIncome', id: income.id, label: income.name });
  }
  for (const expense of bundle.variableExpenses) {
    const date = validDate(expense.committed_date) ? expense.committed_date : null;
    add(date?.slice(0, 7) ?? expense.reference_month, date, expense.amount, -1,
      { kind: 'variableExpense', id: expense.id, label: expense.name });
  }
  for (const invoice of bundle.invoices) {
    const card = cards.get(invoice.card_id);
    const source = { kind: 'invoice', id: invoice.id, label: `Fatura ${card?.name ?? 'de cartão'}` } as const;
    const recordedDate = invoice.status === 'paga' ? paidDate(invoice.paid_at)
      : validDate(invoice.due_date) ? invoice.due_date : scheduledDate(invoice.reference_month, card?.due_day);
    // Faturas vencidas que seguem em aberto entram no início da projeção.
    const date = recordedDate && invoice.status !== 'paga' && recordedDate < `${months[0]}-01` ? today : recordedDate;
    add(date?.slice(0, 7) ?? invoice.reference_month, date, invoice.amount, -1, source);
  }
  return { entries, gaps };
}

function projectMonth(opening: number | null, entries: CashEntry[], firstDay: string) {
  if (opening === null) return { closing: null, shortfall: null };
  const daily = new Map<string, number>([[firstDay, 0]]);
  for (const { date, cents } of entries) daily.set(date, (daily.get(date) ?? 0) + cents);

  let closing = opening;
  let shortfall: Shortfall | null = null;
  for (const [date, cents] of Array.from(daily).sort(([a], [b]) => a.localeCompare(b))) {
    closing += cents;
    if (!shortfall && date >= firstDay && closing < 0) shortfall = { date, missingCents: -closing };
  }
  return { closing, shortfall };
}

/** Projeta o caixa diário a partir da virada cadastrada, com entradas e saídas conhecidas. */
export function simulateCashDecision(input: {
  bundle: FinanceBundle | null;
  now: Date;
  pixAmount?: number;
  cardOffer?: CardOffer;
}) {
  const { bundle, cardOffer, pixAmount } = input;
  const today = getTodayBrtIso(input.now);
  const months = Array.from({ length: 4 }, (_, offset) => addMonthsYm(today.slice(0, 7), offset));
  const { entries, gaps } = bundle ? readCommitments(bundle, months, today) : { entries: [], gaps: [] };
  const settings = bundle?.settings;
  const anchor = settings?.balance_anchor_month;
  const openingKeys: CashSetting[] = ['current_balance', 'balance_anchor_month'];
  const missingOpening = openingKeys.some((key) => bundle?.missingCashSettings?.includes(key));
  const openingCents = missingOpening ? null : toCents(settings?.current_balance);
  const openingBalance: CashEntry | null = anchor && months.includes(anchor) && openingCents !== null
    && settings?.include_current_balance_in_equation !== false ? {
      date: `${anchor}-01`, cents: openingCents,
      source: { kind: 'settings', id: 'current_balance', label: 'Saldo de virada cadastrado' },
    } : null;

  const amountCents = toCents(pixAmount);
  const pixPayment: CashEntry | null = amountCents !== null && amountCents > 0 ? {
    date: today, cents: -amountCents, source: { kind: 'simulation', id: 'pix', label: 'Pix informado' },
  } : null;
  const card = cardOffer ? scheduleCard(bundle, cardOffer, today) : null;
  const cardPayments = card?.status === 'ready' ? card.payments : [];
  let balance: number | null = null;
  let pixImpact = 0;
  let cardImpact = 0;
  let partial = false;

  const projections = months.map((month) => {
    if (openingBalance?.date === `${month}-01`) {
      balance = openingBalance.cents;
      partial = false;
    }
    if (balance === null) {
      gaps.push({ kind: 'settings', id: 'current_balance', label: 'Saldo de virada', month, field: 'balance' });
    }
    partial ||= gaps.some((gap) => gap.month === month);

    const firstDay = month === months[0] ? today : `${month}-01`;
    const monthlyEntries = entries.filter((entry) => entry.date.startsWith(month)).sort((a, b) => a.date.localeCompare(b.date));
    const pixEntries = pixPayment?.date.startsWith(month) ? [pixPayment] : [];
    const cardEntries = cardPayments.filter((payment) => payment.date.startsWith(month));
    const before = projectMonth(balance, monthlyEntries, firstDay);
    const pix = projectMonth(balance === null ? null : balance + pixImpact, [...monthlyEntries, ...pixEntries], firstDay);
    const afterCard = projectMonth(balance === null ? null : balance + cardImpact, [...monthlyEntries, ...cardEntries], firstDay);

    balance = before.closing;
    pixImpact += pixEntries.reduce((total, entry) => total + entry.cents, 0);
    cardImpact += cardEntries.reduce((total, entry) => total + entry.cents, 0);

    return {
      month, partial,
      beforeCents: before.closing,
      pixCents: pixPayment ? pix.closing : null,
      cardCents: card?.status === 'ready' ? afterCard.closing : null,
      entries: monthlyEntries,
      shortfalls: {
        before: before.shortfall,
        pix: pixPayment ? pix.shortfall : null,
        card: card?.status === 'ready' ? afterCard.shortfall : null,
      },
    };
  });

  return { today, openingBalance, pixPayment, card, gaps, months: projections };
}
