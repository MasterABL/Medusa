import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';
import { isPluggyConfigured } from '@/lib/finance/pluggyClient';
import { syncPluggyItemToSupabase } from '@/lib/finance/pluggySync';
import { FINANCE_OWNER_KEY, loadFinanceBundle, sbRest } from '@/lib/finance/supabaseRest';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 30;

const NO_STORE = { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' };

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'pluggy_sync',
    windowSeconds: 60,
    maxHits: 12,
    globalMaxHits: 40,
    failClosed: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: rl.error },
      { status: rl.status, headers: { ...NO_STORE, 'Retry-After': String(rl.retryAfter) } },
    );
  }

  if (!isPluggyConfigured()) {
    return NextResponse.json({ ok: false, error: 'Pluggy não configurada no servidor.' }, { status: 503, headers: NO_STORE });
  }

  let body: { itemId?: string; triggerRefresh?: boolean; registerNew?: boolean } = {};
  try {
    body = await req.json();
  } catch {
    // Empty body means sync all owned connections
  }

  try {
    if (body.itemId) {
      const cleanId = String(body.itemId).trim();
      if (!/^[a-zA-Z0-9_-]{8,80}$/.test(cleanId)) {
        return NextResponse.json({ ok: false, error: 'Formato de itemId inválido.' }, { status: 400, headers: NO_STORE });
      }
      const res = await syncPluggyItemToSupabase(cleanId, {
        triggerRefresh: Boolean(body.triggerRefresh),
        registerIfClientUserMatches: Boolean(body.registerNew),
      });
      if (!res.ok) {
        return NextResponse.json({ ok: false, error: res.error }, { status: res.failedAccounts ? 502 : 403, headers: NO_STORE });
      }
      const bundle = await loadFinanceBundle();
      return NextResponse.json(
        {
          ok: true,
          syncedAt: new Date().toISOString(),
          accountsSynced: res.accountsSynced,
          transactionsSynced: res.transactionsSynced,
          connection: res.connection,
          bundle,
        },
        { status: 200, headers: NO_STORE },
      );
    }

    // Sync all owned connections in Supabase
    const owned = await sbRest<Array<{ item_id: string }>>(
      `finance_pluggy_connections?owner_key=eq.${FINANCE_OWNER_KEY}&select=item_id`,
    );
    let totalAccounts = 0;
    let totalTxs = 0;
    let failedConnections = 0;
    for (const row of owned || []) {
      try {
        const res = await syncPluggyItemToSupabase(row.item_id, {
          triggerRefresh: Boolean(body.triggerRefresh),
        });
        if (res.ok) {
          totalAccounts += res.accountsSynced;
          totalTxs += res.transactionsSynced;
        } else failedConnections++;
      } catch {
        failedConnections++;
      }
    }

    const bundle = await loadFinanceBundle();
    return NextResponse.json(
      {
        ok: failedConnections === 0,
        failedConnections,
        ...(failedConnections ? { error: 'Sincronização incompleta. Tente novamente.' } : {}),
        syncedAt: new Date().toISOString(),
        connectionsCount: (owned || []).length,
        accountsSynced: totalAccounts,
        transactionsSynced: totalTxs,
        bundle,
      },
      { status: failedConnections ? 502 : 200, headers: NO_STORE },
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Falha ao sincronizar contas na Pluggy.' },
      { status: 502, headers: NO_STORE },
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  let body: { itemId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'JSON inválido.' }, { status: 400, headers: NO_STORE });
  }

  const cleanId = String(body.itemId || '').trim();
  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(cleanId)) {
    return NextResponse.json({ ok: false, error: 'itemId inválido.' }, { status: 400, headers: NO_STORE });
  }

  await sbRest(
    `finance_pluggy_connections?owner_key=eq.${FINANCE_OWNER_KEY}&item_id=eq.${encodeURIComponent(cleanId)}`,
    { method: 'DELETE', prefer: 'return=minimal' },
  );

  const bundle = await loadFinanceBundle();
  return NextResponse.json({ ok: true, bundle }, { status: 200, headers: NO_STORE });
}
