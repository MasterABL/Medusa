import crypto from 'crypto';
import type { NextRequest } from 'next/server';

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
  authMode: 'bearer_agent' | 'bridge_secret' | 'same_origin_ui';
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

function safeEqual(a: string, b: string): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function parseAgentTokenMap(): Record<string, string> {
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

export function authenticateIaHubCaller(
  req: NextRequest,
  options: { allowSameOriginUi?: boolean } = {},
): AuthenticatedCaller | null {
  const token = extractBearerToken(req);

  if (token) {
    const tokenMap = parseAgentTokenMap();
    for (const [agentId, expected] of Object.entries(tokenMap)) {
      if (safeEqual(token, expected)) {
        return {
          agentId: agentId as IaHubAgentId,
          authMode: 'bearer_agent',
        };
      }
    }

    const bridgeSecret = (process.env.IAHUB_BRIDGE_SECRET || '').trim();
    if (bridgeSecret && safeEqual(token, bridgeSecret)) {
      return {
        agentId: 'orchestrator',
        authMode: 'bridge_secret',
      };
    }

    return null;
  }

  if (options.allowSameOriginUi && isTrustedSameOriginUiRequest(req)) {
    return {
      agentId: 'guardian',
      authMode: 'same_origin_ui',
    };
  }

  return null;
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
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  const dbSecret = (process.env.IAHUB_MCP_DB_SECRET || '').trim();

  if (!supabaseUrl || !anonKey || !dbSecret) {
    return {
      ok: false,
      error: 'Configuração do IA-Hub 2.0 incompleta no servidor (Supabase/DB secret).',
    };
  }

  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/ia_hub_exec`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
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
        const parsed = JSON.parse(text) as { message?: string; hint?: string };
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

export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-iahub-token, Mcp-Session-Id, MCP-Protocol-Version',
};
