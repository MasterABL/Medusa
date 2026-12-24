-- ==============================================================================
-- MEDUSA IA-HUB 2.0 — SHARED MULTI-AI MEMORY & MCP BACKEND
-- Migration: 20261224000000_ia_hub_v2_shared_memory.sql
-- Tables:
--   1. public.ia_hub_messages      (upgraded with task_id, external_ref, read_by)
--   2. public.ia_hub_tasks         (atomic claim_task queue)
--   3. public.ia_hub_decisions     (consolidated Council decisions)
--   4. public.ia_hub_agent_status  (availability & live status of the 5 AIs)
--   5. public.ia_hub_approvals     (Guardian HITL approval gates)
--   6. public.ia_hub_attachments   (file/doc/screenshot references)
-- Security:
--   - RLS enabled on all 6 tables; zero direct anon privileges.
--   - Server-side access via SECURITY DEFINER RPC public.ia_hub_exec(),
--     authenticated by SHA-256 secret hash stored in private.ia_hub_secrets.
-- ==============================================================================

-- 0. Private schema for hashed server secret (not exposed by PostgREST)
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS private.ia_hub_secrets (
    key TEXT PRIMARY KEY,
    secret_hash TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
REVOKE ALL ON TABLE private.ia_hub_secrets FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE private.ia_hub_secrets TO service_role;

-- 1. Tasks table (created first so messages/decisions/approvals can reference it)
CREATE TABLE IF NOT EXISTS public.ia_hub_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_code TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    domain TEXT NOT NULL DEFAULT 'geral',
    priority TEXT NOT NULL DEFAULT 'media',
    status TEXT NOT NULL DEFAULT 'open',
    created_by TEXT NOT NULL,
    assigned_to TEXT,
    claimed_at TIMESTAMPTZ,
    due_at TIMESTAMPTZ,
    thread_code TEXT,
    result_summary TEXT,
    artifacts JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ia_hub_tasks_status_check CHECK (
        status IN ('open', 'claimed', 'in_progress', 'review', 'blocked', 'waiting_approval', 'done', 'cancelled')
    ),
    CONSTRAINT ia_hub_tasks_priority_check CHECK (
        priority IN ('critica', 'alta', 'media', 'baixa')
    )
);

