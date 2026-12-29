import { describe, expect, it } from 'vitest';
import { simulateCashDecision } from '../decisionSimulator';
import type { FinanceBundle, FinanceCreditCard, FinanceInvoice } from '../types';

function makeBundle(): FinanceBundle {
  return {
    settings: {
      owner_key: 'test',
      current_balance: 500,
      balance_anchor_month: '2027-01',
      salary_day_15: 100,
      salary_day_30: 200,
      payday_1: 15,
      payday_2: 30,
      plan_2027_monthly_commitment: 0,
      plan_2027_start_month: '2027-01',
      smartfit_status: '',
      tim_status: '',
      tim_notes: '',
      clt_confirmed: false,
    },
    extraIncomes: [],
    fixedBills: [],
    variableExpenses: [],
    creditCards: [],
    invoices: [],
    debts: [],
    goals: [],
    pluggyConnections: [],
    pluggyAccounts: [],
    pluggyTransactions: [],
  };
}

const jan10 = new Date('2027-01-10T15:00:00Z');
const activeCard: FinanceCreditCard = {
  id: 'card-a', slug: 'a', name: 'Cartão A', brand_color: '',
  closing_day: 10, due_day: 25, credit_limit: 1000, is_active: true,
};
const janInvoice: FinanceInvoice = {
  id: 'invoice-jan', card_id: activeCard.id, reference_month: '2027-01',
  amount: 60, closing_date: '2027-01-12', due_date: '2027-01-27', status: 'aberta', notes: '',
};
const offer = { cardId: activeCard.id, total: 120.02, installments: 3 };

