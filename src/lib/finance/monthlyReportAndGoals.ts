import { getTodayBrtIso } from '@/lib/dateBrt';
import { classifyTransactionCategory, isInternalOrNonConsumptionTx } from './categorizer';
import { clampDayInMonth, diffDaysIso } from './engine';
import type { CashSetting, FinanceBundle, FinanceGoal } from './types';

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const DUPLICATE_WINDOW_DAYS = 3;
const DIACRITICS = new RegExp('\\p{M}', 'gu');
const MERCHANT_SEPARATOR = new RegExp('[^\\p{L}\\p{N}]+', 'gu');

type SourceKind = 'settings' | 'extraIncome' | 'fixedBill' | 'variableExpense' | 'invoice' | 'debt' | 'pluggy';
interface Source {
  kind: SourceKind;
  id: string;
  label: string;
  cardId?: string;
  origin?: string;
}

interface ReportEntry {
  source: Source;
  date: string | null;
  category: string;
  direction: 'income' | 'expense';
  cents: number;
  planned: boolean;
  recorded: boolean;
  projected: boolean;
}

interface Charge {
  source: Source;
  date: string;
  cents: number;
  category: string | null | undefined;
}

type ChargeAlert =
  | { kind: 'possibleDuplicate'; charge: Charge; previous: Charge }
  | { kind: 'possibleFee'; charge: Charge };

function toCents(amount: unknown): number | null {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return null;
  const cents = Math.sign(amount) * Math.round((Math.abs(amount) + Number.EPSILON) * 100);
  return Number.isSafeInteger(cents) ? cents : null;
}

function dateInMonth(month: string, day: number): string | null {
  if (!MONTH.test(month) || !Number.isInteger(day) || day < 1 || day > 31) return null;
  const [year, monthNumber] = month.split('-').map(Number);
  return clampDayInMonth(year, monthNumber, day);
}

function isoDay(value: string | null | undefined): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  return dateInMonth(value.slice(0, 7), Number(value.slice(8))) === value ? value : null;
}

function paymentDay(value: string | null | undefined): string | null {
  const day = isoDay(value);
  if (day || !value || !isoDay(value.slice(0, 10)) || !/T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(value)) return day;
  const timestamp = new Date(value);
  return Number.isFinite(timestamp.getTime()) ? getTodayBrtIso(timestamp) : null;
}

function variableSource(expense: FinanceBundle['variableExpenses'][number]): Source {
  return { kind: 'variableExpense', id: expense.id, label: expense.name, origin: expense.source };
}

function sourceKey(source: Source): string {
  return `${source.kind}:${source.id}`;
}

function findChargeAlerts(bundle: FinanceBundle, month: string, asOf: string): ChargeAlert[] {
  const charges: Charge[] = [];
  const sandbox = new Set(bundle.pluggyConnections.filter((connection) => connection.is_sandbox).map((connection) => connection.item_id));
  const transactions = bundle.pluggyTransactions.filter((tx) =>
    !sandbox.has(tx.item_id) && tx.currency_code === 'BRL' && tx.tx_type === 'DEBIT'
    && !['PENDING', 'CANCELLED'].includes(tx.status?.toUpperCase() ?? '') && !isInternalOrNonConsumptionTx(tx));
  const importedCharges = new Set<string>();
  const merchantKey = (label: string) => label.normalize('NFD').replace(DIACRITICS, '').toLowerCase()
    .replace(MERCHANT_SEPARATOR, ' ').trim();

  for (const tx of transactions) {
    const date = isoDay(tx.tx_date);
    const cents = toCents(tx.amount);
    if (!date || date > asOf || !cents) continue;
    charges.push({
      source: { kind: 'pluggy', id: tx.transaction_id, label: tx.description, origin: tx.account_id },
      date, cents: Math.abs(cents), category: tx.category,
    });
    importedCharges.add(JSON.stringify([date, Math.abs(cents), merchantKey(tx.description)]));
  }
  for (const expense of bundle.variableExpenses) {
    const date = isoDay(expense.committed_date);
    const cents = toCents(expense.amount);
    if (!date || date > asOf || cents === null || cents <= 0) continue;
    const fingerprint = JSON.stringify([date, cents, merchantKey(expense.name)]);
    if (expense.source === 'pluggy' && importedCharges.has(fingerprint)) continue;
    charges.push({ source: variableSource(expense), date, cents, category: expense.category });
  }

  charges.sort((a, b) => a.date.localeCompare(b.date) || sourceKey(a.source).localeCompare(sourceKey(b.source)));
  const latestByCharge = new Map<string, Charge>();
  const seen = new Set<string>();
  const alerts: ChargeAlert[] = [];
  for (const charge of charges) {
    const id = sourceKey(charge.source);
    if (seen.has(id)) continue;
    seen.add(id);
    const merchant = merchantKey(charge.source.label);
    if (!merchant) continue;
    const key = JSON.stringify([charge.cents, merchant]);
    const previous = latestByCharge.get(key);
    latestByCharge.set(key, charge);
    if (!charge.date.startsWith(month)) continue;
    if (previous && diffDaysIso(previous.date, charge.date) <= DUPLICATE_WINDOW_DAYS) {
      alerts.push({ kind: 'possibleDuplicate', charge, previous });
    } else if (classifyTransactionCategory(charge.source.label, charge.category) === 'juros_multas') {
      alerts.push({ kind: 'possibleFee', charge });
    }
  }
  return alerts.reverse();
}

