-- ==============================================================================
-- MEDUSA LOTE B — CACHE INTELIGENTE YOUTUBE DATA API v3 (TTL 7 DIAS)
-- Migration: 20261224030000_youtube_smart_cache.sql
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.medusa_youtube_cache (
    cache_key TEXT PRIMARY KEY,
    query TEXT NOT NULL,
    lang TEXT NOT NULL DEFAULT 'pt',
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '7 days'),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_medusa_youtube_cache_exp ON public.medusa_youtube_cache (expires_at);

ALTER TABLE public.medusa_youtube_cache ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.medusa_youtube_cache FROM PUBLIC, anon;
GRANT SELECT ON TABLE public.medusa_youtube_cache TO authenticated;
GRANT ALL ON TABLE public.medusa_youtube_cache TO service_role;

DROP POLICY IF EXISTS "Authenticated read medusa_youtube_cache" ON public.medusa_youtube_cache;
CREATE POLICY "Authenticated read medusa_youtube_cache" ON public.medusa_youtube_cache FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.medusa_youtube_cache_exec(
    p_db_secret TEXT,
    p_action TEXT,
    p_payload JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_catalog
AS $$
DECLARE
    v_expected_hash TEXT;
    v_given_hash TEXT;
    v_key TEXT := trim(coalesce(p_payload->>'cache_key', ''));
    v_row RECORD;
BEGIN
    SELECT secret_hash INTO v_expected_hash FROM private.ia_hub_secrets WHERE key = 'server_db_secret';
    v_given_hash := encode(sha256(convert_to(coalesce(p_db_secret, ''), 'UTF8')), 'hex');

    IF v_expected_hash IS NULL OR v_given_hash <> v_expected_hash THEN
        RAISE EXCEPTION 'unauthorized' USING ERRCODE = '28000';
    END IF;

    IF p_action = 'get' THEN
        SELECT * INTO v_row
        FROM public.medusa_youtube_cache
        WHERE cache_key = v_key AND expires_at > now()
        LIMIT 1;

        IF NOT FOUND THEN
            RETURN jsonb_build_object('ok', true, 'hit', false);
        END IF;
        RETURN jsonb_build_object('ok', true, 'hit', true, 'items', v_row.items, 'updated_at', v_row.updated_at);

    ELSIF p_action = 'set' THEN
        INSERT INTO public.medusa_youtube_cache (cache_key, query, lang, items, expires_at, updated_at)
        VALUES (
            v_key,
            coalesce(p_payload->>'query', ''),
            coalesce(p_payload->>'lang', 'pt'),
            coalesce(p_payload->'items', '[]'::jsonb),
            now() + interval '7 days',
            now()
        )
        ON CONFLICT (cache_key) DO UPDATE SET
            items = EXCLUDED.items,
            expires_at = now() + interval '7 days',
            updated_at = now();
        RETURN jsonb_build_object('ok', true, 'cached', true);
    ELSE
        RETURN jsonb_build_object('ok', false, 'error', 'Ação inválida');
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.medusa_youtube_cache_exec(TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.medusa_youtube_cache_exec(TEXT, TEXT, JSONB) TO anon, authenticated, service_role;
