-- ============================================================================
-- MEDUSA FINANCE OS — V3: ISOLAMENTO DE MÊS, BENEFÍCIOS (VA + PRÊMIO) & PAYDAY
-- ============================================================================

ALTER TABLE public.finance_settings
  ADD COLUMN IF NOT EXISTS balance_anchor_month TEXT NOT NULL DEFAULT '2027-01',
  ADD COLUMN IF NOT EXISTS balance_purpose TEXT NOT NULL DEFAULT 'Faculdade, Mãe e Pai',
  ADD COLUMN IF NOT EXISTS va_amount NUMERIC(12,2) NOT NULL DEFAULT 230.00,
  ADD COLUMN IF NOT EXISTS va_pass_through_mother BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS monthly_premium_amount NUMERIC(12,2) NOT NULL DEFAULT 150.00;

ALTER TABLE public.finance_credit_cards
  ADD COLUMN IF NOT EXISTS planned_pay_day INTEGER CHECK (planned_pay_day BETWEEN 1 AND 31);

-- Atualiza configurações reais do Abimael (VA R$ 230 -> Mãe, Prêmio R$ 150/mês, Virada isolada em 2027-01)
UPDATE public.finance_settings
SET
  balance_anchor_month = '2027-01',
  balance_purpose = 'Faculdade, Mãe e Pai',
  va_amount = 230.00,
  va_pass_through_mother = true,
  monthly_premium_amount = 150.00,
  updated_at = NOW()
WHERE owner_key = 'abimael';

-- PicPay: vencimento oficial dia 25, pagamento planejado dia 30 (salário d30)
UPDATE public.finance_credit_cards
SET planned_pay_day = 30
WHERE owner_key = 'abimael' AND slug = 'picpay';
