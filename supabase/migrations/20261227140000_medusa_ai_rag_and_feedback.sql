-- Fase B: Memória Vetorial (pgvector) isolada por domínio + Loop de Feedback da Medusa IA
-- Regra de segurança: work_restricted / dados corporativos sigilosos da TOPPAN NÃO são aceitos pelo CHECK de domínio.
-- RLS 100% fail-closed (service_role only).

CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;

CREATE TABLE IF NOT EXISTS public.medusa_ai_memory_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_key text NOT NULL DEFAULT 'abimael',
  domain text NOT NULL CHECK (
    domain IN (
      'general',
      'routine_preferences',
      'finance_rules',
      'education_adm',
      'education_enem',
      'education_english'
    )
  ),
  source_key text NOT NULL,
  title text NOT NULL,
  content text NOT NULL,
  embedding extensions.vector(768),
  embedding_model text NOT NULL DEFAULT 'gemini-embedding-001',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_key, source_key)
);

CREATE INDEX IF NOT EXISTS idx_medusa_ai_memory_owner_domain
  ON public.medusa_ai_memory_chunks (owner_key, domain);

CREATE INDEX IF NOT EXISTS idx_medusa_ai_memory_embedding_hnsw
  ON public.medusa_ai_memory_chunks
  USING hnsw (embedding extensions.vector_cosine_ops);

ALTER TABLE public.medusa_ai_memory_chunks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service_role_only_medusa_ai_memory_chunks" ON public.medusa_ai_memory_chunks;
CREATE POLICY "service_role_only_medusa_ai_memory_chunks"
  ON public.medusa_ai_memory_chunks
  FOR ALL
  USING ((SELECT auth.role()) = 'service_role')
  WITH CHECK ((SELECT auth.role()) = 'service_role');

CREATE TABLE IF NOT EXISTS public.medusa_ai_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_key text NOT NULL DEFAULT 'abimael',
  domain text NOT NULL DEFAULT 'general',
  rating text NOT NULL CHECK (rating IN ('up', 'down')),
  user_prompt text NOT NULL,
  ai_response text NOT NULL,
  correction_note text,
  provider text,
  model text,
  promoted_to_memory boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_medusa_ai_feedback_owner_created
  ON public.medusa_ai_feedback (owner_key, created_at DESC);

ALTER TABLE public.medusa_ai_feedback ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service_role_only_medusa_ai_feedback" ON public.medusa_ai_feedback;
CREATE POLICY "service_role_only_medusa_ai_feedback"
  ON public.medusa_ai_feedback
  FOR ALL
  USING ((SELECT auth.role()) = 'service_role')
  WITH CHECK ((SELECT auth.role()) = 'service_role');

CREATE OR REPLACE FUNCTION public.match_medusa_ai_memory(
  p_owner_key text,
  p_domains text[],
  p_query_embedding extensions.vector(768),
  p_match_count int DEFAULT 4,
  p_min_similarity float DEFAULT 0.50
)
RETURNS TABLE (
  id uuid,
  domain text,
  source_key text,
  title text,
  content text,
  similarity float
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT
    m.id,
    m.domain,
    m.source_key,
    m.title,
    m.content,
    1 - (m.embedding <=> p_query_embedding) AS similarity
  FROM public.medusa_ai_memory_chunks m
  WHERE m.owner_key = p_owner_key
    AND m.domain = ANY(p_domains)
    AND m.embedding IS NOT NULL
    AND (1 - (m.embedding <=> p_query_embedding)) >= p_min_similarity
  ORDER BY m.embedding <=> p_query_embedding ASC
  LIMIT GREATEST(1, LEAST(p_match_count, 8));
$$;

REVOKE ALL ON FUNCTION public.match_medusa_ai_memory(text, text[], extensions.vector, int, float) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.match_medusa_ai_memory(text, text[], extensions.vector, int, float) TO service_role;
