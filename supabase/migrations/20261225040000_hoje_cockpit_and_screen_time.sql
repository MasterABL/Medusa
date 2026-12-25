-- Rodada 1 & 2: Cockpit HOJE + Tempo de Tela Android + Registro Automático de Compras com Desfazer
CREATE TABLE IF NOT EXISTS public.android_screen_time (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_key text NOT NULL DEFAULT 'abimael',
  usage_date date NOT NULL,
  tiktok_minutes integer NOT NULL DEFAULT 0,
  instagram_minutes integer NOT NULL DEFAULT 0,
  youtube_minutes integer NOT NULL DEFAULT 0,
  limit_minutes integer NOT NULL DEFAULT 60,
  shield_active boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_key, usage_date)
);

ALTER TABLE public.android_screen_time ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.hoje_daily_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_key text NOT NULL DEFAULT 'abimael',
  metric_date date NOT NULL,
  water_ml integer NOT NULL DEFAULT 0,
  water_goal_ml integer NOT NULL DEFAULT 2500,
  focus_minutes integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_key, metric_date)
);

ALTER TABLE public.hoje_daily_metrics ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.android_pending_expenses
  ADD COLUMN IF NOT EXISTS finance_expense_id uuid;

DO $$
DECLARE
  c_name text;
BEGIN
  SELECT conname INTO c_name
  FROM pg_constraint
  WHERE conrelid = 'public.android_pending_expenses'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) ILIKE '%status%';
  IF c_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.android_pending_expenses DROP CONSTRAINT %I', c_name);
  END IF;
END $$;

ALTER TABLE public.android_pending_expenses
  ADD CONSTRAINT android_pending_expenses_status_check
  CHECK (status IN ('pending', 'confirmed', 'ignored', 'auto_recorded', 'undone'));
