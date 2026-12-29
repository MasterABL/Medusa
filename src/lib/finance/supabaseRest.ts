// Server-only Supabase PostgREST + Storage client using strictly SUPABASE_SERVICE_ROLE_KEY.
// R1: service_role NEVER touches the browser. Always gated by requireOwnerSession(req).

import type {
  CashSetting,
  FinanceBundle,
  FinanceCreditCard,
  FinanceDebt,
  FinanceExtraIncome,
  FinanceFixedBill,
  FinanceGoal,
  FinanceInvoice,
  FinancePluggyAccount,
  FinancePluggyConnection,
  FinancePluggyTransaction,
  FinanceSettings,
  FinanceVariableExpense,
} from './types';

export const FINANCE_OWNER_KEY = 'abimael';

function getServiceConfig(): { url: string; serviceKey: string } {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !serviceKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY ou NEXT_PUBLIC_SUPABASE_URL ausente no servidor.');
  }
  return { url, serviceKey };
}

export function normalizePostgrestPath(pathWithQuery: string): string {
  return String(pathWithQuery || '').replace(/^\/?(?:rest\/v1\/)?/, '');
}

export async function sbRest<T>(
  pathWithQuery: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
    prefer?: string;
  } = {},
): Promise<T> {
  const { url, serviceKey } = getServiceConfig();
  const headers: Record<string, string> = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  };
  if (options.prefer) {
    headers.Prefer = options.prefer;
  }

  const res = await fetch(`${url}/rest/v1/${normalizePostgrestPath(pathWithQuery)}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase REST HTTP ${res.status}: ${text.slice(0, 180)}`);
  }
  if (!text.trim()) return undefined as T;
  return JSON.parse(text) as T;
}

export async function sbStorageUpload(
  bucket: string,
  objectPath: string,
  buffer: Buffer,
  contentType: string,
): Promise<{ path: string }> {
  const { url, serviceKey } = getServiceConfig();
  const cleanPath = objectPath.replace(/^\/+/, '');
  const res = await fetch(`${url}/storage/v1/object/${encodeURIComponent(bucket)}/${cleanPath}`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': contentType,
      'x-upsert': 'true',
    },
    body: new Uint8Array(buffer),
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Supabase Storage HTTP ${res.status}: ${errText.slice(0, 160)}`);
  }
  return { path: cleanPath };
}

function num(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export async function loadFinanceBundle(): Promise<FinanceBundle> {
  const qOwner = `owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}`;

  const [
    settingsRows,
    extraIncomeRows,
    fixedRows,
    varRows,
    cardRows,
    invoiceRows,
    debtRows,
    goalRows,
    connRows,
    accRows,
    txRows,
  ] = await Promise.all([
    sbRest<FinanceSettings[]>(`finance_settings?${qOwner}&limit=1`),
    sbRest<FinanceExtraIncome[]>(`finance_extra_incomes?${qOwner}&order=received_date.desc&limit=100`).catch(() => undefined),
    sbRest<FinanceFixedBill[]>(`finance_fixed_bills?${qOwner}&order=due_day.asc,name.asc`),
    sbRest<FinanceVariableExpense[]>(`finance_variable_expenses?${qOwner}&order=committed_date.desc,created_at.desc&limit=200`),
    sbRest<FinanceCreditCard[]>(`finance_credit_cards?${qOwner}&order=name.asc`),
    sbRest<FinanceInvoice[]>(`finance_invoices?${qOwner}&order=reference_month.asc`),
    sbRest<FinanceDebt[]>(`finance_debts?${qOwner}&order=created_at.asc`),
    sbRest<FinanceGoal[]>(`finance_goals?${qOwner}&order=created_at.asc`),
    sbRest<FinancePluggyConnection[]>(`finance_pluggy_connections?${qOwner}&order=created_at.desc`),
    sbRest<FinancePluggyAccount[]>(`finance_pluggy_accounts?${qOwner}&order=name.asc`),
    sbRest<FinancePluggyTransaction[]>(`finance_pluggy_transactions?${qOwner}&order=tx_date.desc&limit=120`),
  ]);

  let settings = settingsRows[0];
  if (!settings) {
    const created = await sbRest<FinanceSettings[]>('finance_settings', {
      method: 'POST',
      prefer: 'return=representation',
      body: { owner_key: FINANCE_OWNER_KEY },
    });
    settings = created[0];
  }

  // Os valores padrão das telas existentes não são evidência para a projeção.
  const cashAmounts: CashSetting[] = ['current_balance', 'salary_day_15', 'salary_day_30', 'monthly_premium_amount'];
  const missingCashSettings = cashAmounts.filter((key) => {
    const value = settings[key];
    return value == null || String(value).trim() === '' || !Number.isFinite(Number(value));
  });
  if (!settings.balance_anchor_month) missingCashSettings.push('balance_anchor_month');

  return {
    missingCashSettings,
    settings: {
      ...settings,
      current_balance: num(settings.current_balance),
      salary_day_15: num(settings.salary_day_15),
      salary_day_30: num(settings.salary_day_30),
      payday_1: num(settings.payday_1, 15),
      payday_2: num(settings.payday_2, 30),
      include_current_balance_in_equation: settings.include_current_balance_in_equation !== false,
      balance_anchor_month: settings.balance_anchor_month || '2027-01',
      balance_purpose: settings.balance_purpose || 'Faculdade, Mãe e Pai',
      va_amount: num(settings.va_amount, 230),
      va_pass_through_mother: settings.va_pass_through_mother !== false,
      monthly_premium_amount: num(settings.monthly_premium_amount, 150),
      plan_2027_monthly_commitment: num(settings.plan_2027_monthly_commitment, 400),
    },
    extraIncomes: extraIncomeRows?.map((r) => ({ ...r, amount: num(r.amount) })),
    fixedBills: (fixedRows || []).map((r) => ({ ...r, amount: num(r.amount), due_day: num(r.due_day, 10) })),
    variableExpenses: (varRows || []).map((r) => ({ ...r, amount: num(r.amount) })),
    creditCards: (cardRows || []).map((r) => ({
      ...r,
      closing_day: num(r.closing_day, 18),
      due_day: num(r.due_day, 25),
      planned_pay_day: r.planned_pay_day != null ? num(r.planned_pay_day, 30) : null,
      credit_limit: num(r.credit_limit),
    })),
    invoices: (invoiceRows || []).map((r) => ({ ...r, amount: num(r.amount) })),
    debts: (debtRows || []).map((r) => ({
      ...r,
      total_amount: num(r.total_amount),
      monthly_installment: num(r.monthly_installment),
      total_installments: num(r.total_installments, 1),
      paid_installments: num(r.paid_installments, 0),
      due_day: num(r.due_day, 15),
    })),
    goals: (goalRows || []).map((r) => ({
      ...r,
      target_amount: num(r.target_amount),
      current_amount: num(r.current_amount),
    })),
    pluggyConnections: connRows || [],
    pluggyAccounts: (accRows || []).map((r) => ({
      ...r,
      balance: num(r.balance),
      credit_limit: r.credit_limit !== null && r.credit_limit !== undefined ? num(r.credit_limit) : null,
      available_credit_limit:
        r.available_credit_limit !== null && r.available_credit_limit !== undefined
          ? num(r.available_credit_limit)
          : null,
    })),
    pluggyTransactions: (txRows || []).map((r) => ({ ...r, amount: num(r.amount) })),
  };
}
