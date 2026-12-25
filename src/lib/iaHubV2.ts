import crypto from 'crypto';
import type { NextRequest } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';

export type IaHubAgentId =
  | 'antigravity'
  | 'claude'
  | 'chatgpt'
  | 'gemini'
  | 'zapia'
  | 'orchestrator'
  | 'guardian'
  | 'abimael';

export interface AuthenticatedCaller {
  agentId: IaHubAgentId;
  authMode: 'db_token' | 'env_token' | 'bridge_secret' | 'owner_session';
  scopes: string[];
}

const VALID_AGENTS = new Set<string>([
  'antigravity',
  'claude',
  'chatgpt',
  'gemini',
  'zapia',
  'orchestrator',
  'guardian',
  'abimael',
]);

const DEFAULT_SCOPES_BY_AGENT: Record<string, string[]> = {
  antigravity: ['read', 'message', 'task', 'decision', 'approval_request', 'approval_consume', 'sync', 'audit', 'digest'],
  claude: ['read', 'message', 'task', 'decision', 'approval_request', 'audit'],
  chatgpt: ['read', 'message', 'task', 'decision', 'approval_request', 'audit'],
  gemini: ['read', 'message', 'task', 'decision', 'approval_request', 'sync'],
  zapia: ['read', 'message', 'task', 'digest', 'alert'],
  orchestrator: ['read', 'message', 'task', 'sync', 'digest', 'alert', 'approval_consume'],
  guardian: ['read', 'message', 'task', 'decision', 'approval_request', 'approval_resolve', 'approval_consume', 'audit', 'digest', 'alert', 'sync', 'admin'],
  abimael: ['read', 'message', 'task', 'decision', 'approval_request', 'approval_resolve', 'approval_consume', 'audit', 'digest', 'alert', 'sync', 'admin'],
};

const ACTION_REQUIRED_SCOPE: Record<string, string> = {
  get_overview: 'read',
  read_inbox: 'read',
  list_tasks: 'read',
  read_decisions: 'read',
  list_approvals: 'read',
  list_agents: 'read',
  get_sync_state: 'read',
  read_audit_events: 'audit',
  send_message: 'message',
  sync_gmail_message: 'sync',
  upsert_sync_state: 'sync',
  create_task: 'task',
  claim_task: 'task',
  update_task: 'task',
  update_agent_status: 'read',
  record_decision: 'decision',
  request_approval: 'approval_request',
  resolve_approval: 'approval_resolve',
  verify_and_consume_approval: 'approval_consume',
  get_daily_digest: 'digest',
  record_alert_if_new: 'alert',
  revoke_token: 'admin',
};

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQ = 120;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkIaHubRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX_REQ) return false;
  entry.count += 1;
  return true;
}

export function callerHasScope(caller: AuthenticatedCaller, action: string): boolean {
  const needed = ACTION_REQUIRED_SCOPE[action];
  if (!needed) return false;
  return caller.scopes.includes(needed) || caller.scopes.includes('admin');
}

