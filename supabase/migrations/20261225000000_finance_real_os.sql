-- ============================================================================
-- MEDUSA FINANCE OS — Schema Versionado (P0 + P1 + P2)
-- Regra R1: 100% Supabase, RLS ligada, acesso exclusivo via service_role
-- (route handlers Next.js protegidos por sessão Opção A + owner_key='abimael').
-- ============================================================================

-- 1. Configurações financeiras do dono (salário dias 15/30, saldo, plano 2027, decisões)
CREATE TABLE IF NOT EXISTS public.finance_settings (
  owner_key TEXT PRIMARY KEY DEFAULT 'abimael',
  current_balance NUMERIC(12,2) NOT NULL DEFAULT 282.76,
  salary_day_15 NUMERIC(12,2) NOT NULL DEFAULT 759.00,
  salary_day_30 NUMERIC(12,2) NOT NULL DEFAULT 759.00,
  payday_1 SMALLINT NOT NULL DEFAULT 15 CHECK (payday_1 BETWEEN 1 AND 31),
  payday_2 SMALLINT NOT NULL DEFAULT 30 CHECK (payday_2 BETWEEN 1 AND 31),
  plan_2027_monthly_commitment NUMERIC(12,2) NOT NULL DEFAULT 400.00,
  plan_2027_start_month TEXT NOT NULL DEFAULT '2027-01',
  smartfit_status TEXT NOT NULL DEFAULT 'concluido',
  tim_status TEXT NOT NULL DEFAULT 'em_analise',
  tim_notes TEXT NOT NULL DEFAULT '',
  clt_confirmed BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Contas Fixas (compromissos recorrentes estáveis)
CREATE TABLE IF NOT EXISTS public.finance_fixed_bills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_key TEXT NOT NULL DEFAULT 'abimael',
  name TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (amount >= 0),
  due_day SMALLINT NOT NULL DEFAULT 10 CHECK (due_day BETWEEN 1 AND 31),
  category TEXT NOT NULL DEFAULT 'essencial',
  is_active BOOLEAN NOT NULL DEFAULT true,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_finance_fixed_owner ON public.finance_fixed_bills (owner_key, is_active, due_day);

-- 3. Gastos Variáveis (compromissos flutuantes com DIA ESCOLHIDO pelo usuário)
CREATE TABLE IF NOT EXISTS public.finance_variable_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_key TEXT NOT NULL DEFAULT 'abimael',
  name TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
  committed_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reference_month TEXT NOT NULL DEFAULT to_char(CURRENT_DATE, 'YYYY-MM'),
  category TEXT NOT NULL DEFAULT 'geral',
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'ai_upload', 'pluggy')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_finance_var_owner_month ON public.finance_variable_expenses (owner_key, reference_month, committed_date);

-- 4. Cartões de Crédito (Inter, Nubank, PicPay, etc.)
CREATE TABLE IF NOT EXISTS public.finance_credit_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_key TEXT NOT NULL DEFAULT 'abimael',
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  brand_color TEXT NOT NULL DEFAULT '#71DBD2',
  closing_day SMALLINT NOT NULL DEFAULT 18 CHECK (closing_day BETWEEN 1 AND 31),
  due_day SMALLINT NOT NULL DEFAULT 25 CHECK (due_day BETWEEN 1 AND 31),
  credit_limit NUMERIC(12,2) NOT NULL DEFAULT 1000.00 CHECK (credit_limit >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (owner_key, slug)
);

-- 5. Faturas Mensais (ciclo próprio: aberta -> fechada -> paga)
CREATE TABLE IF NOT EXISTS public.finance_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_key TEXT NOT NULL DEFAULT 'abimael',
  card_id UUID NOT NULL REFERENCES public.finance_credit_cards(id) ON DELETE CASCADE,
  reference_month TEXT NOT NULL, -- YYYY-MM
  amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (amount >= 0),
  closing_date DATE,
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta', 'fechada', 'paga')),
  paid_at TIMESTAMPTZ,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (card_id, reference_month)
);
CREATE INDEX IF NOT EXISTS idx_finance_invoices_owner_month ON public.finance_invoices (owner_key, reference_month, status);

-- 6. Dívidas Programadas (ex.: Dívida com o pai — amortização com progresso)
CREATE TABLE IF NOT EXISTS public.finance_debts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_key TEXT NOT NULL DEFAULT 'abimael',
  slug TEXT,
  name TEXT NOT NULL,
  total_amount NUMERIC(12,2) NOT NULL CHECK (total_amount >= 0),
  monthly_installment NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (monthly_installment >= 0),
  total_installments INTEGER NOT NULL DEFAULT 1 CHECK (total_installments >= 1),
  paid_installments INTEGER NOT NULL DEFAULT 0 CHECK (paid_installments >= 0),
  due_day SMALLINT NOT NULL DEFAULT 15 CHECK (due_day BETWEEN 1 AND 31),
  is_paid_off BOOLEAN NOT NULL DEFAULT false,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (owner_key, slug)
);