function sumEntries(entries: ReadonlyArray<ReportEntry>, field: 'planned' | 'recorded' | 'projected'): number | null {
  const included = entries.filter((entry) => entry[field]);
  return included.length ? included.reduce((sum, entry) => sum + entry.cents, 0) : null;
}

function groupCategories(entries: ReadonlyArray<ReportEntry>) {
  const groups = new Map<string, ReportEntry[]>();
  for (const entry of entries) {
    const key = JSON.stringify([entry.direction, entry.category]);
    const group = groups.get(key);
    if (group) group.push(entry);
    else groups.set(key, [entry]);
  }
  return Array.from(groups, ([id, sources]) => {
    const [{ category, direction }] = sources;
    const plannedCents = sumEntries(sources, 'planned');
    const recordedCents = sumEntries(sources, 'recorded');
    return {
      id, category, direction, sources, plannedCents, recordedCents,
      differenceCents: plannedCents !== null && recordedCents !== null ? recordedCents - plannedCents : null,
    };
  });
}

function goalProgress(goals: ReadonlyArray<FinanceGoal>, freeBalanceCents: number | null) {
  let remaining = freeBalanceCents === null ? null : Math.max(0, freeBalanceCents);
  return [...goals].sort((a, b) => (isoDay(a.target_date) ?? '9999-12-31').localeCompare(isoDay(b.target_date) ?? '9999-12-31')
    || a.id.localeCompare(b.id)).map((goal) => {
    const targetCents = toCents(goal.target_amount);
    const savedCents = toCents(goal.current_amount);
    const valid = targetCents !== null && targetCents > 0 && savedCents !== null && savedCents >= 0;
    const missingCents = valid ? Math.max(0, targetCents - savedCents) : null;
    const contributionCents = remaining !== null && missingCents !== null
      ? (goal.is_completed ? 0 : Math.min(remaining, missingCents)) : null;
    if (remaining !== null && contributionCents !== null) remaining -= contributionCents;
    return {
      id: goal.id, name: goal.name, targetDate: isoDay(goal.target_date), targetCents, savedCents, missingCents, contributionCents,
      recordedPercent: valid ? Math.min(100, savedCents / targetCents * 100) : null,
      projectedPercent: valid && contributionCents !== null
        ? Math.min(100, (savedCents + contributionCents) / targetCents * 100) : null,
    };
  });
}

