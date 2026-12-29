-- Migração revisável (NÃO aplicada automaticamente em produção)
-- Frente: Intelligence & Reliability (branch feat/intelligence-reliability-core)
-- Objetivo: persistência segura (RLS fail-closed) para memória evolutiva, auditoria explicável do Guardian
-- e expiração opcional de jobs do Medusa Vivo.

CREATE TABLE IF NOT EXISTS public.medusa_memory_entries (
  id text PRIMARY KEY,
  owner_key text NOT NULL DEFAULT 'abimael',
  domain text NOT NULL,
  memory_key text NOT NULL,
  context text NOT NULL DEFAULT '',
  value text NOT NULL,
  source text NOT NULL CHECK (source IN ('explicit', 'inferred')),
  confidence numeric(3, 2) NOT NULL DEFAULT 1.00,
  expires_at timestamptz,
  replaced_entry_id text,
  origin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_key, domain, memory_key)
);

CREATE INDEX IF NOT EXISTS idx_medusa_memory_owner_domain
  ON public.medusa_memory_entries (owner_key, domain, updated_at DESC);

ALTER TABLE public.medusa_memory_entries ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'medusa_memory_entries' AND policyname = 'deny_anon_memory_entries'
  ) THEN
    CREATE POLICY deny_anon_memory_entries
      ON public.medusa_memory_entries FOR ALL TO anon USING (false) WITH CHECK (false);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.medusa_guardian_audit_log (
  id text PRIMARY KEY,
  owner_key text NOT NULL DEFAULT 'abimael',
  actor_agent text NOT NULL,
  required_level text NOT NULL CHECK (required_level IN ('L1', 'L2', 'L3')),
  what text NOT NULL,
  why text NOT NULL,
  evidence_basis text NOT NULL,
  authorization_used text NOT NULL,
  allowed boolean NOT NULL,
  reversible boolean NOT NULL DEFAULT false,
  rollback_hint text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_medusa_guardian_audit_created
  ON public.medusa_guardian_audit_log (owner_key, created_at DESC);

ALTER TABLE public.medusa_guardian_audit_log ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'medusa_guardian_audit_log' AND policyname = 'deny_anon_guardian_audit'
  ) THEN
    CREATE POLICY deny_anon_guardian_audit
      ON public.medusa_guardian_audit_log FOR ALL TO anon USING (false) WITH CHECK (false);
  END IF;
END $$;

ALTER TABLE public.personal_os_jobs
  ADD COLUMN IF NOT EXISTS expires_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_personal_os_jobs_expires_at
  ON public.personal_os_jobs (expires_at)
  WHERE expires_at IS NOT NULL AND status IN ('queued', 'dead_letter');

CREATE INDEX IF NOT EXISTS idx_medusa_memory_expires_at
  ON public.medusa_memory_entries (expires_at)
  WHERE expires_at IS NOT NULL;

-- ============================================================================
-- ROLLBACK PLAN (manual, caso seja necessário reverter esta migração):
--   DROP INDEX IF EXISTS public.idx_medusa_memory_expires_at;
--   DROP INDEX IF EXISTS public.idx_personal_os_jobs_expires_at;
--   ALTER TABLE public.personal_os_jobs DROP COLUMN IF EXISTS expires_at;
--   DROP TABLE IF EXISTS public.medusa_guardian_audit_log;
--   DROP TABLE IF EXISTS public.medusa_memory_entries;
-- ============================================================================