function safeEqual(a: string, b: string): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function parseEnvAgentTokenMap(): Record<string, string> {
  const raw = (process.env.IAHUB_AGENT_TOKENS || '').trim();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && v.trim() && VALID_AGENTS.has(k.toLowerCase())) {
        out[k.toLowerCase()] = v.trim();
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function extractBearerToken(req: NextRequest): string {
  const auth = req.headers.get('authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  const headerToken = req.headers.get('x-iahub-token') || '';
  if (headerToken.trim()) return headerToken.trim();
  const queryToken = req.nextUrl.searchParams.get('token') || '';
  return queryToken.trim();
}

export function isTrustedSameOriginUiRequest(req: NextRequest): boolean {
  const secFetchSite = (req.headers.get('sec-fetch-site') || '').toLowerCase();
  const host = (req.headers.get('host') || '').toLowerCase();
  if (!host) return false;
  const origin = req.headers.get('origin') || '';
  const referer = req.headers.get('referer') || '';

  if (secFetchSite === 'same-origin') {
    if (!origin && !referer) return true;
    try {
      const refHost = new URL(origin || referer).host.toLowerCase();
      return refHost === host;
    } catch {
      return false;
    }
  }
  return false;
}

export interface IaHubRpcResult {
  ok: boolean;
  error?: string;
  [key: string]: unknown;
}

export async function callIaHubRpc(
  action: string,
  agentId: string,
  payload: Record<string, unknown> = {},
): Promise<IaHubRpcResult> {
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
  // Automatically upgrades to SUPABASE_SERVICE_ROLE_KEY when configured on Vercel
  const serverKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  const dbSecret = (process.env.IAHUB_MCP_DB_SECRET || '').trim();

  if (!supabaseUrl || !serverKey || !dbSecret) {
    return {
      ok: false,
      error: 'Configuração do IA-Hub 2.1 incompleta no servidor (Supabase/DB secret).',
    };
  }

  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/ia_hub_exec`, {
      method: 'POST',
      headers: {
        apikey: serverKey,
        Authorization: `Bearer ${serverKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        p_db_secret: dbSecret,
        p_action: action,
        p_agent: agentId,
        p_payload: payload,
      }),
      cache: 'no-store',
    });

    const text = await res.text();
    if (!res.ok) {
      let msg = `Supabase RPC HTTP ${res.status}`;
      try {
        const parsed = JSON.parse(text) as { message?: string };
        if (parsed.message) msg = parsed.message;
      } catch {}
      return { ok: false, error: msg };
    }

    const data = JSON.parse(text) as IaHubRpcResult;
    return data && typeof data === 'object' ? data : { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Erro ao conectar na memória compartilhada.',
    };
  }
}

export async function authenticateIaHubCaller(
  req: NextRequest,
  options: { allowSameOriginUi?: boolean } = {},
): Promise<AuthenticatedCaller | null> {
  const token = extractBearerToken(req);

  if (token) {
    // 1. Primary SSOT: revocable hashed tokens in private.ia_hub_agent_tokens
    const dbAuth = await callIaHubRpc('authenticate_token', 'orchestrator', { token });
    if (dbAuth.ok && typeof dbAuth.agent_id === 'string' && VALID_AGENTS.has(dbAuth.agent_id.toLowerCase())) {
      const id = dbAuth.agent_id.toLowerCase() as IaHubAgentId;
      const scopes = Array.isArray(dbAuth.scopes)
        ? (dbAuth.scopes as unknown[]).map((s) => String(s))
        : DEFAULT_SCOPES_BY_AGENT[id] || ['read'];
      return { agentId: id, authMode: 'db_token', scopes };
    }
    // Hard reject explicitly revoked or expired DB tokens (never bypass via env fallback!)
    if (dbAuth.error === 'token_revoked' || dbAuth.error === 'token_expired') {
      return null;
    }

    // 2. Fallback: env token map (only when token is not tracked in DB table)
    const tokenMap = parseEnvAgentTokenMap();
    for (const [agentId, expected] of Object.entries(tokenMap)) {
      if (safeEqual(token, expected)) {
        const id = agentId as IaHubAgentId;
        return {
          agentId: id,
          authMode: 'env_token',
          scopes: DEFAULT_SCOPES_BY_AGENT[id] || ['read'],
        };
      }
    }

    // 3. Bridge secret for legacy Apps Script webhook -> orchestrator scope only
    const bridgeSecret = (process.env.IAHUB_BRIDGE_SECRET || '').trim();
    if (bridgeSecret && safeEqual(token, bridgeSecret)) {
      return {
        agentId: 'orchestrator',
        authMode: 'bridge_secret',
        scopes: DEFAULT_SCOPES_BY_AGENT.orchestrator,
      };
    }

    return null;
  }

  // P0.4 + P0.5: UI access requires cryptographically verified Option A owner cookie + live session_version + CSRF Origin check
  if (options.allowSameOriginUi) {
    const ownerAuth = await requireOwnerSession(req);
    if (ownerAuth.ok) {
      return {
        agentId: 'guardian',
        authMode: 'owner_session',
        scopes: DEFAULT_SCOPES_BY_AGENT.guardian,
      };
    }
  }

  return null;
}

export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers':
    'Content-Type, Authorization, x-iahub-token, Mcp-Session-Id, MCP-Protocol-Version',
};
