import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildDueRadar,
  buildUploadDiffPreview,
  computeInvoiceCycleProgress,
  computeMonthlyCashflowIntelligence,
  computePlan2027Projection,
  computeRealEquation,
  extractFinancialCandidateFromText,
  parseBrazilianBankCsv,
  parseBrazilianMoney,
} from '../engine';
import {
  createPluggyConnectToken,
  getPluggyApiKey,
  getPluggyTransactionsCursor,
  resetPluggyKeyCacheForTests,
} from '../pluggyClient';
import { buildSpendingIntelligence } from '../categorizer';
import { routeIslandDefault } from '@/lib/islandDefaults';
import { ISLAND_FIXTURES } from '@/fixtures/islandFixtures';
import type { FinanceBundle } from '../types';

function makeSampleBundle(): FinanceBundle {
  return {
    settings: {
      owner_key: 'abimael',
      current_balance: 282.76,
      include_current_balance_in_equation: true,
      balance_anchor_month: '2027-01',
      va_amount: 230,
      va_pass_through_mother: true,
      monthly_premium_amount: 0,
      salary_day_15: 759,
      salary_day_30: 759,
      payday_1: 15,
      payday_2: 30,
      plan_2027_monthly_commitment: 500,
      plan_2027_start_month: '2027-01',
      smartfit_status: 'concluido',
      tim_status: 'em_analise',
      tim_notes: '',
      clt_confirmed: false,
    },
    extraIncomes: [],
    fixedBills: [
      { id: 'f1', name: 'Faculdade', amount: 270, due_day: 10, category: 'essencial', is_active: true, notes: '' },
      { id: 'f2', name: 'Internet', amount: 70, due_day: 15, category: 'essencial', is_active: true, notes: '' },
      { id: 'f3', name: 'Aluguel', amount: 150, due_day: 30, category: 'essencial', is_active: true, notes: '' },
      { id: 'f4', name: 'Smart Fit', amount: 150, due_day: 21, category: 'cortar', is_active: false, notes: '' },
    ],
    variableExpenses: [
      {
        id: 'v1',
        name: 'Cabeleireiro',
        amount: 45,
        committed_date: '2027-01-12',
        reference_month: '2027-01',
        category: 'geral',
        source: 'manual',
        notes: '',
      },
    ],
    creditCards: [
      { id: 'c-inter', slug: 'inter', name: 'Banco Inter', brand_color: '#FF7A00', closing_day: 5, due_day: 12, credit_limit: 1200, is_active: true },
      { id: 'c-nubank', slug: 'nubank', name: 'Nubank', brand_color: '#8A05BE', closing_day: 8, due_day: 15, credit_limit: 1000, is_active: true },
    ],
    invoices: [
      { id: 'i1', card_id: 'c-inter', reference_month: '2027-01', amount: 750.8, closing_date: '2027-01-05', due_date: '2027-01-12', status: 'fechada', notes: '' },
      { id: 'i2', card_id: 'c-nubank', reference_month: '2027-01', amount: 547.86, closing_date: '2027-01-08', due_date: '2027-01-15', status: 'aberta', notes: '' },
      { id: 'i3', card_id: 'c-inter', reference_month: '2027-02', amount: 401.05, closing_date: '2027-02-05', due_date: '2027-02-12', status: 'aberta', notes: '' },
    ],
    debts: [
      {
        id: 'd1',
        slug: 'divida-pai',
        name: 'Dívida com o pai',
        total_amount: 292,
        monthly_installment: 146,
        total_installments: 2,
        paid_installments: 0,
        due_day: 30,
        is_paid_off: false,
        notes: '',
      },
    ],
    goals: [
      {
        id: 'g1',
        slug: 'meta-oculos',
        name: 'Óculos novos',
        target_amount: 700,
        current_amount: 100,
        target_date: '2027-03-31',
        is_completed: false,
        notes: '',
      },
    ],
    pluggyConnections: [],
    pluggyAccounts: [],
    pluggyTransactions: [],
  };
}

