import { describe, expect, it } from 'vitest';
import {
  HARD_BLOCK_PLACEHOLDER,
  sanitizeModelOutput,
  shieldSensitivePayload,
  unshieldText,
} from '@/lib/security/aiPrivacyShield';
import { toRoutesWaypoint } from '@/lib/maps/hybridMaps';
import {
  buildDueRadar,
  computeMonthlyCashflowIntelligence,
  computeRealEquation,
  parseBrazilianBankCsv,
  parseBrazilianMoney,
} from '@/lib/finance/engine';
import { getTodayBrtIso } from '@/lib/dateBrt';
import type { FinanceBundle } from '@/lib/finance/types';

function makeFinanceBundle(): FinanceBundle {
  return {
    settings: {
      owner_key: 'abimael',
      current_balance: 500,
      include_current_balance_in_equation: true,
      balance_anchor_month: '2027-01',
      va_amount: 230,
      va_pass_through_mother: true,
      monthly_premium_amount: 150,
      salary_day_15: 700,
      salary_day_30: 700,
      payday_1: 15,
      payday_2: 30,
      plan_2027_monthly_commitment: 400,
      plan_2027_start_month: '2027-01',
      smartfit_status: 'cancelada',
      tim_status: 'avaliar',
      tim_notes: '',
      clt_confirmed: true,
    },
    extraIncomes: [
      {
        id: 'ex-1',
        name: 'Bônus Jan',
        amount: 300,
        received_date: '2027-01-10',
        reference_month: '2027-01',
        category: 'extra',
        notes: '',
      },
    ],
    fixedBills: [
      { id: 'fb-1', name: 'Faculdade', amount: 300, due_day: 10, category: 'essencial', is_active: true, notes: '' },
      { id: 'fb-2', name: 'Aluguel Mãe', amount: 150, due_day: 10, category: 'essencial', is_active: true, notes: '' },
    ],
    variableExpenses: [],
    creditCards: [
      {
        id: 'c-inter',
        slug: 'inter',
        name: 'Banco Inter',
        brand_color: '#FF7A00',
        closing_day: 5,
        due_day: 12,
        credit_limit: 1200,
        is_active: true,
      },
    ],
    invoices: [
      {
        id: 'inv-past',
        card_id: 'c-inter',
        reference_month: '2025-01',
        amount: 1800,
        closing_date: '2025-01-05',
        due_date: '2025-01-12',
        status: 'fechada',
        notes: '',
      },
      {
        id: 'inv-jan27',
        card_id: 'c-inter',
        reference_month: '2027-01',
        amount: 600,
        closing_date: '2027-01-05',
        due_date: '2027-01-12',
        status: 'aberta',
        notes: '',
      },
    ],
    debts: [],
    goals: [],
    pluggyConnections: [],
    pluggyAccounts: [],
    pluggyTransactions: [],
  };
}

