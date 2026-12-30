import { describe, expect, it } from 'vitest';
import { buildMonthlyReportAndGoals } from '../monthlyReportAndGoals';
import type { FinanceBundle, FinanceGoal, FinanceInvoice, FinanceVariableExpense } from '../types';

const month = '2027-01';
const today = '2027-01-20';

function makeBundle(): FinanceBundle {
  return {
    settings: {
      owner_key: 'test', current_balance: 100, balance_anchor_month: month,
      salary_day_15: 300, salary_day_30: 200, payday_1: 15, payday_2: 30,
      plan_2027_monthly_commitment: 0, plan_2027_start_month: month,
      smartfit_status: '', tim_status: '', tim_notes: '', clt_confirmed: false,
    },
    extraIncomes: [], fixedBills: [], variableExpenses: [], creditCards: [], invoices: [],
    debts: [], goals: [], pluggyConnections: [], pluggyAccounts: [], pluggyTransactions: [],
  };
}

function expense(id: string, date: string, patch: Partial<FinanceVariableExpense> = {}): FinanceVariableExpense {
  return {
    id, name: 'Café da Praça', amount: 10.03, category: 'alimentação', committed_date: date,
    reference_month: date.slice(0, 7), source: 'manual', notes: '', ...patch,
  };
}

function goal(id: string, patch: Partial<FinanceGoal> = {}): FinanceGoal {
  return {
    id, name: id, target_amount: 1000, current_amount: 100, target_date: null, is_completed: false, notes: '', ...patch,
  };
}

const card = {
  id: 'a', slug: 'a', name: 'Cartão A', brand_color: '', closing_day: 10, due_day: 25,
  credit_limit: 9000, is_active: true,
};
const invoice: FinanceInvoice = {
  id: 'jan', card_id: card.id, reference_month: month, amount: 30,
  closing_date: '2027-01-10', due_date: '2027-01-25', status: 'paga', paid_at: '2027-01-15T12:00:00Z', notes: '',
};

