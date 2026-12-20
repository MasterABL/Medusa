-- ==============================================================================
-- MEDUSA PERSONAL LIFE OS — MIGRATION: LEARNING OS, AGENDA & HOJE EVOLUTION
-- Migration: 20261101000000_personal_os_learning_agenda.sql
-- Description: Tabelas oficiais para Sessões de Foco Líquido, Cursos AAC (120h),
--              Checklists Interativos, Replanejamento do Dia, Dossiê CEBAS/ProUni
--              e Pipeline de Estágios.
-- Compliance: RLS obrigatório, políticas por auth.uid() e declarações explícitas
--             de GRANT SELECT, INSERT, UPDATE, DELETE para authenticated e service_role.
-- ==============================================================================

-- 1. TABELA: Sessões de Estudo e Modo Foco (Cálculo de tempo líquido real)
CREATE TABLE IF NOT EXISTS public.study_focus_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    track TEXT NOT NULL,
    topic TEXT NOT NULL,
    discipline TEXT,
    started_at TIMESTAMPTZ NOT NULL,
    ended_at TIMESTAMPTZ,
    paused_intervals JSONB NOT NULL DEFAULT '[]'::jsonb,
    accumulated_paused_seconds INTEGER NOT NULL DEFAULT 0,
    net_focus_seconds INTEGER NOT NULL DEFAULT 0,
    target_duration_seconds INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'in_progress',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.study_focus_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own focus sessions"
    ON public.study_focus_sessions
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.study_focus_sessions TO authenticated;
GRANT ALL ON TABLE public.study_focus_sessions TO service_role;

-- 2. TABELA: Catálogo e Progresso de Cursos AAC (Meta 120h) & Trilha Fiscal Tech
CREATE TABLE IF NOT EXISTS public.aac_courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    course_id TEXT NOT NULL,
    title TEXT NOT NULL,
    institution TEXT NOT NULL,
    track TEXT NOT NULL,
    hours NUMERIC NOT NULL,
    status TEXT NOT NULL DEFAULT 'planejado',
    target_date DATE,
    url TEXT,
    bullet_pt TEXT,
    bullet_en TEXT,
    grade TEXT,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT aac_courses_user_course_unique UNIQUE (user_id, course_id)
);

ALTER TABLE public.aac_courses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own aac courses"
    ON public.aac_courses
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.aac_courses TO authenticated;
GRANT ALL ON TABLE public.aac_courses TO service_role;

-- 3. TABELA: Checklists Interativos de Eventos e Tarefas
CREATE TABLE IF NOT EXISTS public.event_checklists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    event_or_task_id TEXT NOT NULL,
    item_key TEXT NOT NULL,
    title TEXT NOT NULL,
    is_checked BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT event_checklists_user_item_unique UNIQUE (user_id, event_or_task_id, item_key)
);

ALTER TABLE public.event_checklists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own event checklists"
    ON public.event_checklists
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.event_checklists TO authenticated;
GRANT ALL ON TABLE public.event_checklists TO service_role;

-- 4. TABELA: Replanejamento Instantâneo do Dia (Ajustar Meu Dia)
CREATE TABLE IF NOT EXISTS public.day_focus_adjustments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    mode TEXT NOT NULL DEFAULT 'completo',
    target_task_id TEXT,
    moved_task_ids JSONB DEFAULT '[]'::jsonb,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT day_focus_adjustments_user_date_unique UNIQUE (user_id, date)
);

ALTER TABLE public.day_focus_adjustments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own day focus adjustments"
    ON public.day_focus_adjustments
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.day_focus_adjustments TO authenticated;
GRANT ALL ON TABLE public.day_focus_adjustments TO service_role;

-- 5. TABELA: Dossiê de Bolsas 100% (CEBAS/ProUni)
CREATE TABLE IF NOT EXISTS public.cebas_dossier_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    item_key TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'documento_familiar',
    is_ready BOOLEAN NOT NULL DEFAULT false,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT cebas_dossier_user_item_unique UNIQUE (user_id, item_key)
);

ALTER TABLE public.cebas_dossier_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own cebas dossier"
    ON public.cebas_dossier_items
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.cebas_dossier_items TO authenticated;
GRANT ALL ON TABLE public.cebas_dossier_items TO service_role;

-- 6. TABELA: Pipeline de Estágios (Jundiaí, Campinas e Região)
CREATE TABLE IF NOT EXISTS public.internship_pipeline (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    company TEXT NOT NULL,
    role TEXT NOT NULL,
    location TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'interesse',
    url TEXT,
    salary_benefits TEXT,
    notes TEXT,
    applied_at DATE,
    interview_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.internship_pipeline ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own internship pipeline"
    ON public.internship_pipeline
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.internship_pipeline TO authenticated;
GRANT ALL ON TABLE public.internship_pipeline TO service_role;