describe('Finance OS — P0 Equação Viva, Radar, Ciclo e Plano 2027', () => {
  it('calcula a equação exata com saldo inicial + extras, excluindo fixos inativos, faturas pagas e metas/plano', () => {
    const bundle = makeSampleBundle();
    bundle.extraIncomes = [
      { id: 'ex1', name: 'Freela', amount: 200, received_date: '2027-01-20', reference_month: '2027-01', category: 'extra', notes: '' },
    ];
    const eq = computeRealEquation(bundle, '2027-01');

    // 282.76 (em conta) + 1518 (salário) + 200 (extra) = 2000.76
    expect(eq.saldoInicial).toBe(282.76);
    expect(eq.entradasExtras).toBe(200);
    expect(eq.entradas).toBe(2000.76);
    expect(eq.fixos).toBe(490); // 270 + 70 + 150 (Smart Fit inativa ignorada)
    expect(eq.variaveis).toBe(45);
    expect(eq.faturas).toBe(1298.66); // 750.80 + 547.86
    expect(eq.parcelaDivida).toBe(146);
    expect(eq.totalSaidas).toBe(1979.66);
    expect(eq.saldoReal).toBe(21.1);
    expect(eq.isNegative).toBe(false);

    // Desligando saldo inicial da equação -> 1518 + 200 - 1979.66 = -261.66
    bundle.settings.include_current_balance_in_equation = false;
    const eqWithoutInitial = computeRealEquation(bundle, '2027-01');
    expect(eqWithoutInitial.saldoInicial).toBe(0);
    expect(eqWithoutInitial.saldoReal).toBe(-261.66);
    expect(eqWithoutInitial.isNegative).toBe(true);

    // Marcar fatura Inter como paga reduz imediatamente a saída e atualiza o saldo real
    bundle.invoices[0].status = 'paga';
    const eqAfterPay = computeRealEquation(bundle, '2027-01');
    expect(eqAfterPay.faturas).toBe(547.86);
    expect(eqAfterPay.saldoReal).toBe(489.14);
    expect(eqAfterPay.isNegative).toBe(false);

    // ISOLAMENTO ESTRITO DE MÊS: saldo de virada (282.76) e bônus de Jan/27 (200) NÃO podem vazar para Fev/27!
    bundle.settings.include_current_balance_in_equation = true;
    bundle.settings.monthly_premium_amount = 150;
    const eqFeb = computeRealEquation(bundle, '2027-02');
    expect(eqFeb.balanceAppliedThisMonth).toBe(false);
    expect(eqFeb.saldoInicial).toBe(0);
    expect(eqFeb.entradasExtras).toBe(0);
    expect(eqFeb.monthlyPremium).toBe(150);
    expect(eqFeb.vaPassThroughMother).toBe(true);
    // Fev/27 entradas = 1518 (salário) + 150 (prêmio) = 1668 (VA R$ 230 repassado à mãe é neutro)
    expect(eqFeb.entradas).toBe(1668);
  });

  it('interpreta CSV de faturas brasileiras (Nubank e Inter) ignorando pagamentos recebidos', () => {
    const nubankCsv = [
      'date,title,amount',
      '2027-01-05,Ifd*Lanchonete,45.50',
      '2027-01-10,Uber Trip,29.90',
      '2027-01-12,Pagamento recebido,-500.00',
    ].join('\n');
    const parsedNu = parseBrazilianBankCsv(nubankCsv, 'Nubank_2027-01-20.csv');
    expect(parsedNu.matchedCardSlug).toBe('nubank');
    expect(parsedNu.amount).toBe(75.4);
    expect(parsedNu.referenceMonth).toBe('2027-01');
    expect(parsedNu.lineItems).toHaveLength(2);

    const interCsv = [
      'Data;Lançamento;Valor',
      '08/01/2027;Mercado Extra;R$ 120,30',
      '10/01/2027;Pagamento de fatura;R$ 800,00',
      '11/01/2027;Farmacia;R$ 49,70',
    ].join('\n');
    const parsedInter = parseBrazilianBankCsv(interCsv, 'fatura_inter_2027-01.csv');
    expect(parsedInter.matchedCardSlug).toBe('inter');
    expect(parsedInter.amount).toBe(170);
    expect(parsedInter.lineItems).toHaveLength(2);
  });

  it('gera inteligência cronológica d1->d30 com alerta de PicPay d25->d30 e isolamento da virada', () => {
    const bundle = makeSampleBundle();
    bundle.creditCards.push({
      id: 'c-picpay',
      slug: 'picpay',
      name: 'PicPay',
      brand_color: '#11C76F',
      closing_day: 18,
      due_day: 25,
      planned_pay_day: 30,
      credit_limit: 800,
      is_active: true,
    });
    bundle.invoices.push({
      id: 'i-pp',
      card_id: 'c-picpay',
      reference_month: '2027-01',
      amount: 309,
      closing_date: '2027-01-18',
      due_date: '2027-01-25',
      status: 'aberta',
      notes: '',
    });
    const flow = computeMonthlyCashflowIntelligence(bundle, '2027-01');
    expect(flow.events.length).toBeGreaterThan(4);
    expect(flow.insights.some((i) => i.id === 'ins-picpay-d30')).toBe(true);
    expect(flow.insights.some((i) => i.id === 'ins-virada')).toBe(true);

    // Testa também a Island T4 em Finanças (sem botão falso "Concluir", mostra fatura descoberta real)
    const eq = computeRealEquation(bundle, '2027-01');
    const island = routeIslandDefault(ISLAND_FIXTURES.active, 'financas', {} as never, {
      finance: {
        bundle,
        equation: eq,
        cashflow: flow,
        radar: [],
        loading: false,
        selectedMonth: '2027-01',
      },
    });
    expect(island.primaryAction).toBeUndefined();
    expect(island.timerBadge).toBe('SEM CAIXA');
    expect(island.desc).toContain('Saldo');
  });

  it('categoriza automaticamente gastos do Open Finance excluindo transferências internas e detectando juros', () => {
    const bundle = makeSampleBundle();
    bundle.pluggyTransactions = [
      {
        transaction_id: 't1',
        account_id: 'a1',
        item_id: 'i1',
        description: 'Transferência enviada - Abimael Balbino',
        amount: 500,
        currency_code: 'BRL',
        tx_date: '2026-12-20',
        category: 'Transfer',
        tx_type: 'DEBIT',
      },
      {
        transaction_id: 't2',
        account_id: 'a1',
        item_id: 'i1',
        description: 'Interests charged',
        amount: 77.47,
        currency_code: 'BRL',
        tx_date: '2026-12-18',
        category: 'Interests charged',
        tx_type: 'DEBIT',
      },
      {
        transaction_id: 't3',
        account_id: 'a1',
        item_id: 'i1',
        description: 'Ifd*Lanchonete',
        amount: 52.5,
        currency_code: 'BRL',
        tx_date: '2026-12-19',
        category: 'Eating out',
        tx_type: 'DEBIT',
      },
      {
        transaction_id: 't4',
        account_id: 'a1',
        item_id: 'i1',
        description: 'Amazon Prime 12/12',
        amount: 13.9,
        currency_code: 'BRL',
        tx_date: '2026-12-12',
        category: 'Digital services',
        tx_type: 'DEBIT',
      },
      {
        transaction_id: 't5',
        account_id: 'a1',
        item_id: 'i1',
        description: 'Amazon Prime 11/12',
        amount: 13.9,
        currency_code: 'BRL',
        tx_date: '2026-11-12',
        category: 'Digital services',
        tx_type: 'DEBIT',
      },
    ];
    const intel = buildSpendingIntelligence(bundle);

    expect(intel.excludedInternalCount).toBe(1);
    expect(intel.interestAndFeesTotal).toBe(77.47);
    expect(intel.subscriptions.length).toBeGreaterThanOrEqual(1);
    expect(intel.advices.some((a) => a.id.includes('juros'))).toBe(true);
    expect(intel.categories.some((c) => c.id === 'alimentacao')).toBe(true);
  });

  it('monta o radar dos próximos 15 dias marcando isUrgent somente para <= 5 dias', () => {
    const bundle = makeSampleBundle();
    const radar = buildDueRadar(bundle, '2027-01-08', 15);

    const faculdade = radar.find((r) => r.title === 'Faculdade');
    const nubank = radar.find((r) => r.title === 'Fatura Nubank');
    expect(faculdade).toBeDefined();
    expect(faculdade?.daysUntilDue).toBe(2);
    expect(faculdade?.isUrgent).toBe(true);

    expect(nubank).toBeDefined();
    expect(nubank?.daysUntilDue).toBe(7);
    expect(nubank?.isUrgent).toBe(false);
  });

  it('calcula barra de ciclo da fatura entre fechamento e vencimento', () => {
    const cycle = computeInvoiceCycleProgress(5, 12, '2027-01', '2027-01-09');
    expect(cycle.closingDate).toBe('2027-01-05');
    expect(cycle.dueDate).toBe('2027-01-12');
    expect(cycle.phase).toBe('entre_fechamento_vencimento');
    expect(cycle.progressPct).toBeGreaterThan(50);
    expect(cycle.progressPct).toBeLessThanOrEqual(100);
  });

  it('projeta o mês de quitação do Plano Zerar Dívidas 2027', () => {
    const bundle = makeSampleBundle();
    const proj = computePlan2027Projection(bundle);

    // Faturas abertas: 750.80 + 547.86 + 401.05 = 1699.71; Dívida pai: 292 -> Total: 1991.71
    expect(proj.totalDebtLoad).toBe(1991.71);
    // Com R$ 500/mês a partir de 2027-01 -> 4 meses -> zera em 2027-04
    expect(proj.monthsToZero).toBe(4);
    expect(proj.estimatedZeroMonth).toBe('2027-04');
  });
});

