import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';
import { createPluggyConnectToken, isPluggyConfigured } from '@/lib/finance/pluggyClient';
import { syncPluggyItemToSupabase, verifyOwnedPluggyItem } from '@/lib/finance/pluggySync';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import type { FinancePluggyAccount, FinancePluggyConnection, FinancePluggyTransaction } from '@/lib/finance/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' };

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error, accounts: [], transactions: [] }, { status: auth.status || 401, headers: NO_STORE });
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'pluggy_get',
    windowSeconds: 60,
    maxHits: 15,
    globalMaxHits: 60,
    failClosed: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: rl.error, accounts: [], transactions: [] },
      { status: rl.status, headers: { ...NO_STORE, 'Retry-After': String(rl.retryAfter) } },
    );
  }

  if (!isPluggyConfigured()) {
    return NextResponse.json({ ok: false, configured: false, connections: [], accounts: [], transactions: [] }, { status: 200, headers: NO_STORE });
  }

  const itemId = (req.nextUrl.searchParams.get('itemId') || '').trim();
  if (itemId) {
    if (!/^[a-zA-Z0-9_-]{8,80}$/.test(itemId)) {
      return NextResponse.json({ ok: false, error: 'itemId inválido.' }, { status: 400, headers: NO_STORE });
    }
    try {
      const synced = await syncPluggyItemToSupabase(itemId, { registerIfClientUserMatches: true });
      if (!synced.ok) {
        return NextResponse.json({ ok: false, error: synced.error }, { status: 403, headers: NO_STORE });
      }
    } catch {
      return NextResponse.json({ ok: false, error: 'Falha ao consultar item na Pluggy.' }, { status: 502, headers: NO_STORE });
    }
  }

  const qOwner = `owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}`;
  const [connections, accounts, transactions] = await Promise.all([
    sbRest<FinancePluggyConnection[]>(`finance_pluggy_connections?${qOwner}&order=created_at.desc`),
    sbRest<FinancePluggyAccount[]>(`finance_pluggy_accounts?${qOwner}&order=name.asc`),
    sbRest<FinancePluggyTransaction[]>(`finance_pluggy_transactions?${qOwner}&order=tx_date.desc&limit=30`),
  ]);

  return NextResponse.json(
    {
      ok: true,
      configured: true,
      connections: connections || [],
      accounts: accounts || [],
      transactions: transactions || [],
    },
    { status: 200, headers: NO_STORE },
  );
}

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'pluggy_post',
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

  try {
    let itemId: string | undefined;
    let includeSandbox = false;
    try {
      const body = (await req.json()) as { itemId?: string; includeSandbox?: boolean };
      includeSandbox = Boolean(body?.includeSandbox);
      if (body?.itemId) {
        const cleanId = String(body.itemId).trim();
        if (!/^[a-zA-Z0-9_-]{8,80}$/.test(cleanId)) {
          return NextResponse.json({ ok: false, error: 'itemId inválido.' }, { status: 400, headers: NO_STORE });
        }
        if (!(await verifyOwnedPluggyItem(cleanId))) {
          return NextResponse.json({ ok: false, error: 'Item não pertence a esta conta.' }, { status: 403, headers: NO_STORE });
        }
        itemId = cleanId;
      }
    } catch {
      // Optional body
    }

    const res = await createPluggyConnectToken({ itemId, includeSandbox });
    return NextResponse.json(
      { ok: true, accessToken: res.accessToken, connectUrl: res.connectUrl },
      { status: 200, headers: NO_STORE },
    );
  } catch {
    return NextResponse.json({ ok: false, error: 'Falha ao iniciar conexão Pluggy.' }, { status: 502, headers: NO_STORE });
  }
}