-- 7. Metas / Direção (ex.: Meta Óculos, Reserva 2027 — ficam FORA da subtração da equação)
CREATE TABLE IF NOT EXISTS public.finance_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_key TEXT NOT NULL DEFAULT 'abimael',
  slug TEXT,
  name TEXT NOT NULL,
  target_amount NUMERIC(12,2) NOT NULL CHECK (target_amount >= 0),
  current_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (current_amount >= 0),
  target_date DATE,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (owner_key, slug)
);

-- 8. Uploads Inteligentes de Faturas / Comprovantes (P1)
CREATE TABLE IF NOT EXISTS public.finance_document_uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_key TEXT NOT NULL DEFAULT 'abimael',
  storage_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'uploaded' CHECK (status IN ('uploaded', 'analyzing', 'preview_ready', 'confirmed', 'discarded', 'failed')),
  extracted_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  diff_preview JSONB NOT NULL DEFAULT '{}'::jsonb,
  error_message TEXT,
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_finance_uploads_owner ON public.finance_document_uploads (owner_key, created_at DESC);

-- 9. Pluggy Vivo Multi-Banco (P2 — itemIds, contas e lançamentos no Supabase, nunca no client)
CREATE TABLE IF NOT EXISTS public.finance_pluggy_connections (
  item_id TEXT PRIMARY KEY,
  owner_key TEXT NOT NULL DEFAULT 'abimael',
  connector_id INTEGER,
  connector_name TEXT NOT NULL DEFAULT 'Instituição',
  connector_color TEXT,
  status TEXT NOT NULL DEFAULT 'UPDATING', -- UPDATED, WAITING_USER_INPUT, LOGIN_ERROR, OUTDATED, UPDATING
  execution_status TEXT,
  error_message TEXT,
  is_sandbox BOOLEAN NOT NULL DEFAULT false,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.finance_pluggy_accounts (
  account_id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL REFERENCES public.finance_pluggy_connections(item_id) ON DELETE CASCADE,
  owner_key TEXT NOT NULL DEFAULT 'abimael',
  name TEXT NOT NULL,
  account_type TEXT NOT NULL DEFAULT 'BANK',
  subtype TEXT,
  balance NUMERIC(14,2) NOT NULL DEFAULT 0,
  currency_code TEXT NOT NULL DEFAULT 'BRL',
  credit_limit NUMERIC(14,2),
  available_credit_limit NUMERIC(14,2),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_pluggy_accounts_item ON public.finance_pluggy_accounts (owner_key, item_id);

CREATE TABLE IF NOT EXISTS public.finance_pluggy_transactions (
  transaction_id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES public.finance_pluggy_accounts(account_id) ON DELETE CASCADE,
  item_id TEXT NOT NULL REFERENCES public.finance_pluggy_connections(item_id) ON DELETE CASCADE,
  owner_key TEXT NOT NULL DEFAULT 'abimael',
  description TEXT NOT NULL,
  amount NUMERIC(14,2) NOT NULL,
  tx_date DATE NOT NULL,
  category TEXT,
  tx_type TEXT, -- DEBIT / CREDIT
  status TEXT,
  currency_code TEXT NOT NULL DEFAULT 'BRL',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_pluggy_tx_owner_date ON public.finance_pluggy_transactions (owner_key, tx_date DESC);

-- Migrar eventuais itens já cadastrados em private.medusa_pluggy_items
INSERT INTO public.finance_pluggy_connections (item_id, owner_key, connector_name, status, created_at)
SELECT item_id, owner_key, coalesce(nullif(trim(connector_name), ''), 'Open Finance'), 'OUTDATED', created_at
FROM private.medusa_pluggy_items
ON CONFLICT (item_id) DO NOTHING;

-- ============================================================================
-- RLS + LOCKDOWN TOTAL (Defense in Depth — ZERO acesso anon/authenticated)
-- ============================================================================
ALTER TABLE public.finance_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_fixed_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_variable_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_credit_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_debts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_document_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_pluggy_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_pluggy_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_pluggy_transactions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
  public.finance_settings,
  public.finance_fixed_bills,
  public.finance_variable_expenses,
  public.finance_credit_cards,
  public.finance_invoices,
  public.finance_debts,
  public.finance_goals,
  public.finance_document_uploads,
  public.finance_pluggy_connections,
  public.finance_pluggy_accounts,
  public.finance_pluggy_transactions
FROM PUBLIC, anon, authenticated;

GRANT ALL ON TABLE
  public.finance_settings,
  public.finance_fixed_bills,
  public.finance_variable_expenses,
  public.finance_credit_cards,
  public.finance_invoices,
  public.finance_debts,
  public.finance_goals,
  public.finance_document_uploads,
  public.finance_pluggy_connections,
  public.finance_pluggy_accounts,
  public.finance_pluggy_transactions
TO service_role;

-- ============================================================================
-- STORAGE BUCKET PRIVADO (P1 — Faturas e Comprovantes)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'finance-documents',
  'finance-documents',
  false,
  5242880,
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

-- ============================================================================
-- SEED INICIAL COM OS DADOS REAIS DO ABIMAEL (100% editáveis/deletáveis na UI)
-- Executado somente se finance_settings ainda não existir (idempotente).
-- ============================================================================
DO $$
DECLARE
  v_seeded BOOLEAN;
  v_inter_id UUID;
  v_nubank_id UUID;
  v_picpay_id UUID;
BEGIN
  SELECT EXISTS(SELECT 1 FROM public.finance_settings WHERE owner_key = 'abimael') INTO v_seeded;
  IF NOT v_seeded THEN
    INSERT INTO public.finance_settings (
      owner_key, current_balance, salary_day_15, salary_day_30, payday_1, payday_2,
      plan_2027_monthly_commitment, plan_2027_start_month, smartfit_status, tim_status, clt_confirmed
    ) VALUES (
      'abimael', 282.76, 759.00, 759.00, 15, 30,
      450.00, '2027-01', 'concluido', 'em_analise', false
    );

    -- Contas Fixas iniciais
    INSERT INTO public.finance_fixed_bills (owner_key, name, amount, due_day, category, is_active, notes) VALUES
      ('abimael', 'Faculdade (ADM · Cruzeiro do Sul)', 270.00, 10, 'essencial', true, 'Libera 3º semestre em 10/01'),
      ('abimael', 'Internet', 70.00, 15, 'essencial', true, 'Vence todo dia 15'),
      ('abimael', 'Aluguel', 150.00, 30, 'essencial', true, 'Final do mês'),
      ('abimael', 'Assinaturas', 100.00, 20, 'revisar', true, 'Revisar cortes para 2027'),
      ('abimael', 'Smart Fit (Academia)', 150.00, 21, 'cortar', false, 'Cancelada em 21/12');

    -- Cartões
    INSERT INTO public.finance_credit_cards (owner_key, slug, name, brand_color, closing_day, due_day, credit_limit)
    VALUES ('abimael', 'inter', 'Banco Inter', '#FF7A00', 5, 12, 1200.00)
    RETURNING id INTO v_inter_id;

    INSERT INTO public.finance_credit_cards (owner_key, slug, name, brand_color, closing_day, due_day, credit_limit)
    VALUES ('abimael', 'nubank', 'Nubank', '#8A05BE', 8, 15, 1000.00)
    RETURNING id INTO v_nubank_id;

    INSERT INTO public.finance_credit_cards (owner_key, slug, name, brand_color, closing_day, due_day, credit_limit)
    VALUES ('abimael', 'picpay', 'PicPay', '#11C76F', 18, 25, 800.00)
    RETURNING id INTO v_picpay_id;

    -- Faturas Jan–Mai 2027 (com ciclo próprio)
    INSERT INTO public.finance_invoices (owner_key, card_id, reference_month, amount, closing_date, due_date, status) VALUES
      ('abimael', v_inter_id,  '2027-01', 750.80, '2027-01-05', '2027-01-12', 'fechada'),
      ('abimael', v_inter_id,  '2027-02', 401.05, '2027-02-05', '2027-02-12', 'aberta'),
      ('abimael', v_inter_id,  '2027-03', 306.34, '2027-03-05', '2027-03-12', 'aberta'),
      ('abimael', v_nubank_id, '2027-01', 547.86, '2027-01-08', '2027-01-15', 'fechada'),
      ('abimael', v_nubank_id, '2027-02', 332.67, '2027-02-08', '2027-02-15', 'aberta'),
      ('abimael', v_nubank_id, '2027-03', 133.65, '2027-03-08', '2027-03-15', 'aberta'),
      ('abimael', v_nubank_id, '2027-04',  36.80, '2027-04-08', '2027-04-15', 'aberta'),
      ('abimael', v_nubank_id, '2027-05',  36.80, '2027-05-08', '2027-05-15', 'aberta'),
      ('abimael', v_picpay_id, '2026-12', 309.00, '2026-12-18', '2026-12-25', 'fechada'),
      ('abimael', v_picpay_id, '2027-01', 309.00, '2027-01-18', '2027-01-25', 'aberta'),
      ('abimael', v_picpay_id, '2027-02', 309.00, '2027-02-18', '2027-02-25', 'aberta'),
      ('abimael', v_picpay_id, '2027-03', 309.00, '2027-03-18', '2027-03-25', 'aberta'),
      ('abimael', v_picpay_id, '2027-04', 309.00, '2027-04-18', '2027-04-25', 'aberta');

    -- Dívida com o pai
    INSERT INTO public.finance_debts (
      owner_key, slug, name, total_amount, monthly_installment, total_installments, paid_installments, due_day, notes
    ) VALUES (
      'abimael', 'divida-pai', 'Dívida com o pai', 292.00, 146.00, 2, 0, 30, 'Quitar assim que as faturas aliviarem'
    );

    -- Metas (direção, fora da subtração)
    INSERT INTO public.finance_goals (owner_key, slug, name, target_amount, current_amount, target_date, notes) VALUES
      ('abimael', 'meta-oculos', 'Óculos novos', 700.00, 0.00, '2027-03-31', 'Faixa estimada R$ 600–800'),
      ('abimael', 'reserva-2027', 'Reserva 2027', 3000.00, 0.00, '2027-12-31', 'Fundo pós-quitação das dívidas');
  END IF;
END $$;