describe('Privacy Shield v2 — Hard-Block, Pseudonimização Reversível e Egress Filter', () => {
  it('aplica hard-block permanente em chaves, JWT, Bearer, OTP/2FA, NF-e e bairro residencial (nunca volta no unshield)', () => {
    const fakeGemini = 'AIzaSyD1234567890abcdefghijKLMNOP';
    const fakeOpenAi = 'sk-proj1234567890abcdef123456';
    const fakeGroq = 'gsk_1234567890abcdef123456';
    const fakeGh = 'ghp_1234567890abcdefghij123456';
    const fakeBearer = 'Bearer secretToken_1234567890abcdef';
    const fakeJwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3OCJ9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV';
    const fakeNfe = '35261212345678000199550010000123451000123456';

    const raw = [
      `Gemini=${fakeGemini}`,
      `OpenAI=${fakeOpenAi}`,
      `Groq=${fakeGroq}`,
      `GH=${fakeGh}`,
      `Auth=${fakeBearer}`,
      `JWT=${fakeJwt}`,
      'Seu código de verificação é 849201 e OTP: 987654 e PIN-4321.',
      `Chave NF-e: ${fakeNfe}`,
      'Moro no Parque Residencial Jundiaí e paguei R$ 249,90 no Nubank.',
    ].join('\n');

    const res = shieldSensitivePayload(raw);

    expect(res.shieldedText).not.toContain(fakeGemini);
    expect(res.shieldedText).not.toContain(fakeOpenAi);
    expect(res.shieldedText).not.toContain(fakeGroq);
    expect(res.shieldedText).not.toContain(fakeGh);
    expect(res.shieldedText).not.toContain(fakeBearer);
    expect(res.shieldedText).not.toContain(fakeJwt);
    expect(res.shieldedText).not.toContain('849201');
    expect(res.shieldedText).not.toContain('987654');
    expect(res.shieldedText).not.toContain('4321');
    expect(res.shieldedText).not.toContain(fakeNfe);
    expect(res.shieldedText).not.toMatch(/Parque\s+Residencial\s+Jundia/i);
    expect(res.shieldedText).toContain(HARD_BLOCK_PLACEHOLDER);

    // Mantém valores monetários e nomes de banco intactos
    expect(res.shieldedText).toContain('R$ 249,90');
    expect(res.shieldedText).toContain('Nubank');

    // Hard-block NUNCA entra no vault nem é restaurado pelo unshieldText
    expect(res.vault.size).toBe(0);
    const restored = unshieldText(res.shieldedText, res.vault);
    expect(restored).not.toContain(fakeGemini);
    expect(restored).not.toContain(fakeJwt);
    expect(restored).not.toContain(fakeNfe);
    expect(restored).not.toMatch(/Parque\s+Residencial\s+Jundia/i);
  });

  it('mascara reversivelmente CPF sem pontuação junto a rótulo, CEP, nome da mãe e RA/matrícula', () => {
    const raw =
      'Titular CPF 12345678901, CEP 13214-000, mãe Maria das Dores Silva, matrícula RA 202612345 · Fatura R$ 547,86.';
    const res = shieldSensitivePayload(raw);

    expect(res.shieldedText).not.toContain('12345678901');
    expect(res.shieldedText).not.toContain('13214-000');
    expect(res.shieldedText).not.toContain('Maria das Dores');
    expect(res.shieldedText).not.toContain('202612345');
    expect(res.shieldedText).toContain('R$ 547,86');

    const restored = unshieldText(res.shieldedText, res.vault);
    expect(restored).toContain('12345678901');
    expect(restored).toContain('13214-000');
    expect(restored).toContain('Maria das Dores Silva');
    expect(restored).toContain('202612345');
  });

  it('sanitizeModelOutput remove vazamentos acidentais de segredos na saída da IA', () => {
    const leaked =
      'Aqui está: AIzaSyA9876543210abcdefghijKLMNO e Bearer mySuperSecretBearerToken999 e Parque Residencial Jundiaí. Saldo: R$ 810,10.';
    const clean = sanitizeModelOutput(leaked);

    expect(clean).not.toContain('AIzaSyA9876543210abcdefghijKLMNO');
    expect(clean).not.toContain('mySuperSecretBearerToken999');
    expect(clean).not.toMatch(/Parque\s+Residencial\s+Jundia/i);
    expect(clean).toContain(HARD_BLOCK_PLACEHOLDER);
    expect(clean).toContain('R$ 810,10');
  });
});