describe('simulateCashDecision', () => {
  it('desconta o Pix hoje e carrega seu impacto e o fluxo conhecido por quatro meses', () => {
    const bundle = makeBundle();
    const snapshot = structuredClone(bundle);
    const result = simulateCashDecision({ bundle, now: jan10, pixAmount: 150.25 });

    expect(result.months.map((m) => [m.month, m.beforeCents, m.pixCents])).toEqual([
      ['2027-01', 80000, 64975], ['2027-02', 110000, 94975],
      ['2027-03', 140000, 124975], ['2027-04', 170000, 154975],
    ]);
    expect(result.openingBalance).toMatchObject({ date: '2027-01-01', cents: 50000, source: { id: 'current_balance' } });
    expect(result.pixPayment).toMatchObject({ date: '2027-01-10', cents: -15025, source: { kind: 'simulation', id: 'pix' } });
    expect(result.months.every((m) => !m.partial)).toBe(true);
    expect(bundle).toEqual(snapshot);
    expect(simulateCashDecision({ bundle, now: jan10, pixAmount: 150.25 })).toEqual(result);
  });

  it('compara o total com juros informado e distribui centavos nas datas da fatura e do cartão', () => {
    const bundle = makeBundle();
    bundle.creditCards = [activeCard];
    bundle.invoices = [janInvoice];
    const result = simulateCashDecision({ bundle, now: jan10, pixAmount: 100, cardOffer: offer });

    expect(result.card).toMatchObject({
      status: 'ready', totalCents: 12002,
      payments: [
        { date: '2027-01-27', cents: -4001, source: { id: janInvoice.id } },
        { date: '2027-02-25', cents: -4001, source: { id: activeCard.id } },
        { date: '2027-03-25', cents: -4000, source: { id: activeCard.id } },
      ],
    });
    expect(result.months.map((m) => [m.beforeCents, m.pixCents, m.cardCents])).toEqual([
      [74000, 64000, 69999], [104000, 94000, 95998], [134000, 124000, 121998], [164000, 154000, 151998],
    ]);
    expect(result.months[0].entries).toContainEqual(expect.objectContaining({
      date: '2027-01-27', cents: -6000, source: expect.objectContaining({ kind: 'invoice', id: janInvoice.id }),
    }));
  });

  it('leva compras no dia do fechamento à próxima fatura, sem juros e com parcelas além do horizonte', () => {
    const bundle = makeBundle();
    bundle.creditCards = [activeCard];
    const result = simulateCashDecision({
      bundle, now: jan10, pixAmount: 100, cardOffer: { ...offer, total: 100, installments: 5 },
    });

    expect(result.card).toMatchObject({
      status: 'ready', totalCents: 10000,
      payments: ['02', '03', '04', '05', '06'].map((month) => ({ date: `2027-${month}-25`, cents: -2000 })),
    });
    expect(result.months[0].cardCents).toBe(result.months[0].beforeCents);
    expect(result.months[3].cardCents).toBe(164000);
  });

  it('resolve o fechamento no mês anterior ao vencimento e limita o dia em fevereiro', () => {
    const bundle = makeBundle();
    bundle.creditCards = [{ ...activeCard, closing_day: 30, due_day: 5 }];
    const result = simulateCashDecision({
      bundle, now: new Date('2027-01-15T12:00:00Z'), cardOffer: offer,
    });
    expect(result.card).toMatchObject({ status: 'ready', payments: [
      { date: '2027-02-05' }, { date: '2027-03-05' }, { date: '2027-04-05' },
    ] });
    expect(result.months[1].entries).toContainEqual(expect.objectContaining({ date: '2027-02-28', cents: 20000 }));
  });

  it('alerta antes do fechamento do mês, mesmo quando a renda posterior cobre o déficit', () => {
    const bundle = makeBundle();
    bundle.settings.current_balance = 80;
    bundle.fixedBills = [{ id: 'bill', name: 'Conta fixa', amount: 50, due_day: 12, category: 'test', is_active: true, notes: '' }];
    const result = simulateCashDecision({ bundle, now: jan10, pixAmount: 60 });

    expect(result.months[0].shortfalls).toEqual({
      before: null,
      pix: { date: '2027-01-12', missingCents: 3000 },
      card: null,
    });
    expect(result.months[0].pixCents).toBe(27000);
  });

  it('detecta insuficiência no primeiro vencimento do cartão', () => {
    const bundle = makeBundle();
    bundle.settings.current_balance = 0;
    bundle.creditCards = [activeCard];
    bundle.invoices = [{ ...janInvoice, amount: 80 }];
    const result = simulateCashDecision({ bundle, now: jan10, cardOffer: offer });
    expect(result.months[0].shortfalls.card).toEqual({ date: '2027-01-27', missingCents: 2001 });
    expect(result.months[0].shortfalls.before).toBeNull();
  });

  it('vira mês e ano à meia-noite de Brasília', () => {
    const bundle = makeBundle();
    const before = simulateCashDecision({ bundle, now: new Date('2027-01-01T02:59:59Z'), pixAmount: 50 });
    const after = simulateCashDecision({ bundle, now: new Date('2027-01-01T03:00:00Z'), pixAmount: 50 });

    expect(before.today).toBe('2026-12-31');
    expect(before.pixPayment?.date).toBe('2026-12-31');
    expect(before.months.map((m) => m.month)).toEqual(['2026-12', '2027-01', '2027-02', '2027-03']);
    expect(before.months[0].beforeCents).toBeNull();
    expect(before.months[1].pixCents).toBe(75000);
    expect(after.today).toBe('2027-01-01');
    expect(after.months[0].beforeCents).toBe(80000);
  });

  it('sinaliza a falta de saldo, renda e fatura sem substituí-los por zero', () => {
    const bundle = makeBundle();
    bundle.settings.current_balance = NaN;
    bundle.settings.salary_day_15 = NaN;
    bundle.creditCards = [activeCard];
    delete bundle.extraIncomes;

    const result = simulateCashDecision({ bundle, now: jan10, pixAmount: 80, cardOffer: offer });
    expect(result.months.every((month) => month.beforeCents === null && month.pixCents === null && month.cardCents === null)).toBe(true);
    expect(result.months[0].shortfalls).toEqual({ before: null, pix: null, card: null });
    expect(result.gaps.filter((gap) => gap.month === '2027-01')).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'balance', id: 'current_balance' }),
      expect.objectContaining({ field: 'amount', id: 'salary_day_15' }),
      expect.objectContaining({ field: 'invoice', id: activeCard.id }),
      expect.objectContaining({ field: 'records', id: 'extraIncomes' }),
    ]));

    bundle.settings.current_balance = 0;
    const partial = simulateCashDecision({ bundle, now: jan10 });
    expect(partial.months[0]).toMatchObject({ partial: true, beforeCents: 20000 });
    expect(partial.months[0].entries.some((entry) => entry.source.id === 'salary_day_15')).toBe(false);
  });

  it('desconsidera valores padrão usados pelas telas quando a origem está indisponível', () => {
    const bundle = makeBundle();
    bundle.settings.monthly_premium_amount = 150;
    bundle.missingCashSettings = ['current_balance', 'salary_day_15', 'monthly_premium_amount'];
    const result = simulateCashDecision({ bundle, now: jan10 });
    expect(result.openingBalance).toBeNull();
    expect(result.months[0].entries).toMatchObject([{ source: { id: 'salary_day_30' } }]);
    expect(result.gaps.map((gap) => gap.id)).toEqual(expect.arrayContaining(['current_balance', 'salary_day_15', 'monthly_premium_amount']));
  });

  it('não usa um saldo de virada de mês anterior ou desativado nem um saldo bancário como substituto', () => {
    const bundle = makeBundle();
    bundle.settings.balance_anchor_month = '2026-12';
    bundle.pluggyAccounts = [{ account_id: 'bank', item_id: 'item', name: 'Conta', account_type: 'BANK', balance: 500, currency_code: 'BRL' }];
    expect(simulateCashDecision({ bundle, now: jan10 }).openingBalance).toBeNull();
    bundle.settings.balance_anchor_month = '2027-01';
    bundle.settings.include_current_balance_in_equation = false;
    expect(simulateCashDecision({ bundle, now: jan10 }).openingBalance).toBeNull();
    expect(simulateCashDecision({ bundle: null, now: jan10, cardOffer: offer }).card)
      .toEqual({ status: 'unavailable', reason: 'card' });
  });

  it('rastreia gastos, extras e dívidas sem projetar parcelas já quitadas ou estender a dívida', () => {
    const bundle = makeBundle();
    bundle.extraIncomes = [{ id: 'extra', name: 'Extra', amount: 25, received_date: '2027-02-01', reference_month: '2027-02', category: '', notes: '' }];
    bundle.variableExpenses = [{ id: 'variable', name: 'Gasto', amount: 30, committed_date: '2027-01-10', reference_month: '2027-01', category: '', source: 'manual', notes: '' }];
    bundle.debts = [{ id: 'debt', name: 'Dívida', total_amount: 125, monthly_installment: 50, total_installments: 3, paid_installments: 1, due_day: 31, is_paid_off: false, notes: '' }];
    bundle.creditCards = [activeCard];
    bundle.invoices = [{ ...janInvoice, status: 'paga', paid_at: '2027-02-01T01:20:00Z' }];

    const result = simulateCashDecision({ bundle, now: jan10 });
    const contributions = result.months.flatMap((m) => m.entries)
      .filter(({ source }) => source.kind !== 'settings')
      .map(({ date, cents, source }) => [date, cents, source.id]);
    expect(contributions).toEqual([
      ['2027-01-10', -3000, 'variable'],
      ['2027-01-31', -5000, 'debt'],
      ['2027-01-31', -6000, 'invoice-jan'],
      ['2027-02-01', 2500, 'extra'],
      ['2027-02-28', -2500, 'debt'],
    ]);
  });

  it('sinaliza ciclo inválido e termos incompletos sem gerar parcelas fictícias', () => {
    const bundle = makeBundle();
    bundle.creditCards = [{ ...activeCard, due_day: 0 }];
    expect(simulateCashDecision({ bundle, now: jan10, cardOffer: offer }).card)
      .toEqual({ status: 'unavailable', reason: 'cycle' });
    expect(simulateCashDecision({ bundle, now: jan10, cardOffer: { ...offer, total: NaN } }).card)
      .toEqual({ status: 'unavailable', reason: 'terms' });
    expect(simulateCashDecision({ bundle, now: jan10, cardOffer: { ...offer, installments: 999 } }).card)
      .toEqual({ status: 'unavailable', reason: 'terms' });
  });
});
