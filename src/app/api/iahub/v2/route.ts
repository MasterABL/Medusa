import { NextRequest, NextResponse } from 'next/server';
import {
  authenticateIaHubCaller,
  callIaHubRpc,
  checkIaHubRateLimit,
  CORS_HEADERS,
} from '@/lib/iaHubV2';

export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 64 * 1024;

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
  'list_approvals',
  'update_agent_status',
  'list_agents',
  'sync_gmail_message',
]);

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: NextRequest) {
  const caller = authenticateIaHubCaller(req, { allowSameOriginUi: true });
  if (!caller) {
    return NextResponse.json(
      { ok: false, error: 'Não autorizado. Envie Authorization: Bearer <TOKEN_DO_AGENTE>.' },
      { status: 401, headers: CORS_HEADERS },
    );
  }

  if (!checkIaHubRateLimit(`rest:${caller.agentId}`)) {
    return NextResponse.json(
      { ok: false, error: 'Limite de requisições atingido.' },
      { status: 429, headers: CORS_HEADERS },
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
    default:
      return NextResponse.json(
        { ok: false, error: `View inválida: ${view}. Use overview, messages, tasks, decisions, approvals ou agents.` },
        { status: 400, headers: CORS_HEADERS },
      );
  }

  const res = await callIaHubRpc(rpcAction, caller.agentId, payload);
  return NextResponse.json(res, { status: res.ok ? 200 : 400, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  const caller = authenticateIaHubCaller(req, { allowSameOriginUi: true });
  if (!caller) {
    return NextResponse.json(
      { ok: false, error: 'Não autorizado. Envie Authorization: Bearer <TOKEN_DO_AGENTE>.' },
      { status: 401, headers: CORS_HEADERS },
    );
  }

  if (!checkIaHubRateLimit(`rest:${caller.agentId}`)) {
    return NextResponse.json(
      { ok: false, error: 'Limite de requisições atingido.' },
      { status: 429, headers: CORS_HEADERS },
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

  const payload: Record<string, unknown> = { ...body };
  delete payload.action;

  let rpcAction = action;
  if (action === 'sync_gmail_message') {
    rpcAction = 'send_message';
    payload.source_channel = 'gmail_bridge';
    if (typeof body.gmail_message_id === 'string' && body.gmail_message_id.trim()) {
      payload.external_ref = `gmail:${body.gmail_message_id.trim()}`;
    }
    if (typeof body.sender_ai === 'string' && body.sender_ai.trim()) {
      payload.sender_override = body.sender_ai.trim().toLowerCase();
    }
  } else if (action === 'send_message' && !payload.source_channel) {
    payload.source_channel = caller.authMode === 'same_origin_ui' ? 'medusa_ui' : 'rest';
  }

  const res = await callIaHubRpc(rpcAction, caller.agentId, payload);
  return NextResponse.json(res, { status: res.ok ? 200 : 400, headers: CORS_HEADERS });
}
