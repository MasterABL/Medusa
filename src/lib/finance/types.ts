export type InvoiceStatus = 'aberta' | 'fechada' | 'paga';
export type PluggyItemStatus =
  | 'UPDATED'
  | 'UPDATING'
  | 'WAITING_USER_INPUT'
  | 'LOGIN_ERROR'
  | 'OUTDATED'
  | string;

export interface FinanceSettings {
  owner_key: string;
  current_balance: number;
  salary_day_15: number;
  salary_day_30: number;
  payday_1: number;
  payday_2: number;
  include_current_balance_in_equation?: boolean;
  balance_anchor_month?: string; // YYYY-MM (único mês onde current_balance entra)
  balance_purpose?: string;
  va_amount?: number;
  va_pass_through_mother?: boolean;
  monthly_premium_amount?: number;
  plan_2027_monthly_commitment: number;
  plan_2027_start_month: string; // YYYY-MM
  smartfit_status: string;
  tim_status: string;
  tim_notes: string;
  clt_confirmed: boolean;
  updated_at?: string;
}

export interface FinanceExtraIncome {
  id: string;
  owner_key?: string;
  name: string;
  amount: number;
  received_date: string; // YYYY-MM-DD
  reference_month: string; // YYYY-MM
  category: string;
  notes: string;
  created_at?: string;
  updated_at?: string;
}

export interface FinanceFixedBill {
  id: string;
  owner_key?: string;
  name: string;
  amount: number;
  due_day: number;
  category: string;
  is_active: boolean;
  notes: string;
  created_at?: string;
  updated_at?: string;
}

export interface FinanceVariableExpense {
  id: string;
  owner_key?: string;
  name: string;
  amount: number;
  committed_date: string; // YYYY-MM-DD
  reference_month: string; // YYYY-MM
  category: string;
  source: 'manual' | 'ai_upload' | 'pluggy';
  notes: string;
  created_at?: string;
  updated_at?: string;
}

export interface FinanceCreditCard {
  id: string;
  owner_key?: string;
  slug: string;
  name: string;
  brand_color: string;
  closing_day: number;
  due_day: number;
  planned_pay_day?: number | null;
  credit_limit: number;
  is_active: boolean;
}

export interface FinanceInvoice {
  id: string;
  owner_key?: string;
  card_id: string;
  reference_month: string; // YYYY-MM
  amount: number;
  closing_date: string | null;
  due_date: string | null;
  status: InvoiceStatus;
  paid_at?: string | null;
  notes: string;
}

export interface FinanceDebt {
  id: string;
  owner_key?: string;
  slug?: string | null;
  name: string;
  total_amount: number;
  monthly_installment: number;
  total_installments: number;
  paid_installments: number;
  due_day: number;
  is_paid_off: boolean;
  notes: string;
}

export interface FinanceGoal {
  id: string;
  owner_key?: string;
  slug?: string | null;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
  is_completed: boolean;
  notes: string;
}

export interface FinancePluggyConnection {
  item_id: string;
  connector_id?: number | null;
  connector_name: string;
  connector_color?: string | null;
  status: PluggyItemStatus;
  execution_status?: string | null;
  error_message?: string | null;
  is_sandbox: boolean;
  last_synced_at?: string | null;
  updated_at?: string;
}

export interface FinancePluggyAccount {
  account_id: string;
  item_id: string;
  name: string;
  account_type: string;
  subtype?: string | null;
  balance: number;
  currency_code: string;
  credit_limit?: number | null;
  available_credit_limit?: number | null;
  updated_at?: string;
}

export interface FinancePluggyTransaction {
  transaction_id: string;
  account_id: string;
  item_id: string;
  description: string;
  amount: number;
  tx_date: string;
  category?: string | null;
  tx_type?: string | null;
  status?: string | null;
  currency_code: string;
}

export type CashSetting = 'current_balance' | 'balance_anchor_month' | 'salary_day_15' | 'salary_day_30' | 'monthly_premium_amount';

