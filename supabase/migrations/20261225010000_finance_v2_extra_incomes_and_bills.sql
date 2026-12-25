-- ============================================================================
-- MEDUSA FINANCE V2 — Entradas Extras, Saldo Inicial na Equação, Pluggy /bills
-- ============================================================================

-- 1. Entradas adicionais / extras (13º, freela, bônus, sobra, Pix recebido)
CREATE TABLE IF NOT EXISTS public.finance_extra_incomes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_key TEXT NOT NULL DEFAULT 'abimael',
  name TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
  received_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reference_month TEXT NOT NULL DEFAULT to_char(CURRENT_DATE, 'YYYY-MM'),
  category TEXT NOT NULL DEFAULT 'extra',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_finance_extra_incomes_owner_month
  ON public.finance_extra_incomes (owner_key, reference_month, received_date);

ALTER TABLE public.finance_extra_incomes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.finance_extra_incomes FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.finance_extra_incomes TO service_role;

-- 2. Saldo inicial entra na Equação Viva por padrão + atualização para salário líquido real do Inter
ALTER TABLE public.finance_settings
  ADD COLUMN IF NOT EXISTS include_current_balance_in_equation BOOLEAN NOT NULL DEFAULT true;

UPDATE public.finance_settings
SET salary_day_15 = 648.40,
    salary_day_30 = 799.82,
    include_current_balance_in_equation = true,
    updated_at = now()
WHERE owner_key = 'abimael'
  AND salary_day_15 = 759.00
  AND salary_day_30 = 759.00;

-- 3. Suporte a sincronização oficial de faturas via Pluggy GET /bills
ALTER TABLE public.finance_invoices
  ADD COLUMN IF NOT EXISTS pluggy_bill_id TEXT,
  ADD COLUMN IF NOT EXISTS is_manual_override BOOLEAN NOT NULL DEFAULT false;