describe('Finance OS — P1 Parser BR e Diff de Upload IA', () => {
  it('interpreta formatos monetários BR e US corretamente', () => {
    expect(parseBrazilianMoney('R$ 1.234,56')).toBe(1234.56);
    expect(parseBrazilianMoney('547,86')).toBe(547.86);
    expect(parseBrazilianMoney('1234.56')).toBe(1234.56);
    expect(parseBrazilianMoney('1,234.56')).toBe(1234.56);
    expect(parseBrazilianMoney('309')).toBe(309);
    expect(parseBrazilianMoney('')).toBeNull();
  });

  it('não confunde Total da Fatura com Total de Parcelas e monta diff de atualização', () => {
    const rawPdf = `
      NU PAGAMENTOS S.A. - NUBANK
      Total de parcelas futuras: R$ 2.150,00
      Total da fatura: R$ 599,90
      Data de vencimento: 15/01/2027
    `;
    const extracted = extractFinancialCandidateFromText(rawPdf, 'fatura_nubank_jan.pdf');
    expect(extracted.matchedCardSlug).toBe('nubank');
    expect(extracted.amount).toBe(599.9);
    expect(extracted.dueDate).toBe('2027-01-15');
    expect(extracted.referenceMonth).toBe('2027-01');

    const bundle = makeSampleBundle();
    const diff = buildUploadDiffPreview(extracted, bundle);
    expect(diff.operation).toBe('update_invoice');
    expect(diff.previousAmount).toBe(547.86);
    expect(diff.nextAmount).toBe(599.9);
    expect(diff.cardId).toBe('c-nubank');
  });
});

