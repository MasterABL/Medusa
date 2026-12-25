-- Motor de Aprendizado Adaptativo + Memória de Lugares Visitados (RLS fail-closed)
CREATE TABLE IF NOT EXISTS public.medusa_user_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_key text NOT NULL DEFAULT 'abimael',
  event_type text NOT NULL,
  domain text NOT NULL DEFAULT 'hoje',
  target_key text NOT NULL,
  duration_sec integer DEFAULT 0,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_medusa_user_signals_owner_created
  ON public.medusa_user_signals (owner_key, created_at DESC);

ALTER TABLE public.medusa_user_signals ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.medusa_saved_places (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_key text NOT NULL DEFAULT 'abimael',
  label text NOT NULL,
  address text NOT NULL,
  category text NOT NULL DEFAULT 'geral',
  latitude double precision,
  longitude double precision,
  visit_count integer NOT NULL DEFAULT 1,
  is_favorite boolean NOT NULL DEFAULT false,
  last_visited_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_key, address)
);

ALTER TABLE public.medusa_saved_places ENABLE ROW LEVEL SECURITY;
