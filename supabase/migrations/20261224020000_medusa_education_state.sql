-- ==============================================================================
-- MEDUSA LOTE A (P0) — PERSISTÊNCIA REAL DA GUIA EDUCAÇÃO NO SUPABASE
-- Migration: 20261224020000_medusa_education_state.sql
-- Purpose: Eliminar perda de estado no F5 (notas, aula interrompida, revisões,
--          prazos, módulos concluídos e Modo Férias/Normal) e espelhar PC + celular.
-- Security: RLS ativo, zero acesso direto para anon, acesso servidor via RPC
--           SECURITY DEFINER validada pelo mesmo SHA-256 em private.ia_hub_secrets.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.medusa_education_state (
    owner_key TEXT PRIMARY KEY DEFAULT 'abimael',
    active_track TEXT NOT NULL DEFAULT 'faculdade',
    active_module_id TEXT,
    study_mode TEXT NOT NULL DEFAULT 'ferias',
    interrupted_session JSONB,
    notes JSONB NOT NULL DEFAULT '[]'::jsonb,
    deadlines JSONB NOT NULL DEFAULT '[]'::jsonb,
    completed_modules JSONB NOT NULL DEFAULT '[]'::jsonb,
    session_history JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT medusa_education_study_mode_check CHECK (study_mode IN ('ferias', 'normal', 'pausa'))
);

ALTER TABLE public.medusa_education_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.medusa_education_state FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.medusa_education_state TO authenticated;
GRANT ALL ON TABLE public.medusa_education_state TO service_role;

DROP POLICY IF EXISTS "Authenticated manage medusa_education_state" ON public.medusa_education_state;
CREATE POLICY "Authenticated manage medusa_education_state"
    ON public.medusa_education_state
    FOR ALL TO authenticated
    USING (true)
    WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.medusa_education_state_exec(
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
    v_owner TEXT := coalesce(nullif(trim(p_payload->>'owner_key'), ''), 'abimael');
    v_row RECORD;
BEGIN
    SELECT secret_hash INTO v_expected_hash
    FROM private.ia_hub_secrets
    WHERE key = 'server_db_secret';

    v_given_hash := encode(sha256(convert_to(coalesce(p_db_secret, ''), 'UTF8')), 'hex');

    IF v_expected_hash IS NULL OR v_given_hash <> v_expected_hash THEN
        RAISE EXCEPTION 'unauthorized' USING ERRCODE = '28000';
    END IF;

    IF p_action = 'load' THEN
        SELECT * INTO v_row FROM public.medusa_education_state WHERE owner_key = v_owner LIMIT 1;
        IF NOT FOUND THEN
            RETURN jsonb_build_object('ok', true, 'state', NULL);
        END IF;
        RETURN jsonb_build_object('ok', true, 'state', to_jsonb(v_row));

    ELSIF p_action = 'save' THEN
        INSERT INTO public.medusa_education_state (
            owner_key, active_track, active_module_id, study_mode,
            interrupted_session, notes, deadlines, completed_modules, session_history, updated_at
        ) VALUES (
            v_owner,
            coalesce(nullif(trim(p_payload->>'active_track'), ''), 'faculdade'),
            nullif(trim(p_payload->>'active_module_id'), ''),
            coalesce(nullif(trim(p_payload->>'study_mode'), ''), 'ferias'),
            CASE WHEN p_payload ? 'interrupted_session' THEN p_payload->'interrupted_session' ELSE NULL END,
            CASE WHEN jsonb_typeof(p_payload->'notes') = 'array' THEN p_payload->'notes' ELSE '[]'::jsonb END,
            CASE WHEN jsonb_typeof(p_payload->'deadlines') = 'array' THEN p_payload->'deadlines' ELSE '[]'::jsonb END,
            CASE WHEN jsonb_typeof(p_payload->'completed_modules') = 'array' THEN p_payload->'completed_modules' ELSE '[]'::jsonb END,
            CASE WHEN jsonb_typeof(p_payload->'session_history') = 'array' THEN p_payload->'session_history' ELSE '[]'::jsonb END,
            now()
        )
        ON CONFLICT (owner_key) DO UPDATE SET
            active_track = CASE WHEN p_payload ? 'active_track' AND nullif(trim(p_payload->>'active_track'), '') IS NOT NULL THEN trim(p_payload->>'active_track') ELSE public.medusa_education_state.active_track END,
            active_module_id = CASE WHEN p_payload ? 'active_module_id' THEN nullif(trim(p_payload->>'active_module_id'), '') ELSE public.medusa_education_state.active_module_id END,
            study_mode = CASE WHEN p_payload ? 'study_mode' AND (p_payload->>'study_mode') IN ('ferias', 'normal', 'pausa') THEN p_payload->>'study_mode' ELSE public.medusa_education_state.study_mode END,
            interrupted_session = CASE WHEN p_payload ? 'interrupted_session' THEN p_payload->'interrupted_session' ELSE public.medusa_education_state.interrupted_session END,
            notes = CASE WHEN p_payload ? 'notes' AND jsonb_typeof(p_payload->'notes') = 'array' THEN p_payload->'notes' ELSE public.medusa_education_state.notes END,
            deadlines = CASE WHEN p_payload ? 'deadlines' AND jsonb_typeof(p_payload->'deadlines') = 'array' THEN p_payload->'deadlines' ELSE public.medusa_education_state.deadlines END,
            completed_modules = CASE WHEN p_payload ? 'completed_modules' AND jsonb_typeof(p_payload->'completed_modules') = 'array' THEN p_payload->'completed_modules' ELSE public.medusa_education_state.completed_modules END,
            session_history = CASE WHEN p_payload ? 'session_history' AND jsonb_typeof(p_payload->'session_history') = 'array' THEN p_payload->'session_history' ELSE public.medusa_education_state.session_history END,
            updated_at = now()
        RETURNING * INTO v_row;

        RETURN jsonb_build_object('ok', true, 'state', to_jsonb(v_row));
    ELSE
        RETURN jsonb_build_object('ok', false, 'error', 'Ação inválida');
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.medusa_education_state_exec(TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.medusa_education_state_exec(TEXT, TEXT, JSONB) TO anon, authenticated, service_role;