export interface FinanceBundle {
  missingCashSettings?: CashSetting[];
  settings: FinanceSettings;
  extraIncomes?: FinanceExtraIncome[];
  fixedBills: FinanceFixedBill[];
  variableExpenses: FinanceVariableExpense[];
  creditCards: FinanceCreditCard[];
  invoices: FinanceInvoice[];
  debts: FinanceDebt[];
  goals: FinanceGoal[];
  pluggyConnections: FinancePluggyConnection[];
  pluggyAccounts: FinancePluggyAccount[];
  pluggyTransactions: FinancePluggyTransaction[];
}

export interface RealEquationResult {
  referenceMonth: string;
  saldoInicial: number;
  balanceAppliedThisMonth: boolean;
  balanceAnchorMonth: string;
  monthlyPremium: number;
  vaAmount: number;
  vaPassThroughMother: boolean;
  entradasExtras: number;
  entradas: number;
  salaryDay15: number;
  salaryDay30: number;
  fixos: number;
  variaveis: number;
  faturas: number;
  parcelaDivida: number;
  totalSaidas: number;
  saldoReal: number;
  isNegative: boolean;
}

export interface CashflowDayEvent {
  id: string;
  day: number;
  label: string;
  kind: 'in' | 'out' | 'info';
  category: 'virada' | 'salario' | 'premio' | 'extra' | 'fixo' | 'variavel' | 'fatura' | 'divida' | 'va';
  amount: number;
  runningBalance: number;
  note?: string;
}

export interface FinanceCopilotAction {
  id: string;
  severity: 'urgent' | 'focus' | 'tip';
  icon: string;
  title: string;
  detail: string;
  because: string; // Explicabilidade (Kimi/Guardian): declara os insumos da regra
  ctaLabel: string;
  actionKind: 'ai_prompt' | 'open_tab';
  targetTab?: 'visao' | 'insights' | 'cartoes' | 'fluxo' | 'openfinance';
  aiPrompt?: string;
}

export interface MonthlyCashflowIntelligence {
  referenceMonth: string;
  events: CashflowDayEvent[];
  lowestBalance: number;
  tightestDay: number | null;
  openFinanceLiquidTotal: number;
  variableSafeCeiling: number; // Quanto ainda dá para gastar em variáveis sem ficar negativo
  debtCountdownText: string | null;
  goalOculosProjectionText: string | null;
  headlineVerdict: string;
  copilotActions: FinanceCopilotAction[];
  insights: Array<{
    id: string;
    tone: 'info' | 'warning' | 'good';
    title: string;
    detail: string;
    because?: string;
  }>;
}

export interface DueRadarItem {
  id: string;
  kind: 'fixed' | 'variable' | 'invoice' | 'debt';
  title: string;
  subtitle: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  daysUntilDue: number;
  isUrgent: boolean; // <= 5 dias
  isTomorrowOrToday: boolean; // <= 1 dia
  accentColor?: string;
  targetSection: 'fixos' | 'variaveis' | 'cartoes' | 'dividas';
}

export interface Plan2027Projection {
  totalOpenInvoices: number;
  totalRemainingDebts: number;
  totalDebtLoad: number;
  monthlyCommitment: number;
  startMonth: string;
  monthsToZero: number | null;
  estimatedZeroMonth: string | null; // YYYY-MM
  timeline: Array<{ month: string; remaining: number }>;
}

export interface ExtractedFinanceDocument {
  documentType: 'fatura_cartao' | 'conta_fixa' | 'gasto_variavel' | 'comprovante';
  issuerName: string;
  matchedCardSlug?: string | null;
  amount: number | null;
  dueDate: string | null; // YYYY-MM-DD
  referenceMonth: string | null; // YYYY-MM
  confidence: number; // 0..1
  needsReviewFields: string[];
  summary: string;
  lineItems: Array<{ description: string; amount: number; date?: string }>;
}

export interface UploadDiffPreview {
  operation: 'create_invoice' | 'update_invoice' | 'create_variable' | 'update_fixed';
  targetLabel: string;
  targetId?: string | null;
  cardId?: string | null;
  referenceMonth?: string | null;
  dueDate?: string | null;
  issuerName: string;
  previousAmount: number | null;
  nextAmount: number | null;
  confidence: number;
  needsReview: boolean;
  needsReviewFields: string[];
  summary: string;
  lineItems: Array<{ description: string; amount: number; date?: string }>;
}