describe('buildMonthlyReportAndGoals', () => {
  it('separa valores planejados e realizados por categoria e mantém a origem de cada lançamento', () => {
    const bundle = makeBundle();
    bundle.settings.monthly_premium_amount = 10;
    bundle.settings.va_amount = 230;
    bundle.settings.va_pass_through_mother = true;
    const bill = { id: 'rent', name: 'Aluguel', amount: 200, category: 'moradia', is_active: true, due_day: 8, notes: '' };
    bundle.fixedBills = [bill, { ...bill, id: 'old', is_active: false }];
    bundle.variableExpenses = [expense('var', '2027-01-03'), expense('future', '2027-01-25', { amount: 15.02 }),
      expense('other', '2026-12-31', { amount: 999 })];
    bundle.extraIncomes = [{ id: 'extra', name: 'Venda', amount: 20.01, received_date: '2027-01-12',
      reference_month: month, category: 'vendas', notes: '' }];
    bundle.creditCards = [card];
    bundle.invoices = [invoice];
    bundle.debts = [{ id: 'debt', name: 'Acordo', total_amount: 55, monthly_installment: 30,
      total_installments: 2, paid_installments: 1, due_day: 20, is_paid_off: false, notes: '' }];
    const before = structuredClone(bundle);

    const report = buildMonthlyReportAndGoals(bundle, month, today)!;

    expect(report.income).toEqual({ plannedCents: 51000, recordedCents: 2001 });
    expect(report.expenses).toEqual({ plannedCents: 27002, recordedCents: 4003 });
    expect(report.incomeCommitmentPercent).toBeCloseTo(28005 / 53001 * 100);
    expect(report.projectedBalanceCents).toBe(34996);
    expect(report.openingBalance).toMatchObject({ cents: 10000, source: { id: 'current_balance' } });
    expect(report.categories).toEqual(expect.arrayContaining([
      expect.objectContaining({ category: 'moradia', plannedCents: 20000, recordedCents: null }),
      expect.objectContaining({ category: 'alimentação', plannedCents: 1502, recordedCents: 1003, differenceCents: -499 }),
      expect.objectContaining({ category: 'Faturas de cartão', plannedCents: 3000, recordedCents: 3000, differenceCents: 0 }),
    ]));
    expect(report.entries.filter(({ source }) => source.id === 'jan')).toMatchObject([
      { date: '2027-01-25', projected: false, source: { id: 'jan', cardId: 'a', label: 'Fatura Cartão A' } },
      { date: '2027-01-15', projected: true, source: { id: 'jan', cardId: 'a' } },
    ]);
    expect(report.entries).not.toContainEqual(expect.objectContaining({ source: expect.objectContaining({ id: 'va_amount' }) }));
    expect(report.goals).toEqual([]);
    expect(report.gaps).toEqual([]);
    expect(buildMonthlyReportAndGoals(bundle, month, today)).toEqual(report);
    expect(bundle).toEqual(before);
  });

  it('atribui faturas ao mês de referência no plano e à data BRT do pagamento no realizado', () => {
    const bundle = makeBundle();
    bundle.creditCards = [card];
    bundle.invoices = [
      { ...invoice, id: 'dec', reference_month: '2026-12', amount: 50, paid_at: '2027-01-04T01:00:00Z' },
      { ...invoice, id: 'feb', reference_month: '2027-02', amount: 10, paid_at: '2027-01-15' },
      { ...invoice, paid_at: '2027-02-01T02:00:00Z' },
    ];

    const report = buildMonthlyReportAndGoals(bundle, month, '2027-02-15')!;
    expect(report.expenses).toEqual({ plannedCents: 3000, recordedCents: 9000 });
    expect(report.projectedBalanceCents).toBe(51000);
    expect(report.entries.find(({ source }) => source.id === 'dec')).toMatchObject({ date: '2027-01-03' });
    expect(report.entries.find(({ source, recorded }) => source.id === 'jan' && recorded)).toMatchObject({ date: '2027-01-31' });
    expect(buildMonthlyReportAndGoals(bundle, '2027-02', '2027-02-15')).toMatchObject({
      expenses: { plannedCents: 1000, recordedCents: null }, projectedBalanceCents: null, openingBalance: null,
    });
  });

  it('inclui fatura aberta no compromisso, sem lançá-la como pagamento', () => {
    const bundle = makeBundle();
    bundle.creditCards = [card];
    bundle.invoices = [{ ...invoice, status: 'aberta', due_date: null, paid_at: null }];
    const report = buildMonthlyReportAndGoals(bundle, month, today)!;
    expect(report.expenses).toEqual({ plannedCents: 3000, recordedCents: null });
    expect(report.projectedBalanceCents).toBe(57000);
    expect(report.entries.find(({ source }) => source.id === invoice.id)).toMatchObject({ date: '2027-01-25' });
  });

  it('sinaliza possíveis duplicidades por descrição e valor em até três dias, inclusive na virada', () => {
    const bundle = makeBundle();
    bundle.variableExpenses = [
      expense('old', '2026-12-31'), expense('match', '2027-01-03', { name: '  CAFE   DA PRAÇA! ' }),
      expense('amount', '2027-01-04', { amount: 10.04 }), expense('merchant', '2027-01-04', { name: 'Outro café' }),
      expense('outside', '2027-01-07'), expense('bad-date', '2027-01-32'),
      expense('future', '2027-01-21'), expense('future2', '2027-01-22'),
      expense('match', '2027-01-03'),
    ];
    const report = buildMonthlyReportAndGoals(bundle, month, today)!;
    expect(report.alerts).toHaveLength(1);
    expect(report.alerts[0]).toMatchObject({
      kind: 'possibleDuplicate', charge: { cents: 1003, date: '2027-01-03', source: { id: 'match' } },
      previous: { date: '2026-12-31', source: { id: 'old' } },
    });
  });

  it('sinaliza encargos e possíveis duplicidades no Open Finance sem somar o extrato às faturas', () => {
    const bundle = makeBundle();
    const tx = {
      transaction_id: 'one', account_id: 'account', item_id: 'item', description: 'Café da Praça',
      amount: -10.03, tx_date: '2027-01-10', tx_type: 'DEBIT', status: 'POSTED', currency_code: 'BRL',
    };
    bundle.variableExpenses = [expense('mirror', '2027-01-10', { source: 'pluggy' })];
    bundle.pluggyTransactions = [
      tx, { ...tx, transaction_id: 'two', tx_date: '2027-01-11' },
      { ...tx, transaction_id: 'fee', description: 'Juros de mora', amount: -2 },
      { ...tx, transaction_id: 'pending', status: 'PENDING' },
      { ...tx, transaction_id: 'credit', tx_type: 'CREDIT' },
      { ...tx, transaction_id: 'usd', currency_code: 'USD' },
      { ...tx, transaction_id: 'sandbox', item_id: 'sandbox' },
      { ...tx, transaction_id: 'payment', description: 'Pagamento de fatura', category: 'credit card payment' },
    ];
    bundle.pluggyConnections = [{ item_id: 'sandbox', connector_name: 'Teste', is_sandbox: true, status: 'UPDATED' }];
    const report = buildMonthlyReportAndGoals(bundle, month, today)!;
    expect(report.alerts).toMatchObject([
      { kind: 'possibleDuplicate', charge: { source: { kind: 'pluggy', id: 'two' } }, previous: { source: { id: 'one' } } },
      { kind: 'possibleFee', charge: { source: { id: 'fee' } } },
    ]);
    expect(report.expenses.recordedCents).toBe(1003);
  });

  it('distribui a sobra conhecida por data da meta sem contar o mesmo saldo duas vezes', () => {
    const bundle = makeBundle();
    bundle.goals = [
      goal('second', { target_amount: 800, current_amount: 200 }),
      goal('first', { target_amount: 300, current_amount: 150, target_date: '2027-03-01' }),
      goal('done', { target_amount: 100, current_amount: 100, target_date: '2027-02-01', is_completed: true }),
      goal('invalid', { target_amount: 0 }),
    ];
    const report = buildMonthlyReportAndGoals(bundle, month, today)!;
    expect(report.projectedBalanceCents).toBe(60000);
    expect(report.goals).toMatchObject([
      { id: 'done', recordedPercent: 100, contributionCents: 0, projectedPercent: 100 },
      { id: 'first', recordedPercent: 50, contributionCents: 15000, projectedPercent: 100 },
      { id: 'invalid', recordedPercent: null, contributionCents: null, projectedPercent: null },
      { id: 'second', recordedPercent: 25, missingCents: 60000, contributionCents: 45000, projectedPercent: 81.25 },
    ]);
    expect(bundle.goals[0].current_amount).toBe(200);
  });

  it('preserva o progresso registrado quando o saldo projetado é negativo', () => {
    const bundle = makeBundle();
    bundle.goals = [goal('g')];
    bundle.variableExpenses = [expense('large', '2027-01-03', { amount: 700 })];
    const report = buildMonthlyReportAndGoals(bundle, month, today)!;
    expect(report.projectedBalanceCents).toBe(-10000);
    expect(report.incomeCommitmentPercent).toBe(140);
    expect(report.goals[0]).toMatchObject({ recordedPercent: 10, projectedPercent: 10, contributionCents: 0 });
  });

  it('mantém lacunas e configurações ausentes sem gerar saldo ou metas', () => {
    const bundle = makeBundle();
    bundle.settings.monthly_premium_amount = 150;
    bundle.missingCashSettings = ['salary_day_15', 'current_balance', 'monthly_premium_amount'];
    bundle.extraIncomes = undefined;
    bundle.creditCards = [card];
    bundle.goals = [goal('g')];
    const report = buildMonthlyReportAndGoals(bundle, month, today)!;
    expect(report).toMatchObject({
      openingBalance: null, projectedBalanceCents: null, incomeCommitmentPercent: null,
      income: { plannedCents: 20000, recordedCents: null },
      goals: [{ recordedPercent: 10, projectedPercent: null, contributionCents: null }],
    });
    expect(report.gaps.map(({ id }) => id)).toEqual(['salary_day_15', 'monthly_premium_amount', 'extraIncomes', 'a']);
    expect(buildMonthlyReportAndGoals(null, month, today)).toBeNull();
    expect(buildMonthlyReportAndGoals(bundle, '2027-13', today)).toBeNull();
    expect(buildMonthlyReportAndGoals(bundle, month, '2027-02-30')).toBeNull();
  });

  it('distingue saldo zero cadastrado de saldo de virada ausente e data de pagamento inválida', () => {
    const bundle = makeBundle();
    bundle.settings.current_balance = 0;
    bundle.goals = [goal('g')];
    expect(buildMonthlyReportAndGoals(bundle, month, today)).toMatchObject({
      openingBalance: { cents: 0 }, projectedBalanceCents: 50000,
    });
    bundle.settings.include_current_balance_in_equation = false;
    expect(buildMonthlyReportAndGoals(bundle, month, today)?.projectedBalanceCents).toBeNull();
    bundle.settings.include_current_balance_in_equation = true;
    bundle.invoices = [{ ...invoice, paid_at: null }];
    const report = buildMonthlyReportAndGoals(bundle, month, today)!;
    expect(report.gaps).toMatchObject([{ id: 'jan' }]);
    expect(report.expenses).toEqual({ plannedCents: 3000, recordedCents: null });
    expect(report.projectedBalanceCents).toBeNull();
  });
});
