-- ==============================================================================
-- MEDUSA IA-HUB 2.1 — SECURITY, CONCURRENCY, AUDIT & GUARDIAN HARDENING
-- Migration: 20261224010000_ia_hub_v2_1_hardening.sql
-- Incorporates Council Audit (Claude, ChatGPT, Gemini, Zapia):
--   1. Revocable hashed per-agent tokens with explicit scopes (private.ia_hub_agent_tokens)
--   2. Task lease expiration, attempts counter, owner check & optimistic locking (version)
--   3. Guardian approvals bound to payload_hash, expires_at, single-use consumed_at, human-only resolve
--   4. Append-only audit log (public.ia_hub_audit_events)
--   5. Race-free read receipts (public.ia_hub_message_reads)
--   6. Gmail sync state cursor & error tracking (public.ia_hub_sync_state)
--   7. Zapia daily digest & anti-noise alert deduplication (public.ia_hub_alert_log)
-- ==============================================================================

-- 1. Revocable hashed agent tokens in private schema (never exposed via PostgREST)
CREATE TABLE IF NOT EXISTS private.ia_hub_agent_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_id TEXT NOT NULL,
    label TEXT NOT NULL DEFAULT 'primary',
    token_hash TEXT UNIQUE NOT NULL,
    scopes JSONB NOT NULL DEFAULT '["read","message","task","decision","approval_request"]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT true,
    expires_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    last_used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
REVOKE ALL ON TABLE private.ia_hub_agent_tokens FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE private.ia_hub_agent_tokens TO service_role;

-- 2. Upgrade ia_hub_tasks with lease, attempts and optimistic locking version
ALTER TABLE public.ia_hub_tasks
    ADD COLUMN IF NOT EXISTS lease_expires_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS attempts INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1;

CREATE INDEX IF NOT EXISTS idx_ia_hub_tasks_lease ON public.ia_hub_tasks (status, lease_expires_at);

-- 3. Upgrade ia_hub_approvals with payload_hash, expires_at, consumed_at, execution_result
ALTER TABLE public.ia_hub_approvals
    ADD COLUMN IF NOT EXISTS payload_hash TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '24 hours'),
    ADD COLUMN IF NOT EXISTS consumed_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS execution_result JSONB;

UPDATE public.ia_hub_approvals
SET payload_hash = encode(sha256(convert_to(coalesce(payload, '{}'::jsonb)::text, 'UTF8')), 'hex')
WHERE payload_hash = '';

