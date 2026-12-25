import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';
import { createPluggyConnectToken, isPluggyConfigured } from '@/lib/finance/pluggyClient';
import { verifyOwnedPluggyItem } from '@/lib/finance/pluggySync';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' };

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'pluggy_connect_token',
    windowSeconds: 60,
    maxHits: 10,
    globalMaxHits: 30,
    failClosed: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: rl.error },
      { status: rl.status, headers: { ...NO_STORE, 'Retry-After': String(rl.retryAfter) } },
    );
  }

  if (!isPluggyConfigured()) {
    return NextResponse.json(
      { ok: false, configured: false, error: 'Credenciais Pluggy não configuradas no servidor.' },
      { status: 503, headers: NO_STORE },
    );
  }

  let itemId: string | undefined;
  let includeSandbox = false;
  try {
    const body = (await req.json()) as { itemId?: string; includeSandbox?: boolean };
    includeSandbox = Boolean(body?.includeSandbox);
    if (body?.itemId) {
      const cleanId = String(body.itemId).trim();
      if (!/^[a-zA-Z0-9_-]{8,80}$/.test(cleanId)) {
        return NextResponse.json({ ok: false, error: 'Formato de itemId inválido.' }, { status: 400, headers: NO_STORE });
      }
      const owned = await verifyOwnedPluggyItem(cleanId);
      if (!owned) {
        return NextResponse.json({ ok: false, error: 'Item não pertence a esta conta.' }, { status: 403, headers: NO_STORE });
      }
      itemId = cleanId;
    }
  } catch {
    // Optional body
  }

  try {
    const result = await createPluggyConnectToken({ itemId, includeSandbox });
    return NextResponse.json(
      {
        ok: true,
        configured: true,
        accessToken: result.accessToken,
        connectUrl: result.connectUrl,
        expiresInSeconds: 1800,
      },
      { status: 200, headers: NO_STORE },
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Falha ao gerar connect_token na Pluggy.' },
      { status: 502, headers: NO_STORE },
    );
  }
}
