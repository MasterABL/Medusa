import crypto from 'crypto';
import type { NextRequest } from 'next/server';
import {
  extractSessionTokenFromCookieHeader,
  isValidCsrfOrigin,
  verifyOwnerSessionToken,
  type OwnerSessionPayload,
} from './ownerSession';

// Node-only owner authentication, scrypt password hashing, DB session_version validation & Guardian RPC.

const SCRYPT_KEYLEN = 64;
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 };

function getSupabaseServerConfig(): { url: string; key: string } | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  if (!url || !key) return null;
  return { url, key };
}

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, SCRYPT_PARAMS).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.startsWith('scrypt$')) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  try {
    const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, SCRYPT_PARAMS);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function safeEqualString(a: string, b: string): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getClientIpHash(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';
  const ip = forwarded.split(',')[0].trim() || 'unknown';
  const salt = (process.env.MEDUSA_SESSION_SECRET || 'medusa').slice(0, 16);
  return crypto.createHash('sha256').update(`${salt}:${ip}`, 'utf8').digest('hex').slice(0, 24);
}

export interface AuthDbResult {
  ok: boolean;
  error?: string;
  configured?: boolean;
  password_hash?: string | null;
  session_version?: number;
  failed_attempts?: number;
  locked_until?: string | null;
  locked_minutes?: number;
}

export async function callMedusaAuthRpc(
  action:
    | 'get_status'
    | 'get_session_version'
    | 'get_auth_record'
    | 'setup_password'
    | 'record_login_failure'
    | 'record_login_success'
    | 'revoke_all_sessions'
    | 'change_password',
  payload: Record<string, unknown> = {},
): Promise<AuthDbResult> {
  const cfg = getSupabaseServerConfig();
  const authSecret = (process.env.MEDUSA_AUTH_DB_SECRET || '').trim();
  if (!cfg || !authSecret) {
    return { ok: false, error: 'Autenticação não configurada no servidor.' };
  }

  try {
    const res = await fetch(`${cfg.url}/rest/v1/rpc/medusa_auth_exec`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        p_auth_secret: authSecret,
        p_action: action,
        p_payload: payload,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });

    const text = await res.text();
    if (!res.ok) {
      return { ok: false, error: `Auth DB HTTP ${res.status}` };
    }
    return JSON.parse(text) as AuthDbResult;
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Falha ao consultar auth DB.' };
  }
}

export async function callGuardianRpc(
  action: 'resolve_approval' | 'revoke_token' | 'approve_decision' | 'supersede_decision',
  payload: Record<string, unknown> = {},
): Promise<{ ok: boolean; error?: string; [key: string]: unknown }> {
  const cfg = getSupabaseServerConfig();
  const guardianSecret = (process.env.MEDUSA_GUARDIAN_DB_SECRET || '').trim();
  if (!cfg || !guardianSecret) {
    return { ok: false, error: 'Portão Guardian não configurado no servidor.' };
  }

  try {
    const res = await fetch(`${cfg.url}/rest/v1/rpc/ia_hub_guardian_exec`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        p_guardian_secret: guardianSecret,
        p_action: action,
        p_payload: payload,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });

    const text = await res.text();
    if (!res.ok) {
      return { ok: false, error: `Guardian DB HTTP ${res.status}` };
    }
    return JSON.parse(text) as { ok: boolean; error?: string; [key: string]: unknown };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Falha no portão Guardian.' };
  }
}

export async function callPluggyOwnershipRpc(
  action: 'register' | 'verify_owner' | 'list',
  payload: Record<string, unknown> = {},
): Promise<{ ok: boolean; owned?: boolean; items?: Array<{ item_id: string; connector_name?: string }>; error?: string }> {
  const cfg = getSupabaseServerConfig();
  const authSecret = (process.env.MEDUSA_AUTH_DB_SECRET || '').trim();
  if (!cfg || !authSecret) {
    return { ok: false, error: 'Banco de segurança indisponível.' };
  }

  try {
    const res = await fetch(`${cfg.url}/rest/v1/rpc/medusa_pluggy_items_exec`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        p_auth_secret: authSecret,
        p_action: action,
        p_payload: payload,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    const text = await res.text();
    if (!res.ok) return { ok: false, error: `Pluggy DB HTTP ${res.status}` };
    return JSON.parse(text) as { ok: boolean; owned?: boolean; items?: Array<{ item_id: string; connector_name?: string }>; error?: string };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Erro ao verificar posse Pluggy.' };
  }
}

export interface OwnerSessionCheck {
  ok: boolean;
  session?: OwnerSessionPayload;
  status?: number;
  error?: string;
}

/**
 * Defense-in-depth owner session verification for every sensitive API route (P0.4 + P0.5).
 * 1. Verifies HMAC-SHA256 signature & expiration of __Host-medusa_session cookie.
 * 2. Verifies CSRF Origin on mutating HTTP methods (POST/PUT/PATCH/DELETE).
 * 3. Verifies live session_version in Supabase so "Encerrar todas as sessões" takes effect immediately.
 */
export async function requireOwnerSession(
  req: NextRequest,
  options: { checkCsrf?: boolean; checkDbVersion?: boolean } = {},
): Promise<OwnerSessionCheck> {
  const method = req.method.toUpperCase();
  const isMutation = method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS';
  const checkCsrf = options.checkCsrf ?? isMutation;
  const checkDbVersion = options.checkDbVersion ?? true;

  if (checkCsrf && !isValidCsrfOrigin(req)) {
    return { ok: false, status: 403, error: 'Origem da requisição não permitida (proteção CSRF).' };
  }

  const token = extractSessionTokenFromCookieHeader(req.headers.get('cookie'));
  const payload = await verifyOwnerSessionToken(token);
  if (!payload) {
    return { ok: false, status: 401, error: 'Sessão ausente, expirada ou inválida. Faça login no Medusa.' };
  }

  if (checkDbVersion) {
    const dbRes = await callMedusaAuthRpc('get_session_version');
    if (!dbRes.ok || typeof dbRes.session_version !== 'number') {
      // Fail-closed: if we cannot verify session_version, deny access to sensitive handlers
      return { ok: false, status: 503, error: 'Não foi possível validar a versão da sessão.' };
    }
    if (!dbRes.configured || dbRes.session_version !== payload.ver) {
      return { ok: false, status: 401, error: 'Sessão revogada. Faça login novamente.' };
    }
  }

  return { ok: true, session: payload };
}