-- 4. Append-only Audit Events table
CREATE TABLE IF NOT EXISTS public.ia_hub_audit_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type TEXT NOT NULL,
    actor_agent TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id UUID,
    entity_code TEXT,
    before_state JSONB,
    after_state JSONB,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ia_hub_audit_entity ON public.ia_hub_audit_events (entity_type, entity_code, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ia_hub_audit_created ON public.ia_hub_audit_events (created_at DESC);

ALTER TABLE public.ia_hub_audit_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ia_hub_audit_events FROM PUBLIC, anon;
GRANT SELECT ON TABLE public.ia_hub_audit_events TO authenticated;
GRANT ALL ON TABLE public.ia_hub_audit_events TO service_role;

DROP POLICY IF EXISTS "Authenticated read ia_hub_audit_events" ON public.ia_hub_audit_events;
CREATE POLICY "Authenticated read ia_hub_audit_events" ON public.ia_hub_audit_events FOR SELECT TO authenticated USING (true);

-- 5. Race-free Message Read Receipts table
CREATE TABLE IF NOT EXISTS public.ia_hub_message_reads (
    message_id UUID NOT NULL REFERENCES public.ia_hub_messages(id) ON DELETE CASCADE,
    agent_id TEXT NOT NULL,
    read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (message_id, agent_id)
);

CREATE INDEX IF NOT EXISTS idx_ia_hub_message_reads_agent ON public.ia_hub_message_reads (agent_id, read_at DESC);

ALTER TABLE public.ia_hub_message_reads ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ia_hub_message_reads FROM PUBLIC, anon;
GRANT SELECT, INSERT ON TABLE public.ia_hub_message_reads TO authenticated;
GRANT ALL ON TABLE public.ia_hub_message_reads TO service_role;

DROP POLICY IF EXISTS "Authenticated manage ia_hub_message_reads" ON public.ia_hub_message_reads;
CREATE POLICY "Authenticated manage ia_hub_message_reads" ON public.ia_hub_message_reads FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Backfill existing read_by arrays into ia_hub_message_reads
INSERT INTO public.ia_hub_message_reads (message_id, agent_id)
SELECT m.id, lower(elem.val)
FROM public.ia_hub_messages m,
LATERAL jsonb_array_elements_text(coalesce(m.read_by, '[]'::jsonb)) AS elem(val)
ON CONFLICT (message_id, agent_id) DO NOTHING;

-- 6. Gmail / Integration Sync State table (cursor, watch expiry, error tracking)
CREATE TABLE IF NOT EXISTS public.ia_hub_sync_state (
    integration_key TEXT PRIMARY KEY,
    mailbox TEXT NOT NULL,
    cursor_value TEXT,
    watch_expires_at TIMESTAMPTZ,
    last_success_at TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'idle',
    last_error TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ia_hub_sync_state_status_check CHECK (
        status IN ('idle', 'syncing', 'ok', 'error', 'cursor_expired')
    )
);

ALTER TABLE public.ia_hub_sync_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ia_hub_sync_state FROM PUBLIC, anon;
GRANT SELECT ON TABLE public.ia_hub_sync_state TO authenticated;
GRANT ALL ON TABLE public.ia_hub_sync_state TO service_role;

DROP POLICY IF EXISTS "Authenticated read ia_hub_sync_state" ON public.ia_hub_sync_state;
CREATE POLICY "Authenticated read ia_hub_sync_state" ON public.ia_hub_sync_state FOR SELECT TO authenticated USING (true);

INSERT INTO public.ia_hub_sync_state (integration_key, mailbox, status, metadata)
VALUES ('gmail_iahub', 'abimaelbalbino12@gmail.com', 'idle', '{"label":"IA-Hub","ignore_labels":["DRAFT"],"mode":"apps_script_1m"}'::jsonb)
ON CONFLICT (integration_key) DO NOTHING;

-- 7. Anti-noise Alert Log table (Zapia deduplication by entity_code + event_type)
CREATE TABLE IF NOT EXISTS public.ia_hub_alert_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dedupe_key TEXT UNIQUE NOT NULL,
    entity_code TEXT NOT NULL,
    event_type TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'alta',
    channel TEXT NOT NULL DEFAULT 'zapia_gmail_bridge',
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.ia_hub_alert_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ia_hub_alert_log FROM PUBLIC, anon;
GRANT SELECT ON TABLE public.ia_hub_alert_log TO authenticated;
GRANT ALL ON TABLE public.ia_hub_alert_log TO service_role;

DROP POLICY IF EXISTS "Authenticated read ia_hub_alert_log" ON public.ia_hub_alert_log;
CREATE POLICY "Authenticated read ia_hub_alert_log" ON public.ia_hub_alert_log FOR SELECT TO authenticated USING (true);

-- 8. Upgraded SECURITY DEFINER RPC public.ia_hub_exec (v2.1)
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
    v_task_before JSONB;
    v_decision RECORD;
    v_approval RECORD;
    v_token_rec RECORD;
    v_sync_rec RECORD;
    v_att JSONB;
    v_attachments JSONB := '[]'::jsonb;
    v_code TEXT;
    v_ids UUID[];
    v_result JSONB;
    v_payload_hash TEXT;
    v_lease_mins INTEGER;
    v_exp_mins INTEGER;
    v_expected_ver INTEGER;
    v_reclaimed BOOLEAN := false;
    v_cursor_new TEXT;
BEGIN
    SELECT secret_hash INTO v_expected_hash
    FROM private.ia_hub_secrets
    WHERE key = 'server_db_secret';

    v_given_hash := encode(sha256(convert_to(coalesce(p_db_secret, ''), 'UTF8')), 'hex');

    IF v_expected_hash IS NULL OR v_given_hash <> v_expected_hash THEN
        RAISE EXCEPTION 'unauthorized' USING ERRCODE = '28000';
    END IF;

    -- Special auth action: verify revocable hashed token in private.ia_hub_agent_tokens
    IF p_action = 'authenticate_token' THEN
        SELECT * INTO v_token_rec
        FROM private.ia_hub_agent_tokens
        WHERE token_hash = encode(sha256(convert_to(coalesce(v_payload->>'token', ''), 'UTF8')), 'hex')
        LIMIT 1;

        IF NOT FOUND THEN
            RETURN jsonb_build_object('ok', false, 'error', 'token_not_found');
        END IF;

        IF NOT v_token_rec.is_active OR v_token_rec.revoked_at IS NOT NULL THEN
            RETURN jsonb_build_object('ok', false, 'error', 'token_revoked', 'agent_id', v_token_rec.agent_id);
        END IF;

        IF v_token_rec.expires_at IS NOT NULL AND v_token_rec.expires_at <= now() THEN
            RETURN jsonb_build_object('ok', false, 'error', 'token_expired', 'agent_id', v_token_rec.agent_id);
        END IF;

        UPDATE private.ia_hub_agent_tokens
        SET last_used_at = now()
        WHERE id = v_token_rec.id;

        RETURN jsonb_build_object(
            'ok', true,
            'agent_id', v_token_rec.agent_id,
            'label', v_token_rec.label,
            'scopes', v_token_rec.scopes
        );
    END IF;

    -- Special admin action: revoke token (guardian/abimael only)
    IF p_action = 'revoke_token' THEN
        IF v_agent NOT IN ('guardian', 'abimael') THEN
            RETURN jsonb_build_object('ok', false, 'error', 'Apenas o Guardian humano pode revogar tokens.');
        END IF;

        UPDATE private.ia_hub_agent_tokens
        SET is_active = false, revoked_at = now()
        WHERE agent_id = lower(trim(coalesce(v_payload->>'target_agent', '')))
          AND (nullif(trim(v_payload->>'label'), '') IS NULL OR label = trim(v_payload->>'label'))
          AND is_active = true;

        INSERT INTO public.ia_hub_audit_events (event_type, actor_agent, entity_type, entity_code, metadata)
        VALUES ('token_revoked', v_agent, 'agent_token', lower(trim(coalesce(v_payload->>'target_agent', ''))), jsonb_build_object('label', v_payload->>'label'));

        RETURN jsonb_build_object('ok', true, 'revoked_agent', lower(trim(coalesce(v_payload->>'target_agent', ''))));
    END IF;

    -- Touch agent heartbeat if registered
    UPDATE public.ia_hub_agent_status
    SET last_seen_at = now(), updated_at = now()
    WHERE agent_id = v_agent;

    IF p_action = 'get_overview' THEN
        SELECT jsonb_build_object(
            'ok', true,
            'version', '2.1',
            'caller', v_agent,
            'generated_at', now(),
            'counts', jsonb_build_object(
                'total_messages', (SELECT count(*) FROM public.ia_hub_messages),
                'unread_messages', (
                    SELECT count(*) FROM public.ia_hub_messages m
                    WHERE NOT EXISTS (
                        SELECT 1 FROM public.ia_hub_message_reads r
                        WHERE r.message_id = m.id AND r.agent_id = v_agent
                    )
                ),
                'open_tasks', (SELECT count(*) FROM public.ia_hub_tasks WHERE status IN ('open', 'claimed', 'in_progress', 'review', 'blocked', 'waiting_approval')),
                'expired_leases', (SELECT count(*) FROM public.ia_hub_tasks WHERE status IN ('claimed', 'in_progress') AND lease_expires_at IS NOT NULL AND lease_expires_at < now()),
                'pending_approvals', (SELECT count(*) FROM public.ia_hub_approvals WHERE status = 'pending' AND expires_at > now()),
                'decisions', (SELECT count(*) FROM public.ia_hub_decisions WHERE status IN ('proposed', 'approved')),
                'audit_events', (SELECT count(*) FROM public.ia_hub_audit_events)
            ),
            'agents', coalesce((SELECT jsonb_agg(to_jsonb(a) ORDER BY a.agent_id) FROM public.ia_hub_agent_status a), '[]'::jsonb),
            'open_tasks', coalesce((
                SELECT jsonb_agg(to_jsonb(t)) FROM (
                    SELECT * FROM public.ia_hub_tasks
                    WHERE status NOT IN ('done', 'cancelled')
                    ORDER BY CASE priority WHEN 'critica' THEN 1 WHEN 'alta' THEN 2 WHEN 'media' THEN 3 ELSE 4 END, created_at DESC
                    LIMIT 15
                ) t
            ), '[]'::jsonb),
            'recent_messages', coalesce((
                SELECT jsonb_agg(to_jsonb(m)) FROM (
                    SELECT * FROM public.ia_hub_messages ORDER BY created_at DESC LIMIT 15
                ) m
            ), '[]'::jsonb),
            'pending_approvals', coalesce((
                SELECT jsonb_agg(to_jsonb(ap)) FROM (
                    SELECT * FROM public.ia_hub_approvals
                    WHERE status = 'pending' AND expires_at > now()
                    ORDER BY created_at DESC LIMIT 10
                ) ap
            ), '[]'::jsonb),
            'recent_decisions', coalesce((
                SELECT jsonb_agg(to_jsonb(d)) FROM (
                    SELECT * FROM public.ia_hub_decisions ORDER BY created_at DESC LIMIT 10
                ) d
            ), '[]'::jsonb),
            'sync_state', coalesce((SELECT jsonb_agg(to_jsonb(s)) FROM public.ia_hub_sync_state s), '[]'::jsonb)
        ) INTO v_result;
        RETURN v_result;

    ELSIF p_action = 'send_message' THEN
        IF nullif(trim(v_payload->>'external_ref'), '') IS NOT NULL THEN
            SELECT * INTO v_msg
            FROM public.ia_hub_messages
            WHERE external_ref = trim(v_payload->>'external_ref')
            LIMIT 1;

            IF FOUND THEN
                RETURN jsonb_build_object('ok', true, 'deduplicated', true, 'message', to_jsonb(v_msg));
            END IF;
        END IF;

        v_task_uuid := CASE WHEN nullif(trim(v_payload->>'task_id'), '') ~* '^[0-9a-f-]{36}$' THEN (v_payload->>'task_id')::uuid ELSE NULL END;
        v_parent_uuid := CASE WHEN nullif(trim(v_payload->>'parent_message_id'), '') ~* '^[0-9a-f-]{36}$' THEN (v_payload->>'parent_message_id')::uuid ELSE NULL END;

        INSERT INTO public.ia_hub_messages (
            thread_code, sender_ai, recipients, msg_type, status, subject, body,
            task_id, parent_message_id, source_channel, external_ref, metadata, read_by
        ) VALUES (
            coalesce(nullif(trim(v_payload->>'thread_code'), ''), 'IAHUB-' || to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYYMMDD')),
            coalesce(
                CASE WHEN v_agent IN ('orchestrator', 'guardian') THEN nullif(trim(v_payload->>'sender_override'), '') ELSE NULL END,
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
        ON CONFLICT (external_ref) WHERE external_ref IS NOT NULL DO NOTHING
        RETURNING * INTO v_msg;

        IF NOT FOUND AND nullif(trim(v_payload->>'external_ref'), '') IS NOT NULL THEN
            SELECT * INTO v_msg FROM public.ia_hub_messages WHERE external_ref = trim(v_payload->>'external_ref') LIMIT 1;
            RETURN jsonb_build_object('ok', true, 'deduplicated', true, 'message', to_jsonb(v_msg));
        END IF;

        INSERT INTO public.ia_hub_message_reads (message_id, agent_id)
        VALUES (v_msg.id, lower(v_msg.sender_ai))
        ON CONFLICT (message_id, agent_id) DO NOTHING;

        IF jsonb_typeof(v_payload->'attachments') = 'array' THEN
            FOR v_att IN SELECT * FROM jsonb_array_elements(v_payload->'attachments')
            LOOP
                INSERT INTO public.ia_hub_attachments (
                    message_id, task_id, uploaded_by, filename, mime_type, size_bytes, storage_url, external_ref, summary, metadata
                ) VALUES (
                    v_msg.id, v_task_uuid, v_msg.sender_ai,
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
            INTO v_attachments FROM public.ia_hub_attachments a WHERE a.message_id = v_msg.id;
        END IF;

        UPDATE public.ia_hub_agent_status
        SET last_message_at = now(), last_seen_at = now(), updated_at = now()
        WHERE agent_id = lower(v_msg.sender_ai);

        INSERT INTO public.ia_hub_audit_events (event_type, actor_agent, entity_type, entity_id, entity_code, after_state)
        VALUES ('message_sent', v_agent, 'message', v_msg.id, v_msg.thread_code, jsonb_build_object('sender_ai', v_msg.sender_ai, 'recipients', v_msg.recipients, 'msg_type', v_msg.msg_type, 'source_channel', v_msg.source_channel, 'external_ref', v_msg.external_ref));

        RETURN jsonb_build_object('ok', true, 'deduplicated', false, 'message', to_jsonb(v_msg), 'attachments', v_attachments);

    ELSIF p_action = 'read_inbox' THEN
        SELECT array_agg(m.id), coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.created_at DESC), '[]'::jsonb)
        INTO v_ids, v_result
        FROM (
            SELECT
                msg.*,
                coalesce((SELECT jsonb_agg(r.agent_id ORDER BY r.read_at) FROM public.ia_hub_message_reads r WHERE r.message_id = msg.id), '[]'::jsonb) AS read_by_agents,
                coalesce((SELECT jsonb_agg(to_jsonb(att)) FROM public.ia_hub_attachments att WHERE att.message_id = msg.id), '[]'::jsonb) AS attachments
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
                  OR NOT EXISTS (
                      SELECT 1 FROM public.ia_hub_message_reads r
                      WHERE r.message_id = msg.id AND r.agent_id = v_agent
                  )
              )
              AND (nullif(trim(v_payload->>'since'), '') IS NULL OR msg.created_at >= (v_payload->>'since')::timestamptz)
            ORDER BY msg.created_at DESC
            LIMIT v_limit
        ) m;

        -- Race-free read receipts via normalized table
        IF coalesce((v_payload->>'mark_as_read')::boolean, false) = true AND v_ids IS NOT NULL THEN
            INSERT INTO public.ia_hub_message_reads (message_id, agent_id)
            SELECT unnest(v_ids), v_agent
            ON CONFLICT (message_id, agent_id) DO NOTHING;
        END IF;

        RETURN jsonb_build_object('ok', true, 'count', coalesce(jsonb_array_length(v_result), 0), 'messages', v_result);

    ELSIF p_action = 'create_task' THEN
        v_code := upper('TASK-' || to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYYMMDD') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 4));
        v_lease_mins := greatest(5, least(240, coalesce((v_payload->>'lease_minutes')::int, 30)));

        INSERT INTO public.ia_hub_tasks (
            task_code, title, description, domain, priority, status, created_by, assigned_to, claimed_at, lease_expires_at, attempts, version, due_at, thread_code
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
            CASE WHEN nullif(trim(v_payload->>'assigned_to'), '') IS NOT NULL THEN now() + make_interval(mins => v_lease_mins) ELSE NULL END,
            CASE WHEN nullif(trim(v_payload->>'assigned_to'), '') IS NOT NULL THEN 1 ELSE 0 END,
            1,
            CASE WHEN nullif(trim(v_payload->>'due_at'), '') IS NOT NULL THEN (v_payload->>'due_at')::timestamptz ELSE NULL END,
            nullif(trim(v_payload->>'thread_code'), '')
        )
        RETURNING * INTO v_task;

        INSERT INTO public.ia_hub_audit_events (event_type, actor_agent, entity_type, entity_id, entity_code, after_state)
        VALUES ('task_created', v_agent, 'task', v_task.id, v_task.task_code, to_jsonb(v_task));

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
            ORDER BY CASE priority WHEN 'critica' THEN 1 WHEN 'alta' THEN 2 WHEN 'media' THEN 3 ELSE 4 END, created_at DESC
            LIMIT v_limit
        ) t;

        RETURN jsonb_build_object('ok', true, 'count', coalesce(jsonb_array_length(v_result), 0), 'tasks', v_result);

    ELSIF p_action = 'claim_task' THEN
        v_task_uuid := CASE WHEN nullif(trim(v_payload->>'task_id'), '') ~* '^[0-9a-f-]{36}$' THEN (v_payload->>'task_id')::uuid ELSE NULL END;
        -- Allow 1..240 minutes (or short seconds via lease_seconds for automated lease-expiry gate tests)
        v_lease_mins := greatest(1, least(240, coalesce((v_payload->>'lease_minutes')::int, 30)));

        SELECT to_jsonb(t), (t.status IN ('claimed', 'in_progress') AND t.lease_expires_at IS NOT NULL AND t.lease_expires_at < now())
        INTO v_task_before, v_reclaimed
        FROM public.ia_hub_tasks t
        WHERE (v_task_uuid IS NOT NULL AND t.id = v_task_uuid)
           OR (nullif(trim(v_payload->>'task_code'), '') IS NOT NULL AND t.task_code = upper(trim(v_payload->>'task_code')))
        LIMIT 1;

        UPDATE public.ia_hub_tasks
        SET assigned_to = v_agent,
            status = 'claimed',
            claimed_at = now(),
            lease_expires_at = CASE
                WHEN (v_payload->>'lease_seconds') ~ '^\d+$' AND (v_payload->>'lease_seconds')::int BETWEEN 1 AND 86400
                THEN now() + make_interval(secs => (v_payload->>'lease_seconds')::int)
                ELSE now() + make_interval(mins => v_lease_mins)
            END,
            attempts = attempts + 1,
            version = version + 1,
            updated_at = now()
        WHERE ((v_task_uuid IS NOT NULL AND id = v_task_uuid) OR (nullif(trim(v_payload->>'task_code'), '') IS NOT NULL AND task_code = upper(trim(v_payload->>'task_code'))))
          AND (
              (status = 'open' AND assigned_to IS NULL)
              OR (status IN ('claimed', 'in_progress') AND lease_expires_at IS NOT NULL AND lease_expires_at < now())
          )
        RETURNING * INTO v_task;

        IF NOT FOUND THEN
            SELECT * INTO v_task
            FROM public.ia_hub_tasks
            WHERE (v_task_uuid IS NOT NULL AND id = v_task_uuid)
               OR (nullif(trim(v_payload->>'task_code'), '') IS NOT NULL AND task_code = upper(trim(v_payload->>'task_code')))
            LIMIT 1;

            RETURN jsonb_build_object(
                'ok', false,
                'error', CASE WHEN v_task.id IS NULL THEN 'Tarefa não encontrada' ELSE 'Tarefa já assumida com lease ativo ou não está aberta' END,
                'task', CASE WHEN v_task.id IS NULL THEN NULL ELSE to_jsonb(v_task) END
            );
        END IF;

        UPDATE public.ia_hub_agent_status
        SET availability = 'busy', current_task_id = v_task.id, updated_at = now()
        WHERE agent_id = v_agent;

        INSERT INTO public.ia_hub_audit_events (event_type, actor_agent, entity_type, entity_id, entity_code, before_state, after_state)
        VALUES (
            CASE WHEN coalesce(v_reclaimed, false) THEN 'task_reclaimed_expired_lease' ELSE 'task_claimed' END,
            v_agent, 'task', v_task.id, v_task.task_code, v_task_before, to_jsonb(v_task)
        );

        RETURN jsonb_build_object('ok', true, 'reclaimed', coalesce(v_reclaimed, false), 'task', to_jsonb(v_task));

    ELSIF p_action = 'update_task' THEN
        v_task_uuid := CASE WHEN nullif(trim(v_payload->>'task_id'), '') ~* '^[0-9a-f-]{36}$' THEN (v_payload->>'task_id')::uuid ELSE NULL END;
        v_expected_ver := CASE WHEN (v_payload->>'expected_version') ~ '^\d+$' THEN (v_payload->>'expected_version')::int ELSE NULL END;

        SELECT * INTO v_task
        FROM public.ia_hub_tasks
        WHERE (v_task_uuid IS NOT NULL AND id = v_task_uuid)
           OR (nullif(trim(v_payload->>'task_code'), '') IS NOT NULL AND task_code = upper(trim(v_payload->>'task_code')))
        LIMIT 1;

        IF NOT FOUND THEN
            RETURN jsonb_build_object('ok', false, 'error', 'Tarefa não encontrada');
        END IF;

        -- Owner protection (only assigned agent or human guardian can modify a claimed task)
        IF v_task.assigned_to IS NOT NULL AND lower(v_task.assigned_to) <> v_agent AND v_agent NOT IN ('guardian', 'abimael') THEN
            RETURN jsonb_build_object(
                'ok', false,
                'error', 'Acesso negado: tarefa atribuída a ' || v_task.assigned_to || '. Apenas o dono ou o Guardian pode atualizar.',
                'assigned_to', v_task.assigned_to
            );
        END IF;

        -- Optimistic locking check
        IF v_expected_ver IS NOT NULL AND v_task.version <> v_expected_ver THEN
            RETURN jsonb_build_object(
                'ok', false,
                'error', 'Conflito de versão (optimistic lock): recarregue a tarefa antes de atualizar.',
                'expected_version', v_expected_ver,
                'current_version', v_task.version
            );
        END IF;

        v_task_before := to_jsonb(v_task);

        IF coalesce((v_payload->>'release_claim')::boolean, false) = true THEN
            UPDATE public.ia_hub_tasks
            SET status = 'open',
                assigned_to = NULL,
                claimed_at = NULL,
                lease_expires_at = NULL,
                result_summary = coalesce(v_payload->>'result_summary', result_summary),
                version = version + 1,
                updated_at = now()
            WHERE id = v_task.id AND version = v_task.version
            RETURNING * INTO v_task;
        ELSE
            UPDATE public.ia_hub_tasks
            SET status = coalesce(nullif(trim(v_payload->>'status'), ''), status),
                result_summary = coalesce(v_payload->>'result_summary', result_summary),
                assigned_to = CASE
                    WHEN v_agent IN ('guardian', 'abimael') AND nullif(trim(v_payload->>'assigned_to'), '') IS NOT NULL
                    THEN lower(trim(v_payload->>'assigned_to'))
                    ELSE assigned_to
                END,
                priority = coalesce(lower(nullif(trim(v_payload->>'priority'), '')), priority),
                lease_expires_at = CASE
                    WHEN (v_payload->>'renew_lease_minutes') ~ '^\d+$'
                    THEN now() + make_interval(mins => greatest(5, least(240, (v_payload->>'renew_lease_minutes')::int)))
                    WHEN coalesce(nullif(trim(v_payload->>'status'), ''), status) IN ('done', 'cancelled')
                    THEN NULL
                    ELSE lease_expires_at
                END,
                artifacts = CASE WHEN jsonb_typeof(v_payload->'artifacts') = 'array' THEN artifacts || (v_payload->'artifacts') ELSE artifacts END,
                version = version + 1,
                updated_at = now()
            WHERE id = v_task.id AND version = v_task.version
            RETURNING * INTO v_task;
        END IF;

        IF NOT FOUND THEN
            RETURN jsonb_build_object('ok', false, 'error', 'Conflito concorrente ao atualizar tarefa. Tente novamente.');
        END IF;

        IF v_task.status IN ('done', 'cancelled', 'open') THEN
            UPDATE public.ia_hub_agent_status
            SET availability = 'idle', current_task_id = NULL, updated_at = now()
            WHERE agent_id = v_agent AND current_task_id = v_task.id;
        END IF;

        INSERT INTO public.ia_hub_audit_events (event_type, actor_agent, entity_type, entity_id, entity_code, before_state, after_state)
        VALUES (
            CASE WHEN coalesce((v_payload->>'release_claim')::boolean, false) THEN 'task_claim_released' ELSE 'task_updated' END,
            v_agent, 'task', v_task.id, v_task.task_code, v_task_before, to_jsonb(v_task)
        );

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
                WHEN coalesce(nullif(trim(v_payload->>'status'), ''), 'proposed') = 'approved' AND v_agent NOT IN ('guardian', 'abimael')
                THEN 'proposed'
                ELSE coalesce(nullif(trim(v_payload->>'status'), ''), 'proposed')
            END,
            v_agent,
            CASE WHEN coalesce(nullif(trim(v_payload->>'status'), ''), 'proposed') = 'approved' AND v_agent IN ('guardian', 'abimael') THEN v_agent ELSE NULL END,
            CASE WHEN jsonb_typeof(v_payload->'participants') = 'array' THEN v_payload->'participants' ELSE jsonb_build_array(v_agent) END,
            v_task_uuid,
            nullif(trim(v_payload->>'thread_code'), ''),
            v_supersedes_uuid
        )
        RETURNING * INTO v_decision;

        IF v_supersedes_uuid IS NOT NULL THEN
            UPDATE public.ia_hub_decisions SET status = 'superseded', updated_at = now() WHERE id = v_supersedes_uuid;
        END IF;

        INSERT INTO public.ia_hub_audit_events (event_type, actor_agent, entity_type, entity_id, entity_code, after_state)
        VALUES ('decision_recorded', v_agent, 'decision', v_decision.id, v_decision.decision_code, to_jsonb(v_decision));

        RETURN jsonb_build_object('ok', true, 'decision', to_jsonb(v_decision));

    ELSIF p_action = 'request_approval' THEN
        v_code := upper('APR-' || to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYYMMDD') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 4));
        v_task_uuid := CASE WHEN nullif(trim(v_payload->>'task_id'), '') ~* '^[0-9a-f-]{36}$' THEN (v_payload->>'task_id')::uuid ELSE NULL END;
        v_payload_hash := encode(sha256(convert_to(coalesce(v_payload->'payload', '{}'::jsonb)::text, 'UTF8')), 'hex');
        v_exp_mins := greatest(1, least(10080, coalesce((v_payload->>'expires_in_minutes')::int, 1440)));

        INSERT INTO public.ia_hub_approvals (
            approval_code, requested_by, title, action_type, description, risk_level, payload, payload_hash, expires_at, status, task_id
        ) VALUES (
            v_code,
            v_agent,
            coalesce(nullif(trim(v_payload->>'title'), ''), 'Solicitação de aprovação'),
            lower(coalesce(nullif(trim(v_payload->>'action_type'), ''), 'external_action')),
            coalesce(v_payload->>'description', ''),
            lower(coalesce(nullif(trim(v_payload->>'risk_level'), ''), 'medio')),
            coalesce(v_payload->'payload', '{}'::jsonb),
            v_payload_hash,
            CASE
                WHEN (v_payload->>'expires_in_seconds') ~ '^\d+$' AND (v_payload->>'expires_in_seconds')::int BETWEEN 1 AND 604800
                THEN now() + make_interval(secs => (v_payload->>'expires_in_seconds')::int)
                ELSE now() + make_interval(mins => v_exp_mins)
            END,
            'pending',
            v_task_uuid
        )
        RETURNING * INTO v_approval;

        IF v_task_uuid IS NOT NULL THEN
            UPDATE public.ia_hub_tasks SET status = 'waiting_approval', version = version + 1, updated_at = now() WHERE id = v_task_uuid;
        END IF;

        INSERT INTO public.ia_hub_audit_events (event_type, actor_agent, entity_type, entity_id, entity_code, after_state)
        VALUES ('approval_requested', v_agent, 'approval', v_approval.id, v_approval.approval_code, to_jsonb(v_approval));

        RETURN jsonb_build_object('ok', true, 'approval', to_jsonb(v_approval));

    ELSIF p_action = 'resolve_approval' THEN
        -- Strict human-only Guardian gate (no AI agent, not even antigravity, can approve!)
        IF v_agent NOT IN ('guardian', 'abimael') THEN
            INSERT INTO public.ia_hub_audit_events (event_type, actor_agent, entity_type, entity_code, metadata)
            VALUES ('approval_self_approve_blocked', v_agent, 'approval', upper(coalesce(v_payload->>'approval_code', '')), jsonb_build_object('reason', 'non_human_caller'));
            RETURN jsonb_build_object('ok', false, 'error', 'Bloqueado: apenas o Guardian humano (Abimael) pode aprovar ou rejeitar solicitações.');
        END IF;

        v_approval_uuid := CASE WHEN nullif(trim(v_payload->>'approval_id'), '') ~* '^[0-9a-f-]{36}$' THEN (v_payload->>'approval_id')::uuid ELSE NULL END;

        SELECT * INTO v_approval
        FROM public.ia_hub_approvals
        WHERE (v_approval_uuid IS NOT NULL AND id = v_approval_uuid)
           OR (nullif(trim(v_payload->>'approval_code'), '') IS NOT NULL AND approval_code = upper(trim(v_payload->>'approval_code')))
        LIMIT 1;

        IF NOT FOUND THEN
            RETURN jsonb_build_object('ok', false, 'error', 'Solicitação de aprovação não encontrada.');
        END IF;

        IF v_approval.requested_by = v_agent THEN
            RETURN jsonb_build_object('ok', false, 'error', 'Bloqueado: solicitante não pode aprovar a própria solicitação.');
        END IF;

        IF v_approval.status <> 'pending' THEN
            RETURN jsonb_build_object('ok', false, 'error', 'Solicitação já decidida (status=' || v_approval.status || ').');
        END IF;

        IF v_approval.expires_at <= now() THEN
            UPDATE public.ia_hub_approvals SET status = 'expired', updated_at = now() WHERE id = v_approval.id;
            RETURN jsonb_build_object('ok', false, 'error', 'Solicitação expirada. Abra uma nova solicitação.');
        END IF;

        UPDATE public.ia_hub_approvals
        SET status = CASE WHEN lower(coalesce(v_payload->>'decision', '')) = 'approved' THEN 'approved' ELSE 'rejected' END,
            decision_note = coalesce(v_payload->>'decision_note', ''),
            decided_by = coalesce(nullif(trim(v_payload->>'decided_by'), ''), 'Abimael'),
            decided_at = now(),
            updated_at = now()
        WHERE id = v_approval.id AND status = 'pending'
        RETURNING * INTO v_approval;

        IF v_approval.task_id IS NOT NULL THEN
            UPDATE public.ia_hub_tasks
            SET status = CASE WHEN v_approval.status = 'approved' THEN 'in_progress' ELSE 'blocked' END,
                version = version + 1,
                updated_at = now()
            WHERE id = v_approval.task_id;
        END IF;

        INSERT INTO public.ia_hub_audit_events (event_type, actor_agent, entity_type, entity_id, entity_code, after_state)
        VALUES ('approval_' || v_approval.status, v_agent, 'approval', v_approval.id, v_approval.approval_code, to_jsonb(v_approval));

        RETURN jsonb_build_object('ok', true, 'approval', to_jsonb(v_approval));

    ELSIF p_action = 'verify_and_consume_approval' THEN
        v_approval_uuid := CASE WHEN nullif(trim(v_payload->>'approval_id'), '') ~* '^[0-9a-f-]{36}$' THEN (v_payload->>'approval_id')::uuid ELSE NULL END;
        v_payload_hash := encode(sha256(convert_to(coalesce(v_payload->'payload', '{}'::jsonb)::text, 'UTF8')), 'hex');

        SELECT * INTO v_approval
        FROM public.ia_hub_approvals
        WHERE (v_approval_uuid IS NOT NULL AND id = v_approval_uuid)
           OR (nullif(trim(v_payload->>'approval_code'), '') IS NOT NULL AND approval_code = upper(trim(v_payload->>'approval_code')))
        LIMIT 1;

        IF NOT FOUND THEN
            RETURN jsonb_build_object('ok', false, 'error', 'Aprovação não encontrada.');
        END IF;

        IF v_approval.status <> 'approved' THEN
            INSERT INTO public.ia_hub_audit_events (event_type, actor_agent, entity_type, entity_id, entity_code, metadata)
            VALUES ('approval_consume_blocked', v_agent, 'approval', v_approval.id, v_approval.approval_code, jsonb_build_object('reason', 'status_' || v_approval.status));
            RETURN jsonb_build_object('ok', false, 'error', 'Bloqueado: aprovação não está aprovada (status=' || v_approval.status || ').');
        END IF;

        IF v_approval.consumed_at IS NOT NULL THEN
            INSERT INTO public.ia_hub_audit_events (event_type, actor_agent, entity_type, entity_id, entity_code, metadata)
            VALUES ('approval_consume_blocked', v_agent, 'approval', v_approval.id, v_approval.approval_code, jsonb_build_object('reason', 'already_consumed'));
            RETURN jsonb_build_object('ok', false, 'error', 'Bloqueado: aprovação já foi consumida (uso único).');
        END IF;

        IF v_approval.expires_at <= now() THEN
            UPDATE public.ia_hub_approvals SET status = 'expired', updated_at = now() WHERE id = v_approval.id;
            INSERT INTO public.ia_hub_audit_events (event_type, actor_agent, entity_type, entity_id, entity_code, metadata)
            VALUES ('approval_consume_blocked', v_agent, 'approval', v_approval.id, v_approval.approval_code, jsonb_build_object('reason', 'expired'));
            RETURN jsonb_build_object('ok', false, 'error', 'Bloqueado: aprovação expirada.');
        END IF;

        IF v_approval.payload_hash <> v_payload_hash THEN
            INSERT INTO public.ia_hub_audit_events (event_type, actor_agent, entity_type, entity_id, entity_code, metadata)
            VALUES ('approval_consume_blocked', v_agent, 'approval', v_approval.id, v_approval.approval_code, jsonb_build_object('reason', 'payload_hash_mismatch'));
            RETURN jsonb_build_object('ok', false, 'error', 'Bloqueado: payload diferente do aprovado (hash divergente).');
        END IF;

        UPDATE public.ia_hub_approvals
        SET consumed_at = now(),
            execution_result = coalesce(v_payload->'execution_result', '{}'::jsonb),
            updated_at = now()
        WHERE id = v_approval.id AND status = 'approved' AND consumed_at IS NULL AND expires_at > now() AND payload_hash = v_payload_hash
        RETURNING * INTO v_approval;

        IF NOT FOUND THEN
            RETURN jsonb_build_object('ok', false, 'error', 'Bloqueado: corrida ao consumir aprovação.');
        END IF;

        INSERT INTO public.ia_hub_audit_events (event_type, actor_agent, entity_type, entity_id, entity_code, after_state)
        VALUES ('approval_consumed', v_agent, 'approval', v_approval.id, v_approval.approval_code, to_jsonb(v_approval));

        RETURN jsonb_build_object('ok', true, 'consumed', true, 'approval', to_jsonb(v_approval));

    ELSIF p_action = 'list_approvals' THEN
        SELECT coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb)
        INTO v_result
        FROM (
            SELECT * FROM public.ia_hub_approvals
            WHERE (nullif(trim(v_payload->>'status'), '') IS NULL OR status = trim(v_payload->>'status'))
            ORDER BY created_at DESC LIMIT v_limit
        ) a;
        RETURN jsonb_build_object('ok', true, 'count', coalesce(jsonb_array_length(v_result), 0), 'approvals', v_result);

    ELSIF p_action = 'read_audit_events' THEN
        SELECT coalesce(jsonb_agg(to_jsonb(e)), '[]'::jsonb)
        INTO v_result
        FROM (
            SELECT * FROM public.ia_hub_audit_events
            WHERE (nullif(trim(v_payload->>'entity_type'), '') IS NULL OR entity_type = lower(trim(v_payload->>'entity_type')))
              AND (nullif(trim(v_payload->>'entity_code'), '') IS NULL OR upper(coalesce(entity_code, '')) = upper(trim(v_payload->>'entity_code')))
              AND (nullif(trim(v_payload->>'actor_agent'), '') IS NULL OR lower(actor_agent) = lower(trim(v_payload->>'actor_agent')))
            ORDER BY created_at DESC LIMIT v_limit
        ) e;
        RETURN jsonb_build_object('ok', true, 'count', coalesce(jsonb_array_length(v_result), 0), 'events', v_result);

    ELSIF p_action = 'get_sync_state' THEN
        SELECT coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb)
        INTO v_result
        FROM public.ia_hub_sync_state s
        WHERE (nullif(trim(v_payload->>'integration_key'), '') IS NULL OR s.integration_key = trim(v_payload->>'integration_key'));
        RETURN jsonb_build_object('ok', true, 'sync_states', v_result);

    ELSIF p_action = 'upsert_sync_state' THEN
        v_cursor_new := nullif(trim(v_payload->>'cursor_value'), '');
        SELECT * INTO v_sync_rec
        FROM public.ia_hub_sync_state
        WHERE integration_key = coalesce(nullif(trim(v_payload->>'integration_key'), ''), 'gmail_iahub');

        -- Monotonic numeric cursor protection (ignore out-of-order older historyId unless force_reset_cursor=true)
        IF FOUND
           AND coalesce((v_payload->>'force_reset_cursor')::boolean, false) = false
           AND v_cursor_new ~ '^\d+$'
           AND coalesce(v_sync_rec.cursor_value, '') ~ '^\d+$'
           AND v_cursor_new::bigint < v_sync_rec.cursor_value::bigint THEN
            RETURN jsonb_build_object(
                'ok', true,
                'ignored_stale_cursor', true,
                'sync_state', to_jsonb(v_sync_rec)
            );
        END IF;

        INSERT INTO public.ia_hub_sync_state (
            integration_key, mailbox, cursor_value, watch_expires_at, last_success_at, status, last_error, metadata, updated_at
        ) VALUES (
            coalesce(nullif(trim(v_payload->>'integration_key'), ''), 'gmail_iahub'),
            coalesce(nullif(trim(v_payload->>'mailbox'), ''), 'abimaelbalbino12@gmail.com'),
            v_cursor_new,
            CASE WHEN nullif(trim(v_payload->>'watch_expires_at'), '') IS NOT NULL THEN (v_payload->>'watch_expires_at')::timestamptz ELSE NULL END,
            CASE WHEN coalesce(v_payload->>'status', 'ok') = 'ok' THEN now() ELSE NULL END,
            coalesce(nullif(trim(v_payload->>'status'), ''), 'ok'),
            nullif(v_payload->>'last_error', ''),
            coalesce(v_payload->'metadata', '{}'::jsonb),
            now()
        )
        ON CONFLICT (integration_key) DO UPDATE SET
            mailbox = coalesce(nullif(trim(v_payload->>'mailbox'), ''), public.ia_hub_sync_state.mailbox),
            cursor_value = coalesce(v_cursor_new, public.ia_hub_sync_state.cursor_value),
            watch_expires_at = CASE WHEN v_payload ? 'watch_expires_at' AND nullif(trim(v_payload->>'watch_expires_at'), '') IS NOT NULL THEN (v_payload->>'watch_expires_at')::timestamptz ELSE public.ia_hub_sync_state.watch_expires_at END,
            last_success_at = CASE WHEN coalesce(v_payload->>'status', 'ok') = 'ok' THEN now() ELSE public.ia_hub_sync_state.last_success_at END,
            status = coalesce(nullif(trim(v_payload->>'status'), ''), public.ia_hub_sync_state.status),
            last_error = CASE WHEN v_payload ? 'last_error' THEN nullif(v_payload->>'last_error', '') ELSE public.ia_hub_sync_state.last_error END,
            metadata = public.ia_hub_sync_state.metadata || coalesce(v_payload->'metadata', '{}'::jsonb),
            updated_at = now()
        RETURNING * INTO v_sync_rec;

        INSERT INTO public.ia_hub_audit_events (event_type, actor_agent, entity_type, entity_code, after_state)
        VALUES ('sync_state_updated', v_agent, 'sync_state', v_sync_rec.integration_key, to_jsonb(v_sync_rec));

        RETURN jsonb_build_object('ok', true, 'ignored_stale_cursor', false, 'sync_state', to_jsonb(v_sync_rec));

    ELSIF p_action = 'get_daily_digest' THEN
        -- Zapia-spec daily digest: open actionable items only, America/Sao_Paulo timestamps
        SELECT jsonb_build_object(
            'ok', true,
            'generated_at_brt', to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD HH24:MI:SS'),
            'timezone', 'America/Sao_Paulo',
            'action_required_by_abimael', jsonb_build_object(
                'pending_approvals', coalesce((
                    SELECT jsonb_agg(jsonb_build_object(
                        'code', approval_code, 'title', title, 'requested_by', requested_by, 'risk_level', risk_level,
                        'expires_at_brt', to_char(expires_at AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD HH24:MI'),
                        'status', status, 'next_step', 'Aprovar ou recusar no Guardian do Medusa'
                    ) ORDER BY expires_at ASC)
                    FROM public.ia_hub_approvals
                    WHERE status = 'pending' AND expires_at > now()
                ), '[]'::jsonb),
                'decisions_awaiting_abimael', coalesce((
                    SELECT jsonb_agg(jsonb_build_object(
                        'code', decision_code, 'title', title, 'proposed_by', proposed_by, 'domain', domain,
                        'status', status, 'next_step', 'Validar decisão proposta'
                    ) ORDER BY created_at DESC)
                    FROM public.ia_hub_decisions WHERE status = 'proposed'
                ), '[]'::jsonb),
                'blocked_or_overdue_tasks', coalesce((
                    SELECT jsonb_agg(jsonb_build_object(
                        'code', task_code, 'title', title, 'assigned_to', assigned_to, 'priority', priority,
                        'due_at_brt', CASE WHEN due_at IS NOT NULL THEN to_char(due_at AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD HH24:MI') ELSE NULL END,
                        'status', status, 'next_step', coalesce(result_summary, 'Destravar ou reatribuir tarefa')
                    ) ORDER BY created_at DESC)
                    FROM public.ia_hub_tasks
                    WHERE status IN ('blocked', 'waiting_approval')
                       OR (status NOT IN ('done', 'cancelled') AND due_at IS NOT NULL AND due_at < now())
                ), '[]'::jsonb)
            ),
            'informative_open_tasks_with_deadline', coalesce((
                SELECT jsonb_agg(jsonb_build_object(
                    'code', task_code, 'title', title, 'assigned_to', assigned_to, 'priority', priority,
                    'due_at_brt', to_char(due_at AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD HH24:MI'),
                    'status', status
                ) ORDER BY due_at ASC)
                FROM public.ia_hub_tasks
                WHERE status IN ('open', 'claimed', 'in_progress', 'review') AND due_at IS NOT NULL AND due_at >= now()
            ), '[]'::jsonb)
        ) INTO v_result;
        RETURN v_result;

    ELSIF p_action = 'record_alert_if_new' THEN
        v_code := upper(coalesce(nullif(trim(v_payload->>'entity_code'), ''), 'UNKNOWN')) || ':' || lower(coalesce(nullif(trim(v_payload->>'event_type'), ''), 'alert'));
        INSERT INTO public.ia_hub_alert_log (dedupe_key, entity_code, event_type, severity, channel, payload)
        VALUES (
            v_code,
            upper(coalesce(nullif(trim(v_payload->>'entity_code'), ''), 'UNKNOWN')),
            lower(coalesce(nullif(trim(v_payload->>'event_type'), ''), 'alert')),
            lower(coalesce(nullif(trim(v_payload->>'severity'), ''), 'alta')),
            coalesce(nullif(trim(v_payload->>'channel'), ''), 'zapia_gmail_bridge'),
            coalesce(v_payload->'payload', '{}'::jsonb)
        )
        ON CONFLICT (dedupe_key) DO NOTHING;

        RETURN jsonb_build_object('ok', true, 'dedupe_key', v_code, 'should_notify', FOUND);

    ELSIF p_action = 'update_agent_status' THEN
        v_task_uuid := CASE WHEN nullif(trim(v_payload->>'current_task_id'), '') ~* '^[0-9a-f-]{36}$' THEN (v_payload->>'current_task_id')::uuid ELSE NULL END;

        INSERT INTO public.ia_hub_agent_status (agent_id, display_name, role, availability, current_task_id, notes, last_seen_at, updated_at)
        VALUES (
            v_agent, initcap(v_agent), 'Agente IA-Hub',
            lower(coalesce(nullif(trim(v_payload->>'availability'), ''), 'online')),
            v_task_uuid, coalesce(v_payload->>'notes', ''), now(), now()
        )
        ON CONFLICT (agent_id) DO UPDATE SET
            availability = coalesce(lower(nullif(trim(v_payload->>'availability'), '')), public.ia_hub_agent_status.availability),
            current_task_id = CASE WHEN v_payload ? 'current_task_id' THEN v_task_uuid ELSE public.ia_hub_agent_status.current_task_id END,
            notes = coalesce(v_payload->>'notes', public.ia_hub_agent_status.notes),
            last_seen_at = now(), updated_at = now();

        SELECT to_jsonb(a) INTO v_result FROM public.ia_hub_agent_status a WHERE a.agent_id = v_agent;
        RETURN jsonb_build_object('ok', true, 'agent', v_result);

    ELSIF p_action = 'list_agents' THEN
        SELECT coalesce(jsonb_agg(to_jsonb(a) ORDER BY a.agent_id), '[]'::jsonb)
        INTO v_result FROM public.ia_hub_agent_status a;
        RETURN jsonb_build_object('ok', true, 'agents', v_result);

    ELSE
        RETURN jsonb_build_object('ok', false, 'error', 'Ação desconhecida: ' || coalesce(p_action, 'null'));
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.ia_hub_exec(TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ia_hub_exec(TEXT, TEXT, TEXT, JSONB) TO anon, authenticated, service_role;
