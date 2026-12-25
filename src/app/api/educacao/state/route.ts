import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_EDU_BODY_BYTES = 256 * 1024;

async function callEduStateRpc(action: 'load' | 'save', payload: Record<string, unknown> = {}) {
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
  const serverKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  const dbSecret = (process.env.MEDUSA_EDU_DB_SECRET || process.env.IAHUB_MCP_DB_SECRET || '').trim();

  if (!supabaseUrl || !serverKey || !dbSecret) {
    return { ok: false, error: 'Supabase não configurado no servidor.' };
  }

  // Strip any client-supplied owner_key — server & DB enforce owner_key='abimael'
  const safePayload = { ...payload };
  delete safePayload.owner_key;

  const res = await fetch(`${supabaseUrl}/rest/v1/rpc/medusa_education_state_exec`, {
    method: 'POST',
    headers: {
      apikey: serverKey,
      Authorization: `Bearer ${serverKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      p_db_secret: dbSecret,
      p_action: action,
      p_payload: safePayload,
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });

  const text = await res.text();
  if (!res.ok) {
    return { ok: false, error: `Supabase HTTP ${res.status}` };
  }
  return JSON.parse(text) as { ok: boolean; state?: Record<string, unknown> | null; error?: string; current_version?: number };
}

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status || 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'edu_state_get',
    windowSeconds: 60,
    maxHits: 60,
    failClosed: false,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: rl.error },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfter), 'Cache-Control': 'no-store' } },
    );
  }

  const result = await callEduStateRpc('load', {});
  return NextResponse.json(result, {
    status: result.ok ? 200 : 500,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status || 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'edu_state_post',
    windowSeconds: 60,
    maxHits: 45,
    failClosed: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: rl.error },
      { status: rl.status, headers: { 'Retry-After': String(rl.retryAfter), 'Cache-Control': 'no-store' } },
    );
  }

  const rawText = await req.text();
  if (rawText.length > MAX_EDU_BODY_BYTES) {
    return NextResponse.json(
      { ok: false, error: 'Payload excede o limite de 256 KB.' },
      { status: 413, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(rawText || '{}') as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'JSON inválido.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const result = await callEduStateRpc('save', body);
  const status = result.ok ? 200 : result.error === 'version_conflict' ? 409 : 500;
  return NextResponse.json(result, { status, headers: { 'Cache-Control': 'no-store' } });
}