describe('Google Routes — Extração de Waypoint Lat/Lng vs Endereço', () => {
  it('converte string de coordenadas lat,lng em waypoint location.latLng', () => {
    expect(toRoutesWaypoint('-23.1864, -46.8842')).toEqual({
      location: { latLng: { latitude: -23.1864, longitude: -46.8842 } },
    });
    expect(toRoutesWaypoint('-23.18639,-46.88417')).toEqual({
      location: { latLng: { latitude: -23.18639, longitude: -46.88417 } },
    });
  });

  it('mantém endereço textual e coordenadas fora de faixa como waypoint address', () => {
    expect(toRoutesWaypoint('Maxi Shopping Jundiaí, Jundiaí - SP')).toEqual({
      address: 'Maxi Shopping Jundiaí, Jundiaí - SP',
    });
    expect(toRoutesWaypoint('95.1234, -46.8842')).toEqual({
      address: '95.1234, -46.8842',
    });
  });
});

describe('Finance Engine — Parse Negativo, Tom Histórico em Mês Passado e Casos Críticos', () => {
  it('parseBrazilianMoney rejeita negativos por padrão e aceita negativos quando allowNegative=true', () => {
    expect(parseBrazilianMoney('-1.234,56')).toBeNull();
    expect(parseBrazilianMoney('-1.234,56', true)).toBe(-1234.56);
    expect(parseBrazilianMoney('-R$ 547,86', true)).toBe(-547.86);
    expect(parseBrazilianMoney('R$ 1.234,56', true)).toBe(1234.56);
    expect(parseBrazilianMoney(-99.5, true)).toBe(-99.5);
    expect(parseBrazilianMoney(-99.5)).toBeNull();
  });

  it('usa tom histórico em mês passado (sem dizer "Segure gastos variáveis até lá" nem "Você ainda pode gastar")', () => {
    const bundle = makeFinanceBundle();
    const pastFlow = computeMonthlyCashflowIntelligence(bundle, '2025-01');
    const allPastText = [
      pastFlow.headlineVerdict,
      ...pastFlow.insights.map((i) => `${i.title} ${i.detail}`),
      ...pastFlow.copilotActions.map((c) => `${c.title} ${c.detail}`),
    ].join(' | ');

    expect(allPastText).not.toContain('Segure gastos variáveis até lá');
    expect(allPastText).not.toContain('Você ainda pode gastar');
    expect(allPastText).toMatch(/fechou|encerrado|ficou descoberto/i);
  });

  it('valida estorno/pagamento no CSV, fatura atrasada no Radar, isolamento de mês e data BRT após 21h', () => {
    // 1. Estorno e pagamento de fatura ignorados no CSV
    const csv = [
      'date,title,amount',
      '2027-01-04,Supermercado,120.00',
      '2027-01-05,Estorno Compra Cancelada,-120.00',
      '2027-01-10,Pagamento recebido,-450.00',
      '2027-01-12,Farmácia,35.40',
    ].join('\n');
    const parsed = parseBrazilianBankCsv(csv, 'Nubank_2027-01-15.csv');
    expect(parsed.amount).toBe(155.4);
    expect(parsed.lineItems).toHaveLength(2);

    // 2. Fatura atrasada não paga permanece no Radar
    const bundle = makeFinanceBundle();
    const radar = buildDueRadar(bundle, '2027-01-15', 15);
    const overdue = radar.find((r) => r.id === 'inv-inv-jan27');
    expect(overdue).toBeDefined();
    expect(overdue?.daysUntilDue).toBe(-3);
    expect(overdue?.isUrgent).toBe(true);

    // 3. Isolamento estrito: saldo âncora e extra de Jan/27 não vazam para Fev/27
    const eqJan = computeRealEquation(bundle, '2027-01');
    const eqFeb = computeRealEquation(bundle, '2027-02');
    expect(eqJan.saldoInicial).toBe(500);
    expect(eqJan.entradasExtras).toBe(300);
    expect(eqFeb.saldoInicial).toBe(0);
    expect(eqFeb.entradasExtras).toBe(0);

    // 4. Horário após 21h BRT (00:45 UTC do dia seguinte continua sendo o dia anterior em BRT)
    expect(getTodayBrtIso(new Date('2027-01-15T00:45:00.000Z'))).toBe('2027-01-14');
  });
});
