import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

function sanitizeErrorText(raw: unknown, maxLen = 400): string {
  return String(raw || '')
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '[cpf]')
    .replace(/\b(?:\d[ -]*?){13,19}\b/g, '[card]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [redacted]')
    .replace(/key=[A-Za-z0-9._-]+/gi, 'key=[redacted]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  const limit = Math.min(50, Math.max(1, Number(req.nextUrl.searchParams.get('limit') || '25')));
  const rows = await sbRest<Array<Record<string, unknown>>>(
    `medusa_client_errors?owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}&order=created_at.desc&limit=${limit}`,
  ).catch(() => []);

  return NextResponse.json({ ok: true, count: rows.length, errors: rows }, { headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: false });
  if (!auth.ok) {
    return NextResponse.json({ ok: false }, { status: 401, headers: NO_STORE });
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'client_error_telemetry',
    windowSeconds: 60,
    maxHits: 20,
    failClosed: false,
  });
  if (!rl.allowed) {
    return NextResponse.json({ ok: false }, { status: 429, headers: NO_STORE });
  }

  try {
    const body = (await req.json()) as {
      route?: string;
      source?: string;
      endpoint?: string;
      httpStatus?: number;
      message?: string;
      details?: string;
    };

    const message = sanitizeErrorText(body.message, 320);
    if (!message) {
      return NextResponse.json({ ok: false }, { status: 400, headers: NO_STORE });
    }

    await sbRest('medusa_client_errors', {
      method: 'POST',
      prefer: 'return=minimal',
      body: {
        owner_key: FINANCE_OWNER_KEY,
        route: sanitizeErrorText(body.route || '/', 120),
        source: sanitizeErrorText(body.source || 'client', 40),
        endpoint: body.endpoint ? sanitizeErrorText(body.endpoint, 160) : null,
        http_status: typeof body.httpStatus === 'number' ? body.httpStatus : null,
        message,
        details: body.details ? sanitizeErrorText(body.details, 600) : null,
        user_agent: sanitizeErrorText(req.headers.get('user-agent') || '', 160),
      },
    });

    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500, headers: NO_STORE });
  }
}
