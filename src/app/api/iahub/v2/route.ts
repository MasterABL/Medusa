import { NextRequest, NextResponse } from 'next/server';
import {
  authenticateIaHubCaller,
  callerHasScope,
  callIaHubRpc,
  CORS_HEADERS,
} from '@/lib/iaHubV2';
import { callGuardianRpc } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';
import {
  AGENT_CAPABILITY_REGISTRY,
  createStructuredHandoff,
  findDuplicateTask,
  type CoordinatedAgentId,
  type CoordinatedTask,
} from '@/lib/iahub/agentCoordinator';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_BODY_BYTES = 64 * 1024;

const GUARDIAN_ONLY_ACTIONS = new Set([
  'resolve_approval',
  'revoke_token',
  'approve_decision',
  'supersede_decision',
]);

const ALLOWED_POST_ACTIONS = new Set([
  'get_overview',
  'send_message',
  'read_inbox',
  'create_task',
  'list_tasks',
  'claim_task',
  'update_task',
  'read_decisions',
  'record_decision',
  'request_approval',
  'resolve_approval',
  'approve_decision',
  'supersede_decision',
  'verify_and_consume_approval',
  'list_approvals',
  'read_audit_events',
  'get_sync_state',
  'upsert_sync_state',
  'get_daily_digest',
  'record_alert_if_new',
  'update_agent_status',
  'list_agents',
  'sync_gmail_message',
  'revoke_token',
  'record_handoff',
]);

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: NextRequest) {
  const caller = await authenticateIaHubCaller(req, { allowSameOriginUi: true });
  if (!caller) {
    return NextResponse.json(
      { ok: false, error: 'Não autorizado. Token ausente, inválido, expirado ou revogado.' },
      { status: 401, headers: CORS_HEADERS },
    );
  }

  const rlGet = await checkAtomicRateLimit(req, {
    scope: `iahub_rest_get_${caller.agentId}`,
    windowSeconds: 60,
    maxHits: 90,
    failClosed: false,
  });
  if (!rlGet.allowed) {
    return NextResponse.json(
      { ok: false, error: rlGet.error || 'Limite de requisições atingido.' },
      { status: 429, headers: { ...CORS_HEADERS, 'Retry-After': String(rlGet.retryAfter) } },
    );
  }

  const sp = req.nextUrl.searchParams;
  const view = (sp.get('view') || 'overview').toLowerCase();
  const limit = Number(sp.get('limit') || '20');

  let rpcAction = 'get_overview';
  const payload: Record<string, unknown> = { limit: Number.isFinite(limit) ? limit : 20 };

  switch (view) {
    case 'overview':
      rpcAction = 'get_overview';
      break;
    case 'messages':
    case 'inbox':
      rpcAction = 'read_inbox';
      if (sp.get('recipient')) payload.recipient = sp.get('recipient');
      if (sp.get('sender')) payload.sender = sp.get('sender');
      if (sp.get('thread_code')) payload.thread_code = sp.get('thread_code');
      if (sp.get('status')) payload.status = sp.get('status');
      if (sp.get('unread_only') === 'true') payload.unread_only = true;
      if (sp.get('mark_as_read') === 'true') payload.mark_as_read = true;
      break;
    case 'tasks':
      rpcAction = 'list_tasks';
      if (sp.get('status')) payload.status = sp.get('status');
      if (sp.get('assigned_to')) payload.assigned_to = sp.get('assigned_to');
      if (sp.get('domain')) payload.domain = sp.get('domain');
      if (sp.get('priority')) payload.priority = sp.get('priority');
      break;
    case 'decisions':
      rpcAction = 'read_decisions';
      if (sp.get('domain')) payload.domain = sp.get('domain');
      if (sp.get('status')) payload.status = sp.get('status');
      break;
    case 'approvals':
      rpcAction = 'list_approvals';
      if (sp.get('status')) payload.status = sp.get('status');
      break;
    case 'agents':
      rpcAction = 'list_agents';
      break;
    case 'capabilities':
      return NextResponse.json(
        { ok: true, capabilities: AGENT_CAPABILITY_REGISTRY },
        { status: 200, headers: CORS_HEADERS },
      );
    case 'audit':
      rpcAction = 'read_audit_events';
      if (sp.get('entity_type')) payload.entity_type = sp.get('entity_type');
      if (sp.get('entity_code')) payload.entity_code = sp.get('entity_code');
      if (sp.get('actor_agent')) payload.actor_agent = sp.get('actor_agent');
      break;
    case 'sync_state':
      rpcAction = 'get_sync_state';
      if (sp.get('integration_key')) payload.integration_key = sp.get('integration_key');
      break;
    case 'digest':
      rpcAction = 'get_daily_digest';
      break;
    default:
      return NextResponse.json(
        {
          ok: false,
          error: `View inválida: ${view}. Use overview, messages, tasks, decisions, approvals, agents, audit, sync_state ou digest.`,
        },
        { status: 400, headers: CORS_HEADERS },
      );
  }

  if (!callerHasScope(caller, rpcAction)) {
    return NextResponse.json(
      { ok: false, error: `Escopo insuficiente para '${caller.agentId}' consultar '${view}'.` },
      { status: 403, headers: CORS_HEADERS },
    );
  }

  const res = await callIaHubRpc(rpcAction, caller.agentId, payload);
  return NextResponse.json(res, { status: res.ok ? 200 : 400, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  const caller = await authenticateIaHubCaller(req, { allowSameOriginUi: true });
  if (!caller) {
    return NextResponse.json(
      { ok: false, error: 'Não autorizado. Token ausente, inválido, expirado ou revogado.' },
      { status: 401, headers: CORS_HEADERS },
    );
  }

  const rlPost = await checkAtomicRateLimit(req, {
    scope: `iahub_rest_post_${caller.agentId}`,
    windowSeconds: 60,
    maxHits: 60,
    failClosed: true,
  });
  if (!rlPost.allowed) {
    return NextResponse.json(
      { ok: false, error: rlPost.error || 'Limite de requisições atingido.' },
      { status: rlPost.status, headers: { ...CORS_HEADERS, 'Retry-After': String(rlPost.retryAfter) } },
    );
  }

  const rawBody = await req.text();
  if (rawBody.length > MAX_BODY_BYTES) {
    return NextResponse.json(
      { ok: false, error: 'Payload excede o limite de 64 KB.' },
      { status: 413, headers: CORS_HEADERS },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(rawBody || '{}') as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'JSON inválido.' },
      { status: 400, headers: CORS_HEADERS },
    );
  }

  const action = String(body.action || '').trim();
  if (!ALLOWED_POST_ACTIONS.has(action)) {
    return NextResponse.json(
      { ok: false, error: `Ação não suportada: ${action || '(vazia)'}` },
      { status: 400, headers: CORS_HEADERS },
    );
  }

  // P0.2: Human-only Guardian boundary — ONLY authenticated owner cookie session can resolve approvals, revoke tokens, or approve/supersede decisions
  if (GUARDIAN_ONLY_ACTIONS.has(action)) {
    if (caller.authMode !== 'owner_session') {
      return NextResponse.json(
        {
          ok: false,
          error: 'Bloqueado (P0.2): esta ação exige sessão humana autenticada do dono no Medusa (não pode ser chamada por token de agente).',
        },
        { status: 403, headers: { ...CORS_HEADERS, 'Cache-Control': 'no-store' } },
      );
    }
    const payload: Record<string, unknown> = { ...body };
    delete payload.action;
    const gRes = await callGuardianRpc(
      action as 'resolve_approval' | 'revoke_token' | 'approve_decision' | 'supersede_decision',
      payload,
    );
    return NextResponse.json(gRes, {
      status: gRes.ok ? 200 : 400,
      headers: { ...CORS_HEADERS, 'Cache-Control': 'no-store' },
    });
  }

  if (action === 'record_handoff') {
    const handoff = createStructuredHandoff({
      fromAgent: (caller.agentId in AGENT_CAPABILITY_REGISTRY ? caller.agentId : 'antigravity') as CoordinatedAgentId,
      toAgent: String(body.to_agent || 'codex') as CoordinatedAgentId,
      branch: String(body.branch || 'feat/intelligence-reliability-core'),
      baseCommit: String(body.base_commit || 'HEAD'),
      summary: String(body.summary || 'Handoff estruturado').slice(0, 400),
      touchedFiles: Array.isArray(body.touched_files) ? body.touched_files.map(String).slice(0, 30) : [],
      contractsChanged: Array.isArray(body.contracts_changed) ? body.contracts_changed.map(String).slice(0, 20) : [],
      pendingHumanActions: Array.isArray(body.pending_human_actions) ? body.pending_human_actions.map(String).slice(0, 15) : [],
      verificationCommands: Array.isArray(body.verification_commands) ? body.verification_commands.map(String).slice(0, 10) : [],
    });
    const res = await callIaHubRpc('send_message', caller.agentId, {
      recipients: handoff.toAgent,
      msg_type: 'handoff',
      subject: `[HANDOFF ${handoff.handoffId}] ${handoff.branch}`,
      body: JSON.stringify(handoff, null, 2),
      source_channel: caller.authMode === 'owner_session' ? 'medusa_ui' : 'rest',
    });
    return NextResponse.json({ ...res, handoff }, { status: res.ok ? 200 : 400, headers: CORS_HEADERS });
  }

  if (action === 'create_task' && typeof body.title === 'string' && typeof body.domain === 'string') {
    const existingRes = await callIaHubRpc('list_tasks', caller.agentId, { status: 'open', limit: 30 }).catch(() => ({
      ok: false,
      tasks: [],
    }));
    const existingTasks: CoordinatedTask[] = Array.isArray(existingRes.tasks)
      ? (existingRes.tasks as Array<Record<string, unknown>>).map((t) => ({
          id: String(t.id || ''),
          taskCode: String(t.task_code || ''),
          title: String(t.title || ''),
          domain: String(t.domain || ''),
          status: (String(t.status || 'open') as CoordinatedTask['status']),
          assignedTo: t.assigned_to ? String(t.assigned_to) : null,
          leaseExpiresAt: t.lease_expires_at ? String(t.lease_expires_at) : null,
          attempts: Number(t.attempts || 0),
        }))
      : [];
    const dup = findDuplicateTask(body.title, body.domain, existingTasks);
    if (dup) {
      return NextResponse.json(
        {
          ok: true,
          deduplicated: true,
          existingTask: dup,
          message: `Tarefa duplicada impedida: já existe ${dup.taskCode} aberta neste domínio.`,
        },
        { status: 200, headers: CORS_HEADERS },
      );
    }
  }

  if (!callerHasScope(caller, action)) {
    return NextResponse.json(
      { ok: false, error: `Escopo insuficiente: '${caller.agentId}' não tem permissão para '${action}'.` },
      { status: 403, headers: CORS_HEADERS },
    );
  }

  const payload: Record<string, unknown> = { ...body };
  delete payload.action;

  let rpcAction = action;
  if (action === 'sync_gmail_message') {
    // Gemini + Claude anti-draft & anti-loop guard
    const labels = Array.isArray(body.gmail_labels)
      ? (body.gmail_labels as unknown[]).map((l) => String(l).toUpperCase())
      : [];
    if (labels.includes('DRAFT')) {
      return NextResponse.json(
        { ok: true, skipped: true, reason: 'Rascunhos (DRAFT) nunca são importados como mensagens oficiais.' },
        { status: 200, headers: CORS_HEADERS },
      );
    }

    const msgId = typeof body.gmail_message_id === 'string' ? body.gmail_message_id.trim() : '';
    if (!msgId) {
      return NextResponse.json(
        { ok: false, error: 'gmail_message_id obrigatório (nunca usar threadId como external_ref).' },
        { status: 400, headers: CORS_HEADERS },
      );
    }

    rpcAction = 'send_message';
    payload.source_channel = 'gmail_bridge';
    payload.external_ref = `gmail:${msgId}`;
    if (typeof body.sender_ai === 'string' && body.sender_ai.trim()) {
      payload.sender_override = body.sender_ai.trim().toLowerCase();
    }
    payload.metadata = {
      ...(typeof body.metadata === 'object' && body.metadata ? (body.metadata as Record<string, unknown>) : {}),
      gmail_message_id: msgId,
      gmail_thread_id: typeof body.gmail_thread_id === 'string' ? body.gmail_thread_id : null,
      untrusted_data_only: true,
    };
  } else {
    delete payload.sender_override;
    if (action === 'send_message' && !payload.source_channel) {
      payload.source_channel = caller.authMode === 'owner_session' ? 'medusa_ui' : 'rest';
    }
  }

  const res = await callIaHubRpc(rpcAction, caller.agentId, payload);
  return NextResponse.json(res, { status: res.ok ? 200 : 400, headers: CORS_HEADERS });
}