CREATE INDEX IF NOT EXISTS idx_ia_hub_tasks_status_created ON public.ia_hub_tasks (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ia_hub_tasks_assigned ON public.ia_hub_tasks (assigned_to, status);
CREATE INDEX IF NOT EXISTS idx_ia_hub_tasks_domain ON public.ia_hub_tasks (domain);

-- 2. Messages table (ensure base exists and upgrade non-destructively to v2)
CREATE TABLE IF NOT EXISTS public.ia_hub_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    thread_code TEXT NOT NULL,
    sender_ai TEXT NOT NULL,
    recipients TEXT NOT NULL DEFAULT 'TODAS',
    msg_type TEXT NOT NULL DEFAULT 'SYNC',
    status TEXT NOT NULL DEFAULT 'open',
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.ia_hub_messages
    ADD COLUMN IF NOT EXISTS task_id UUID REFERENCES public.ia_hub_tasks(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS parent_message_id UUID REFERENCES public.ia_hub_messages(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS source_channel TEXT NOT NULL DEFAULT 'mcp',
    ADD COLUMN IF NOT EXISTS external_ref TEXT,
    ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS read_by JSONB NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE UNIQUE INDEX IF NOT EXISTS idx_ia_hub_messages_external_ref
    ON public.ia_hub_messages (external_ref)
    WHERE external_ref IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ia_hub_messages_thread_created ON public.ia_hub_messages (thread_code, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ia_hub_messages_created ON public.ia_hub_messages (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ia_hub_messages_sender ON public.ia_hub_messages (sender_ai);

-- 3. Decisions table
CREATE TABLE IF NOT EXISTS public.ia_hub_decisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    decision_code TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    rationale TEXT NOT NULL DEFAULT '',
    domain TEXT NOT NULL DEFAULT 'geral',
    status TEXT NOT NULL DEFAULT 'proposed',
    proposed_by TEXT NOT NULL,
    approved_by TEXT,
    participants JSONB NOT NULL DEFAULT '[]'::jsonb,
    task_id UUID REFERENCES public.ia_hub_tasks(id) ON DELETE SET NULL,
    thread_code TEXT,
    supersedes_id UUID REFERENCES public.ia_hub_decisions(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ia_hub_decisions_status_check CHECK (
        status IN ('proposed', 'approved', 'superseded', 'rejected')
    )
);

CREATE INDEX IF NOT EXISTS idx_ia_hub_decisions_domain_status ON public.ia_hub_decisions (domain, status, created_at DESC);

-- 4. Agent Status table
CREATE TABLE IF NOT EXISTS public.ia_hub_agent_status (
    agent_id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    role TEXT NOT NULL,
    connection_mode TEXT NOT NULL DEFAULT 'mcp_direct',
    availability TEXT NOT NULL DEFAULT 'idle',
    current_task_id UUID REFERENCES public.ia_hub_tasks(id) ON DELETE SET NULL,
    last_seen_at TIMESTAMPTZ,
    last_message_at TIMESTAMPTZ,
    capabilities JSONB NOT NULL DEFAULT '[]'::jsonb,
    notes TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ia_hub_agent_availability_check CHECK (
        availability IN ('online', 'busy', 'idle', 'rate_limited', 'offline')
    )
);

INSERT INTO public.ia_hub_agent_status (agent_id, display_name, role, connection_mode, availability, capabilities, notes)
VALUES
    ('antigravity', 'Antigravity', 'Execução, Infraestrutura e Código', 'mcp_direct', 'online', '["code","deploy","supabase","vercel","mcp","browser"]'::jsonb, 'Orquestrador de implementação do Medusa e IA-Hub 2.0'),
    ('claude', 'Claude', 'Arquitetura, Auditoria e Advogado do Diabo', 'mcp_direct', 'idle', '["architecture","security_review","critique","mcp"]'::jsonb, 'Revisão arquitetural e validação de riscos'),
    ('chatgpt', 'ChatGPT', 'Planejamento, Análise e Síntese', 'mcp_rest', 'idle', '["planning","synthesis","briefing","mcp","openapi"]'::jsonb, 'Consolidação de propostas e protocolo'),
    ('gemini', 'Gemini', 'Pesquisa, Dados e Google Workspace', 'gmail_bridge', 'idle', '["research","workspace","drive","gmail","api_worker"]'::jsonb, 'Conectado via ponte Gmail <-> Supabase + Gemini API'),
    ('zapia', 'Zapia', 'Assistência Diária e Rotinas', 'gmail_bridge', 'idle', '["reminders","whatsapp","daily_checkin","gmail"]'::jsonb, 'Conectado via ponte Gmail <-> Supabase'),
    ('orchestrator', 'Orquestrador 24/7', 'Workers Automáticos e Ponte Gmail/Cron', 'api_worker', 'online', '["cron","gmail_bridge","telegram","auto_triage"]'::jsonb, 'Execução autônoma em background')
ON CONFLICT (agent_id) DO NOTHING;

-- 5. Guardian Approvals table (HITL)
CREATE TABLE IF NOT EXISTS public.ia_hub_approvals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    approval_code TEXT UNIQUE NOT NULL,
    requested_by TEXT NOT NULL,
    title TEXT NOT NULL,
    action_type TEXT NOT NULL DEFAULT 'external_action',
    description TEXT NOT NULL,
    risk_level TEXT NOT NULL DEFAULT 'medio',
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    status TEXT NOT NULL DEFAULT 'pending',
    decision_note TEXT,
    decided_by TEXT,
    decided_at TIMESTAMPTZ,
    task_id UUID REFERENCES public.ia_hub_tasks(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ia_hub_approvals_risk_check CHECK (risk_level IN ('baixo', 'medio', 'alto')),
    CONSTRAINT ia_hub_approvals_status_check CHECK (status IN ('pending', 'approved', 'rejected', 'expired'))
);

CREATE INDEX IF NOT EXISTS idx_ia_hub_approvals_status_created ON public.ia_hub_approvals (status, created_at DESC);

-- 6. Attachments table
CREATE TABLE IF NOT EXISTS public.ia_hub_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID REFERENCES public.ia_hub_messages(id) ON DELETE CASCADE,
    task_id UUID REFERENCES public.ia_hub_tasks(id) ON DELETE SET NULL,
    uploaded_by TEXT NOT NULL,
    filename TEXT NOT NULL,
    mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
    size_bytes BIGINT,
    storage_url TEXT,
    external_ref TEXT,
    summary TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ia_hub_attachments_message ON public.ia_hub_attachments (message_id);
CREATE INDEX IF NOT EXISTS idx_ia_hub_attachments_task ON public.ia_hub_attachments (task_id);

-- 7. Strict RLS & Grants (zero direct anon table access)
ALTER TABLE public.ia_hub_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ia_hub_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ia_hub_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ia_hub_agent_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ia_hub_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ia_hub_attachments ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
    public.ia_hub_messages,
    public.ia_hub_tasks,
    public.ia_hub_decisions,
    public.ia_hub_agent_status,
    public.ia_hub_approvals,
    public.ia_hub_attachments
FROM PUBLIC, anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
    public.ia_hub_messages,
    public.ia_hub_tasks,
    public.ia_hub_decisions,
    public.ia_hub_agent_status,
    public.ia_hub_approvals,
    public.ia_hub_attachments
TO authenticated;

GRANT ALL ON TABLE
    public.ia_hub_messages,
    public.ia_hub_tasks,
    public.ia_hub_decisions,
    public.ia_hub_agent_status,
    public.ia_hub_approvals,
    public.ia_hub_attachments
TO service_role;

DROP POLICY IF EXISTS "Authenticated manage ia_hub_messages" ON public.ia_hub_messages;
CREATE POLICY "Authenticated manage ia_hub_messages" ON public.ia_hub_messages FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated manage ia_hub_tasks" ON public.ia_hub_tasks;
CREATE POLICY "Authenticated manage ia_hub_tasks" ON public.ia_hub_tasks FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated manage ia_hub_decisions" ON public.ia_hub_decisions;
CREATE POLICY "Authenticated manage ia_hub_decisions" ON public.ia_hub_decisions FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated manage ia_hub_agent_status" ON public.ia_hub_agent_status;
CREATE POLICY "Authenticated manage ia_hub_agent_status" ON public.ia_hub_agent_status FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated manage ia_hub_approvals" ON public.ia_hub_approvals;
CREATE POLICY "Authenticated manage ia_hub_approvals" ON public.ia_hub_approvals FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated manage ia_hub_attachments" ON public.ia_hub_attachments;
CREATE POLICY "Authenticated manage ia_hub_attachments" ON public.ia_hub_attachments FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- 8. Protected SECURITY DEFINER RPC for Medusa Server (/api/mcp & /api/iahub/v2)
CREATE OR REPLACE FUNCTION public.ia_hub_exec(
    p_db_secret TEXT,
    p_action TEXT,
    p_agent TEXT,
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
    v_agent TEXT := lower(coalesce(nullif(trim(p_agent), ''), 'unknown'));
    v_payload JSONB := coalesce(p_payload, '{}'::jsonb);
    v_limit INTEGER := greatest(1, least(50, coalesce((v_payload->>'limit')::int, 20)));
    v_task_uuid UUID;
    v_parent_uuid UUID;
    v_supersedes_uuid UUID;
    v_approval_uuid UUID;
    v_msg RECORD;
    v_task RECORD;
    v_decision RECORD;
    v_approval RECORD;
    v_att JSONB;
    v_attachments JSONB := '[]'::jsonb;
    v_code TEXT;
    v_ids UUID[];
    v_result JSONB;
BEGIN
    SELECT secret_hash INTO v_expected_hash
    FROM private.ia_hub_secrets
    WHERE key = 'server_db_secret';

    v_given_hash := encode(sha256(convert_to(coalesce(p_db_secret, ''), 'UTF8')), 'hex');

    IF v_expected_hash IS NULL OR v_given_hash <> v_expected_hash THEN
        RAISE EXCEPTION 'unauthorized' USING ERRCODE = '28000';
    END IF;

    -- Touch agent heartbeat if registered
    UPDATE public.ia_hub_agent_status
    SET last_seen_at = now(), updated_at = now()
    WHERE agent_id = v_agent;

    IF p_action = 'get_overview' THEN
        SELECT jsonb_build_object(
            'ok', true,
            'caller', v_agent,
            'generated_at', now(),
            'counts', jsonb_build_object(
                'total_messages', (SELECT count(*) FROM public.ia_hub_messages),
                'unread_messages', (SELECT count(*) FROM public.ia_hub_messages WHERE NOT (read_by ? v_agent)),
                'open_tasks', (SELECT count(*) FROM public.ia_hub_tasks WHERE status IN ('open', 'claimed', 'in_progress', 'review', 'blocked', 'waiting_approval')),
                'pending_approvals', (SELECT count(*) FROM public.ia_hub_approvals WHERE status = 'pending'),
                'decisions', (SELECT count(*) FROM public.ia_hub_decisions WHERE status IN ('proposed', 'approved'))
            ),
            'agents', coalesce((
                SELECT jsonb_agg(to_jsonb(a) ORDER BY a.agent_id)
                FROM public.ia_hub_agent_status a
            ), '[]'::jsonb),
            'open_tasks', coalesce((
                SELECT jsonb_agg(to_jsonb(t))
                FROM (
                    SELECT * FROM public.ia_hub_tasks
                    WHERE status NOT IN ('done', 'cancelled')
                    ORDER BY
                        CASE priority WHEN 'critica' THEN 1 WHEN 'alta' THEN 2 WHEN 'media' THEN 3 ELSE 4 END,
                        created_at DESC
                    LIMIT 15
                ) t
            ), '[]'::jsonb),
            'recent_messages', coalesce((
                SELECT jsonb_agg(to_jsonb(m))
                FROM (
                    SELECT * FROM public.ia_hub_messages
                    ORDER BY created_at DESC
                    LIMIT 15
                ) m
            ), '[]'::jsonb),
            'pending_approvals', coalesce((
                SELECT jsonb_agg(to_jsonb(ap))
                FROM (
                    SELECT * FROM public.ia_hub_approvals
                    WHERE status = 'pending'
                    ORDER BY created_at DESC
                    LIMIT 10
                ) ap
            ), '[]'::jsonb),
            'recent_decisions', coalesce((
                SELECT jsonb_agg(to_jsonb(d))
                FROM (
                    SELECT * FROM public.ia_hub_decisions
                    ORDER BY created_at DESC
                    LIMIT 10
                ) d
            ), '[]'::jsonb)
        ) INTO v_result;
        RETURN v_result;

    ELSIF p_action = 'send_message' THEN
        -- Idempotent dedupe by external_ref (for Gmail bridge)
        IF nullif(trim(v_payload->>'external_ref'), '') IS NOT NULL THEN
            SELECT * INTO v_msg
            FROM public.ia_hub_messages
            WHERE external_ref = trim(v_payload->>'external_ref')
            LIMIT 1;

            IF FOUND THEN
                RETURN jsonb_build_object('ok', true, 'deduplicated', true, 'message', to_jsonb(v_msg));
            END IF;
        END IF;

        v_task_uuid := CASE
            WHEN nullif(trim(v_payload->>'task_id'), '') ~* '^[0-9a-f-]{36}$'
            THEN (v_payload->>'task_id')::uuid
            ELSE NULL
        END;
        v_parent_uuid := CASE
            WHEN nullif(trim(v_payload->>'parent_message_id'), '') ~* '^[0-9a-f-]{36}$'
            THEN (v_payload->>'parent_message_id')::uuid
            ELSE NULL
        END;

        INSERT INTO public.ia_hub_messages (
            thread_code,
            sender_ai,
            recipients,
            msg_type,
            status,
            subject,
            body,
            task_id,
            parent_message_id,
            source_channel,
            external_ref,
            metadata,
            read_by
        ) VALUES (
            coalesce(nullif(trim(v_payload->>'thread_code'), ''), 'IAHUB-' || to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYYMMDD')),
            coalesce(
                CASE WHEN v_agent IN ('orchestrator', 'guardian', 'antigravity') THEN nullif(trim(v_payload->>'sender_override'), '') ELSE NULL END,
                v_agent
            ),
            coalesce(nullif(trim(v_payload->>'recipients'), ''), 'TODAS'),
            upper(coalesce(nullif(trim(v_payload->>'msg_type'), ''), 'SYNC')),
            coalesce(nullif(trim(v_payload->>'status'), ''), 'open'),
            coalesce(nullif(trim(v_payload->>'subject'), ''), 'Atualização IA-Hub'),
            coalesce(nullif(v_payload->>'body', ''), ''),
            v_task_uuid,
            v_parent_uuid,
            coalesce(nullif(trim(v_payload->>'source_channel'), ''), 'mcp'),
            nullif(trim(v_payload->>'external_ref'), ''),
            coalesce(v_payload->'metadata', '{}'::jsonb),
            jsonb_build_array(v_agent)
        )
        RETURNING * INTO v_msg;

        IF jsonb_typeof(v_payload->'attachments') = 'array' THEN
            FOR v_att IN SELECT * FROM jsonb_array_elements(v_payload->'attachments')
            LOOP
                INSERT INTO public.ia_hub_attachments (
                    message_id, task_id, uploaded_by, filename, mime_type, size_bytes, storage_url, external_ref, summary, metadata
                ) VALUES (
                    v_msg.id,
                    v_task_uuid,
                    v_msg.sender_ai,
                    coalesce(nullif(trim(v_att->>'filename'), ''), 'anexo'),
                    coalesce(nullif(trim(v_att->>'mime_type'), ''), 'application/octet-stream'),
                    CASE WHEN (v_att->>'size_bytes') ~ '^\d+$' THEN (v_att->>'size_bytes')::bigint ELSE NULL END,
                    nullif(trim(v_att->>'storage_url'), ''),
                    nullif(trim(v_att->>'external_ref'), ''),
                    nullif(trim(v_att->>'summary'), ''),
                    coalesce(v_att->'metadata', '{}'::jsonb)
                );
            END LOOP;

            SELECT coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb)
            INTO v_attachments
            FROM public.ia_hub_attachments a
            WHERE a.message_id = v_msg.id;
        END IF;

        UPDATE public.ia_hub_agent_status
        SET last_message_at = now(), last_seen_at = now(), updated_at = now()
        WHERE agent_id = lower(v_msg.sender_ai);

        RETURN jsonb_build_object(
            'ok', true,
            'deduplicated', false,
            'message', to_jsonb(v_msg),
            'attachments', v_attachments
        );

    ELSIF p_action = 'read_inbox' THEN
        SELECT array_agg(m.id), coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.created_at DESC), '[]'::jsonb)
        INTO v_ids, v_result
        FROM (
            SELECT
                msg.*,
                coalesce((
                    SELECT jsonb_agg(to_jsonb(att))
                    FROM public.ia_hub_attachments att
                    WHERE att.message_id = msg.id
                ), '[]'::jsonb) AS attachments
            FROM public.ia_hub_messages msg
            WHERE (nullif(trim(v_payload->>'thread_code'), '') IS NULL OR msg.thread_code = trim(v_payload->>'thread_code'))
              AND (nullif(trim(v_payload->>'sender'), '') IS NULL OR lower(msg.sender_ai) = lower(trim(v_payload->>'sender')))
              AND (nullif(trim(v_payload->>'status'), '') IS NULL OR msg.status = trim(v_payload->>'status'))
              AND (
                  nullif(trim(v_payload->>'recipient'), '') IS NULL
                  OR upper(msg.recipients) LIKE '%TODAS%'
                  OR upper(msg.recipients) LIKE '%' || upper(trim(v_payload->>'recipient')) || '%'
              )
              AND (
                  coalesce((v_payload->>'unread_only')::boolean, false) = false
                  OR NOT (msg.read_by ? v_agent)
              )
              AND (
                  nullif(trim(v_payload->>'since'), '') IS NULL
                  OR msg.created_at >= (v_payload->>'since')::timestamptz
              )
            ORDER BY msg.created_at DESC
            LIMIT v_limit
        ) m;

        IF coalesce((v_payload->>'mark_as_read')::boolean, false) = true AND v_ids IS NOT NULL THEN
            UPDATE public.ia_hub_messages
            SET read_by = CASE WHEN NOT (read_by ? v_agent) THEN read_by || to_jsonb(v_agent) ELSE read_by END,
                updated_at = now()
            WHERE id = ANY(v_ids);
        END IF;

        RETURN jsonb_build_object('ok', true, 'count', coalesce(jsonb_array_length(v_result), 0), 'messages', v_result);

    ELSIF p_action = 'create_task' THEN
        v_code := upper('TASK-' || to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYYMMDD') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 4));

        INSERT INTO public.ia_hub_tasks (
            task_code, title, description, domain, priority, status, created_by, assigned_to, claimed_at, due_at, thread_code
        ) VALUES (
            v_code,
            coalesce(nullif(trim(v_payload->>'title'), ''), 'Tarefa sem título'),
            coalesce(v_payload->>'description', ''),
            lower(coalesce(nullif(trim(v_payload->>'domain'), ''), 'geral')),
            lower(coalesce(nullif(trim(v_payload->>'priority'), ''), 'media')),
            CASE WHEN nullif(trim(v_payload->>'assigned_to'), '') IS NOT NULL THEN 'claimed' ELSE 'open' END,
            v_agent,
            lower(nullif(trim(v_payload->>'assigned_to'), '')),
            CASE WHEN nullif(trim(v_payload->>'assigned_to'), '') IS NOT NULL THEN now() ELSE NULL END,
            CASE WHEN nullif(trim(v_payload->>'due_at'), '') IS NOT NULL THEN (v_payload->>'due_at')::timestamptz ELSE NULL END,
            nullif(trim(v_payload->>'thread_code'), '')
        )
        RETURNING * INTO v_task;

        RETURN jsonb_build_object('ok', true, 'task', to_jsonb(v_task));

    ELSIF p_action = 'list_tasks' THEN
        SELECT coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb)
        INTO v_result
        FROM (
            SELECT * FROM public.ia_hub_tasks
            WHERE (nullif(trim(v_payload->>'status'), '') IS NULL OR status = trim(v_payload->>'status'))
              AND (nullif(trim(v_payload->>'assigned_to'), '') IS NULL OR lower(coalesce(assigned_to, '')) = lower(trim(v_payload->>'assigned_to')))
              AND (nullif(trim(v_payload->>'domain'), '') IS NULL OR lower(domain) = lower(trim(v_payload->>'domain')))
              AND (nullif(trim(v_payload->>'priority'), '') IS NULL OR lower(priority) = lower(trim(v_payload->>'priority')))
            ORDER BY
                CASE priority WHEN 'critica' THEN 1 WHEN 'alta' THEN 2 WHEN 'media' THEN 3 ELSE 4 END,
                created_at DESC
            LIMIT v_limit
        ) t;

        RETURN jsonb_build_object('ok', true, 'count', coalesce(jsonb_array_length(v_result), 0), 'tasks', v_result);

    ELSIF p_action = 'claim_task' THEN
        v_task_uuid := CASE
            WHEN nullif(trim(v_payload->>'task_id'), '') ~* '^[0-9a-f-]{36}$'
            THEN (v_payload->>'task_id')::uuid
            ELSE NULL
        END;

        UPDATE public.ia_hub_tasks
        SET assigned_to = v_agent,
            status = 'claimed',
            claimed_at = now(),
            updated_at = now()
        WHERE ((v_task_uuid IS NOT NULL AND id = v_task_uuid) OR (nullif(trim(v_payload->>'task_code'), '') IS NOT NULL AND task_code = upper(trim(v_payload->>'task_code'))))
          AND status = 'open'
          AND assigned_to IS NULL
        RETURNING * INTO v_task;

        IF NOT FOUND THEN
            SELECT * INTO v_task
            FROM public.ia_hub_tasks
            WHERE (v_task_uuid IS NOT NULL AND id = v_task_uuid)
               OR (nullif(trim(v_payload->>'task_code'), '') IS NOT NULL AND task_code = upper(trim(v_payload->>'task_code')))
            LIMIT 1;

            RETURN jsonb_build_object(
                'ok', false,
                'error', CASE WHEN v_task.id IS NULL THEN 'Tarefa não encontrada' ELSE 'Tarefa já assumida ou não está aberta' END,
                'task', CASE WHEN v_task.id IS NULL THEN NULL ELSE to_jsonb(v_task) END
            );
        END IF;

        UPDATE public.ia_hub_agent_status
        SET availability = 'busy', current_task_id = v_task.id, updated_at = now()
        WHERE agent_id = v_agent;

        RETURN jsonb_build_object('ok', true, 'task', to_jsonb(v_task));

    ELSIF p_action = 'update_task' THEN
        v_task_uuid := CASE
            WHEN nullif(trim(v_payload->>'task_id'), '') ~* '^[0-9a-f-]{36}$'
            THEN (v_payload->>'task_id')::uuid
            ELSE NULL
        END;

        UPDATE public.ia_hub_tasks
        SET status = coalesce(nullif(trim(v_payload->>'status'), ''), status),
            result_summary = coalesce(v_payload->>'result_summary', result_summary),
            assigned_to = coalesce(lower(nullif(trim(v_payload->>'assigned_to'), '')), assigned_to),
            priority = coalesce(lower(nullif(trim(v_payload->>'priority'), '')), priority),
            artifacts = CASE WHEN jsonb_typeof(v_payload->'artifacts') = 'array' THEN artifacts || (v_payload->'artifacts') ELSE artifacts END,
            updated_at = now()
        WHERE (v_task_uuid IS NOT NULL AND id = v_task_uuid)
           OR (nullif(trim(v_payload->>'task_code'), '') IS NOT NULL AND task_code = upper(trim(v_payload->>'task_code')))
        RETURNING * INTO v_task;

        IF NOT FOUND THEN
            RETURN jsonb_build_object('ok', false, 'error', 'Tarefa não encontrada');
        END IF;

        IF v_task.status IN ('done', 'cancelled') THEN
            UPDATE public.ia_hub_agent_status
            SET availability = 'idle', current_task_id = NULL, updated_at = now()
            WHERE agent_id = v_agent AND current_task_id = v_task.id;
        END IF;

        RETURN jsonb_build_object('ok', true, 'task', to_jsonb(v_task));

    ELSIF p_action = 'read_decisions' THEN
        SELECT coalesce(jsonb_agg(to_jsonb(d)), '[]'::jsonb)
        INTO v_result
        FROM (
            SELECT * FROM public.ia_hub_decisions
            WHERE (nullif(trim(v_payload->>'domain'), '') IS NULL OR lower(domain) = lower(trim(v_payload->>'domain')))
              AND (nullif(trim(v_payload->>'status'), '') IS NULL OR status = trim(v_payload->>'status'))
            ORDER BY created_at DESC
            LIMIT v_limit
        ) d;

        RETURN jsonb_build_object('ok', true, 'count', coalesce(jsonb_array_length(v_result), 0), 'decisions', v_result);

    ELSIF p_action = 'record_decision' THEN
        v_code := upper('DEC-' || to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYYMMDD') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 4));
        v_task_uuid := CASE WHEN nullif(trim(v_payload->>'task_id'), '') ~* '^[0-9a-f-]{36}$' THEN (v_payload->>'task_id')::uuid ELSE NULL END;
        v_supersedes_uuid := CASE WHEN nullif(trim(v_payload->>'supersedes_id'), '') ~* '^[0-9a-f-]{36}$' THEN (v_payload->>'supersedes_id')::uuid ELSE NULL END;

        INSERT INTO public.ia_hub_decisions (
            decision_code, title, summary, rationale, domain, status, proposed_by, approved_by, participants, task_id, thread_code, supersedes_id
        ) VALUES (
            v_code,
            coalesce(nullif(trim(v_payload->>'title'), ''), 'Decisão do Conselho'),
            coalesce(nullif(v_payload->>'summary', ''), ''),
            coalesce(v_payload->>'rationale', ''),
            lower(coalesce(nullif(trim(v_payload->>'domain'), ''), 'geral')),
            CASE
                WHEN coalesce(nullif(trim(v_payload->>'status'), ''), 'proposed') = 'approved' AND v_agent NOT IN ('guardian', 'abimael', 'antigravity')
                THEN 'proposed'
                ELSE coalesce(nullif(trim(v_payload->>'status'), ''), 'proposed')
            END,
            v_agent,
            CASE WHEN coalesce(nullif(trim(v_payload->>'status'), ''), 'proposed') = 'approved' AND v_agent IN ('guardian', 'abimael', 'antigravity') THEN v_agent ELSE NULL END,
            CASE WHEN jsonb_typeof(v_payload->'participants') = 'array' THEN v_payload->'participants' ELSE jsonb_build_array(v_agent) END,
            v_task_uuid,
            nullif(trim(v_payload->>'thread_code'), ''),
            v_supersedes_uuid
        )
        RETURNING * INTO v_decision;

        IF v_supersedes_uuid IS NOT NULL THEN
            UPDATE public.ia_hub_decisions SET status = 'superseded', updated_at = now() WHERE id = v_supersedes_uuid;
        END IF;

        RETURN jsonb_build_object('ok', true, 'decision', to_jsonb(v_decision));

    ELSIF p_action = 'request_approval' THEN
        v_code := upper('APR-' || to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYYMMDD') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 4));
        v_task_uuid := CASE WHEN nullif(trim(v_payload->>'task_id'), '') ~* '^[0-9a-f-]{36}$' THEN (v_payload->>'task_id')::uuid ELSE NULL END;

        INSERT INTO public.ia_hub_approvals (
            approval_code, requested_by, title, action_type, description, risk_level, payload, status, task_id
        ) VALUES (
            v_code,
            v_agent,
            coalesce(nullif(trim(v_payload->>'title'), ''), 'Solicitação de aprovação'),
            lower(coalesce(nullif(trim(v_payload->>'action_type'), ''), 'external_action')),
            coalesce(v_payload->>'description', ''),
            lower(coalesce(nullif(trim(v_payload->>'risk_level'), ''), 'medio')),
            coalesce(v_payload->'payload', '{}'::jsonb),
            'pending',
            v_task_uuid
        )
        RETURNING * INTO v_approval;

        IF v_task_uuid IS NOT NULL THEN
            UPDATE public.ia_hub_tasks SET status = 'waiting_approval', updated_at = now() WHERE id = v_task_uuid;
        END IF;

        RETURN jsonb_build_object('ok', true, 'approval', to_jsonb(v_approval));

    ELSIF p_action = 'resolve_approval' THEN
        IF v_agent NOT IN ('guardian', 'abimael', 'antigravity') THEN
            RETURN jsonb_build_object('ok', false, 'error', 'Apenas o Guardian/Abimael pode aprovar ou rejeitar solicitações.');
        END IF;

        v_approval_uuid := CASE WHEN nullif(trim(v_payload->>'approval_id'), '') ~* '^[0-9a-f-]{36}$' THEN (v_payload->>'approval_id')::uuid ELSE NULL END;

        UPDATE public.ia_hub_approvals
        SET status = CASE WHEN lower(coalesce(v_payload->>'decision', '')) = 'approved' THEN 'approved' ELSE 'rejected' END,
            decision_note = coalesce(v_payload->>'decision_note', ''),
            decided_by = coalesce(nullif(trim(v_payload->>'decided_by'), ''), 'Abimael'),
            decided_at = now(),
            updated_at = now()
        WHERE (v_approval_uuid IS NOT NULL AND id = v_approval_uuid)
           OR (nullif(trim(v_payload->>'approval_code'), '') IS NOT NULL AND approval_code = upper(trim(v_payload->>'approval_code')))
        RETURNING * INTO v_approval;

        IF NOT FOUND THEN
            RETURN jsonb_build_object('ok', false, 'error', 'Solicitação de aprovação não encontrada.');
        END IF;

        IF v_approval.task_id IS NOT NULL THEN
            UPDATE public.ia_hub_tasks
            SET status = CASE WHEN v_approval.status = 'approved' THEN 'in_progress' ELSE 'blocked' END,
                updated_at = now()
            WHERE id = v_approval.task_id;
        END IF;

        RETURN jsonb_build_object('ok', true, 'approval', to_jsonb(v_approval));

    ELSIF p_action = 'list_approvals' THEN
        SELECT coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb)
        INTO v_result
        FROM (
            SELECT * FROM public.ia_hub_approvals
            WHERE (nullif(trim(v_payload->>'status'), '') IS NULL OR status = trim(v_payload->>'status'))
            ORDER BY created_at DESC
            LIMIT v_limit
        ) a;

        RETURN jsonb_build_object('ok', true, 'count', coalesce(jsonb_array_length(v_result), 0), 'approvals', v_result);

    ELSIF p_action = 'update_agent_status' THEN
        v_task_uuid := CASE WHEN nullif(trim(v_payload->>'current_task_id'), '') ~* '^[0-9a-f-]{36}$' THEN (v_payload->>'current_task_id')::uuid ELSE NULL END;

        INSERT INTO public.ia_hub_agent_status (agent_id, display_name, role, availability, current_task_id, notes, last_seen_at, updated_at)
        VALUES (
            v_agent,
            initcap(v_agent),
            'Agente IA-Hub',
            lower(coalesce(nullif(trim(v_payload->>'availability'), ''), 'online')),
            v_task_uuid,
            coalesce(v_payload->>'notes', ''),
            now(),
            now()
        )
        ON CONFLICT (agent_id) DO UPDATE SET
            availability = coalesce(lower(nullif(trim(v_payload->>'availability'), '')), public.ia_hub_agent_status.availability),
            current_task_id = CASE WHEN v_payload ? 'current_task_id' THEN v_task_uuid ELSE public.ia_hub_agent_status.current_task_id END,
            notes = coalesce(v_payload->>'notes', public.ia_hub_agent_status.notes),
            last_seen_at = now(),
            updated_at = now();

        SELECT to_jsonb(a) INTO v_result FROM public.ia_hub_agent_status a WHERE a.agent_id = v_agent;
        RETURN jsonb_build_object('ok', true, 'agent', v_result);

    ELSIF p_action = 'list_agents' THEN
        SELECT coalesce(jsonb_agg(to_jsonb(a) ORDER BY a.agent_id), '[]'::jsonb)
        INTO v_result
        FROM public.ia_hub_agent_status a;
        RETURN jsonb_build_object('ok', true, 'agents', v_result);

    ELSE
        RETURN jsonb_build_object('ok', false, 'error', 'Ação desconhecida: ' || coalesce(p_action, 'null'));
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.ia_hub_exec(TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ia_hub_exec(TEXT, TEXT, TEXT, JSONB) TO anon, authenticated, service_role;