describe('Finance OS — P2 Pluggy Client (Cache 2h, options.clientUserId, Cursor Pagination)', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    resetPluggyKeyCacheForTests();
    process.env.PLUGGY_CLIENT_ID = 'test-client-id';
    process.env.PLUGGY_CLIENT_SECRET = 'pluggy_sk_test_secret';
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('faz cache da apiKey (2h) e envia clientUserId DENTRO de options no connect_token', async () => {
    const calls: Array<{ url: string; body?: Record<string, unknown>; headers?: Record<string, string> }> = [];
    global.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const parsedBody = init?.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ url, body: parsedBody, headers: init?.headers as Record<string, string> });

      if (url.endsWith('/auth')) {
        return new Response(JSON.stringify({ apiKey: 'pluggy-api-key-2h' }), { status: 200 });
      }
      if (url.endsWith('/connect_token')) {
        return new Response(JSON.stringify({ accessToken: 'conn-tok-30m' }), { status: 200 });
      }
      if (url.includes('/v2/transactions')) {
        return new Response(
          JSON.stringify({
            results: [{ id: 'tx1', accountId: 'acc1', description: 'Mercado', amount: -42.5, date: '2026-12-24' }],
            next: '?accountId=acc1&after=cursor_page_2',
          }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 404 });
    }) as unknown as typeof fetch;

    const k1 = await getPluggyApiKey();
    const k2 = await getPluggyApiKey();
    expect(k1).toBe('pluggy-api-key-2h');
    expect(k2).toBe('pluggy-api-key-2h');
    expect(calls.filter((c) => c.url.endsWith('/auth')).length).toBe(1);

    const ct = await createPluggyConnectToken({ includeSandbox: true });
    expect(ct.connectUrl).toContain('connect_token=conn-tok-30m');
    expect(ct.connectUrl).toContain('include_sandbox=true');
    const ctCall = calls.find((c) => c.url.endsWith('/connect_token'));
    expect(ctCall?.body?.clientUserId).toBeUndefined(); // NEVER at root!
    expect((ctCall?.body?.options as Record<string, unknown>)?.clientUserId).toBe('abimael-medusa');
    expect((ctCall?.body?.options as Record<string, unknown>)?.oauthRedirectUri).toContain('https://medusa-livid-iota.vercel.app');

    const txPage = await getPluggyTransactionsCursor('acc1', { cursor: 'cursor_page_1', from: '2026-11-01' });
    expect(txPage.nextCursor).toBe('cursor_page_2');
    expect(txPage.results).toHaveLength(1);
    const txCall = calls.find((c) => c.url.includes('/v2/transactions'));
    expect(txCall?.url).toContain('after=cursor_page_1');
    expect(txCall?.url).toContain('dateFrom=2026-11-01');
    expect(txCall?.headers?.['X-API-KEY']).toBe('pluggy-api-key-2h');
  });
});
