import { NextRequest, NextResponse } from 'next/server';
import { authenticateIaHubCaller, checkIaHubRateLimit } from '@/lib/iaHubV2';

export const dynamic = 'force-dynamic';

async function callEduStateRpc(action: 'load' | 'save', payload: Record<string, unknown> = {}) {
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
  const serverKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  const dbSecret = (process.env.IAHUB_MCP_DB_SECRET || '').trim();

  if (!supabaseUrl || !serverKey || !dbSecret) {
    return { ok: false, error: 'Supabase não configurado no servidor.' };
  }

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
      p_payload: payload,
    }),
    cache: 'no-store',
  });

  const text = await res.text();
  if (!res.ok) {
    return { ok: false, error: `Supabase HTTP ${res.status}: ${text.slice(0, 140)}` };
  }
  return JSON.parse(text) as { ok: boolean; state?: Record<string, unknown> | null; error?: string };
}

export async function GET(req: NextRequest) {
  const caller = await authenticateIaHubCaller(req, { allowSameOriginUi: true });
  if (!caller) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401 });
  }
  if (!checkIaHubRateLimit(`edu:${caller.agentId}`)) {
    return NextResponse.json({ ok: false, error: 'Rate limit atingido.' }, { status: 429 });
  }
  const result = await callEduStateRpc('load', {});
  return NextResponse.json(result, { status: result.ok ? 200 : 500 });
}

export async function POST(req: NextRequest) {
  const caller = await authenticateIaHubCaller(req, { allowSameOriginUi: true });
  if (!caller) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401 });
  }
  if (!checkIaHubRateLimit(`edu:${caller.agentId}`)) {
    return NextResponse.json({ ok: false, error: 'Rate limit atingido.' }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: 'JSON inválido.' }, { status: 400 });
  }

  const result = await callEduStateRpc('save', body);
  return NextResponse.json(result, { status: result.ok ? 200 : 500 });
}