/** Resume o plano cadastrado e os lançamentos conhecidos para o mês selecionado. */
export function buildMonthlyReportAndGoals(bundle: FinanceBundle | null, month: string, asOf: string) {
  if (!bundle || !MONTH.test(month) || !isoDay(asOf)) return null;

  const entries: ReportEntry[] = [];
  const gaps = new Map<string, Source>();
  const { settings } = bundle;
  const missingSetting = (field: CashSetting) => bundle.missingCashSettings?.includes(field);
  const markGap = (source: Source) => gaps.set(sourceKey(source), source);
  function add(entry: Omit<ReportEntry, 'cents'>, amount: unknown) {
    const cents = toCents(amount);
    if (cents === null || cents < 0) markGap(entry.source);
    else entries.push({ ...entry, cents });
  }

  const planned = { planned: true, recorded: false, projected: true };
  const recorded = { planned: false, recorded: true, projected: true };
  const salarySettings = [
    { id: 'salary_day_15', label: '1ª parcela do salário', day: settings.payday_1 },
    { id: 'salary_day_30', label: '2ª parcela do salário', day: settings.payday_2 },
    { id: 'monthly_premium_amount', label: 'Prêmio mensal', day: settings.payday_1 },
  ] as const;
  for (const { id, label, day } of salarySettings) {
    if (id === 'monthly_premium_amount' && settings[id] === undefined && !missingSetting(id)) continue;
    add({ ...planned, source: { kind: 'settings', id, label }, date: dateInMonth(month, day),
      direction: 'income', category: id === 'monthly_premium_amount' ? 'Prêmio' : 'Salário' },
    missingSetting(id) ? undefined : settings[id]);
  }
  if (settings.va_pass_through_mother === false) {
    add({ ...planned, source: { kind: 'settings', id: 'va_amount', label: 'Vale-alimentação disponível' },
      date: null, direction: 'income', category: 'Vale-alimentação' }, settings.va_amount);
  }
  if (!bundle.extraIncomes) markGap({ kind: 'extraIncome', id: 'extraIncomes', label: 'Entradas adicionais' });
  for (const income of bundle.extraIncomes ?? []) {
    if ((income.reference_month || income.received_date?.slice(0, 7)) !== month) continue;
    const source = { kind: 'extraIncome', id: income.id, label: income.name } as const;
    const date = isoDay(income.received_date);
    if (!date) markGap(source);
    add({ ...(date && date <= asOf ? recorded : planned), source, date,
      direction: 'income', category: income.category || 'Entradas adicionais' }, income.amount);
  }
  for (const bill of bundle.fixedBills) {
    if (!bill.is_active) continue;
    add({ ...planned, source: { kind: 'fixedBill', id: bill.id, label: bill.name }, date: dateInMonth(month, bill.due_day),
      direction: 'expense', category: bill.category || 'Contas fixas' }, bill.amount);
  }
  for (const expense of bundle.variableExpenses) {
    if ((expense.reference_month || expense.committed_date?.slice(0, 7)) !== month) continue;
    const source = variableSource(expense);
    const date = isoDay(expense.committed_date);
    if (!date) markGap(source);
    add({ ...(date && date <= asOf ? recorded : planned), source, date,
      direction: 'expense', category: expense.category || 'Gastos variáveis' }, expense.amount);
  }

  const cards = new Map(bundle.creditCards.map((card) => [card.id, card]));
  const invoicedCards = new Set<string>();
  for (const invoice of bundle.invoices) {
    const inPlan = invoice.reference_month === month;
    if (inPlan) invoicedCards.add(invoice.card_id);
    const card = cards.get(invoice.card_id);
    const source = { kind: 'invoice', id: invoice.id, label: card ? `Fatura ${card.name}` : 'Fatura de cartão', cardId: invoice.card_id } as const;
    const paid = invoice.status === 'paga';
    const paidOn = paid ? paymentDay(invoice.paid_at) : null;
    const paidThisMonth = !!paidOn?.startsWith(month) && paidOn <= asOf;
    if (!inPlan && !paidThisMonth) continue;
    if (inPlan && paid && (!paidOn || paidOn > asOf)) markGap(source);
    const dueOn = isoDay(invoice.due_date) ?? (card ? dateInMonth(month, card.due_day) : null);
    // Uma fatura do mês paga em outro mês permanece no plano, sem repetir a saída de caixa.
    if (inPlan) add({ ...planned, projected: !paid, source, date: dueOn, direction: 'expense',
      category: 'Faturas de cartão' }, invoice.amount);
    if (paidThisMonth) add({ ...recorded, source, date: paidOn, direction: 'expense',
      category: 'Faturas de cartão' }, invoice.amount);
  }
  for (const card of bundle.creditCards) {
    if (card.is_active && !invoicedCards.has(card.id)) {
      markGap({ kind: 'invoice', id: card.id, label: `Fatura ${card.name}`, cardId: card.id });
    }
  }
  for (const debt of bundle.debts) {
    if (debt.is_paid_off || debt.paid_installments >= debt.total_installments) continue;
    const source = { kind: 'debt', id: debt.id, label: debt.name } as const;
    const remaining = debt.total_amount - debt.paid_installments * debt.monthly_installment;
    add({ ...planned, source, date: dateInMonth(month, debt.due_day), direction: 'expense',
      category: 'Parcelas de dívidas' }, Math.min(debt.monthly_installment, remaining));
  }

  const incomes = entries.filter((entry) => entry.direction === 'income');
  const expenses = entries.filter((entry) => entry.direction === 'expense');
  const projectedIncome = sumEntries(incomes, 'projected') ?? 0;
  const projectedExpense = sumEntries(expenses, 'projected') ?? 0;
  const incomeCommitmentPercent = !gaps.size && projectedIncome > 0 ? projectedExpense / projectedIncome * 100 : null;
  const openingCents = settings.include_current_balance_in_equation !== false && settings.balance_anchor_month === month
    && !missingSetting('current_balance') && !missingSetting('balance_anchor_month') ? toCents(settings.current_balance) : null;
  const projectedBalanceCents = openingCents !== null && !gaps.size ? openingCents + projectedIncome - projectedExpense : null;

  return {
    month, entries, categories: groupCategories(entries), gaps: Array.from(gaps.values()),
    income: { plannedCents: sumEntries(incomes, 'planned'), recordedCents: sumEntries(incomes, 'recorded') },
    expenses: { plannedCents: sumEntries(expenses, 'planned'), recordedCents: sumEntries(expenses, 'recorded') },
    incomeCommitmentPercent, projectedBalanceCents,
    openingBalance: openingCents === null ? null : {
      source: { kind: 'settings' as const, id: 'current_balance', label: 'Saldo de virada cadastrado' },
      date: `${month}-01`, cents: openingCents,
    },
    goals: goalProgress(bundle.goals, projectedBalanceCents),
    alerts: findChargeAlerts(bundle, month, asOf),
  };
}
