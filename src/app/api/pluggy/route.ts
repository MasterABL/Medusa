import { NextRequest, NextResponse } from 'next/server';
import { callPluggyOwnershipRpc, requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const PLUGGY_BASE = 'https://api.pluggy.ai';
const PLUGGY_CLIENT_USER_ID = 'abimael-medusa';
const NO_STORE = { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' };

async function getPluggyApiKey(): Promise<string> {
  const clientId = (process.env.PLUGGY_CLIENT_ID || '').trim();
  const clientSecret = (process.env.PLUGGY_CLIENT_SECRET || '').trim();
  if (!clientId || !clientSecret) {
    throw new Error('PLUGGY_CLIENT_ID ou PLUGGY_CLIENT_SECRET não configurados.');
  }

  const res = await fetch(`${PLUGGY_BASE}/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clientId, clientSecret }),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) {
    throw new Error(`Pluggy auth HTTP ${res.status}`);
  }
  const data = (await res.json()) as { apiKey?: string };
  if (!data?.apiKey) throw new Error('Pluggy não retornou apiKey.');
  return String(data.apiKey);
}

export async function GET(req: NextRequest) {
  // P0.5 + P1: Strict owner session & live session_version validation
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error, accounts: [], transactions: [] },
      { status: auth.status || 401, headers: NO_STORE },
    );
  }

  // P0.6: Fail-closed atomic rate limit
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

  const hasCreds = Boolean(process.env.PLUGGY_CLIENT_ID && process.env.PLUGGY_CLIENT_SECRET);
  if (!hasCreds) {
    return NextResponse.json(
      { ok: false, configured: false, accounts: [], transactions: [] },
      { status: 200, headers: NO_STORE },
    );
  }

  const itemId = (req.nextUrl.searchParams.get('itemId') || '').trim();
  if (!itemId) {
    const ownedList = await callPluggyOwnershipRpc('list');
    return NextResponse.json(
      { ok: true, configured: true, ownedItems: ownedList.items || [], accounts: [], transactions: [] },
      { status: 200, headers: NO_STORE },
    );
  }

  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(itemId)) {
    return NextResponse.json(
      { ok: false, configured: true, error: 'Formato de itemId inválido.', accounts: [], transactions: [] },
      { status: 400, headers: NO_STORE },
    );
  }

  // P1: Verify item ownership before querying Pluggy (prevents arbitrary itemId probing / IDOR)
  const ownership = await callPluggyOwnershipRpc('verify_owner', { item_id: itemId });
  if (!ownership.ok) {
    return NextResponse.json(
      { ok: false, configured: true, error: 'Não foi possível validar posse do item.', accounts: [], transactions: [] },
      { status: 503, headers: NO_STORE },
    );
  }

  try {
    const apiKey = await getPluggyApiKey();
    const itemRes = await fetch(`${PLUGGY_BASE}/items/${encodeURIComponent(itemId)}`, {
      headers: { 'X-API-KEY': apiKey },
      signal: AbortSignal.timeout(12000),
    });

    if (!itemRes.ok) {
      return NextResponse.json(
        { ok: false, configured: true, error: `Pluggy item HTTP ${itemRes.status}`, accounts: [], transactions: [] },
        { status: 502, headers: NO_STORE },
      );
    }

    const itemData = (await itemRes.json()) as {
      clientUserId?: string;
      connector?: { name?: string };
      status?: string;
    };

    // Enforce ownership: either already registered in private.medusa_pluggy_items OR explicitly bound to PLUGGY_CLIENT_USER_ID
    if (!ownership.owned) {
      if (itemData?.clientUserId !== PLUGGY_CLIENT_USER_ID) {
        return NextResponse.json(
          { ok: false, configured: true, error: 'Acesso negado: item Pluggy não pertence a esta conta.', accounts: [], transactions: [] },
          { status: 403, headers: NO_STORE },
        );
      }
      await callPluggyOwnershipRpc('register', {
        item_id: itemId,
        connector_name: itemData?.connector?.name || '',
      });
    }

    const accRes = await fetch(`${PLUGGY_BASE}/accounts?itemId=${encodeURIComponent(itemId)}`, {
      headers: { 'X-API-KEY': apiKey },
      signal: AbortSignal.timeout(12000),
    });

    if (!accRes.ok) {
      return NextResponse.json(
        { ok: false, configured: true, error: `Pluggy accounts HTTP ${accRes.status}`, accounts: [], transactions: [] },
        { status: 502, headers: NO_STORE },
      );
    }

    const accData = (await accRes.json()) as { results?: Array<{ id?: string; itemId?: string }> };
    const accounts = Array.isArray(accData?.results) ? accData.results : [];

    let transactions: unknown[] = [];
    if (accounts[0]?.id) {
      try {
        const txRes = await fetch(
          `${PLUGGY_BASE}/transactions?accountId=${encodeURIComponent(String(accounts[0].id))}&pageSize=8`,
          {
            headers: { 'X-API-KEY': apiKey },
            signal: AbortSignal.timeout(10000),
          },
        );
        if (txRes.ok) {
          const txData = (await txRes.json()) as { results?: unknown[] };
          transactions = Array.isArray(txData?.results) ? txData.results : [];
        }
      } catch {
        // transações opcionais
      }
    }

    return NextResponse.json(
      {
        ok: true,
        configured: true,
        connectorName: itemData?.connector?.name || null,
        itemStatus: itemData?.status || null,
        accounts,
        transactions,
      },
      { status: 200, headers: NO_STORE },
    );
  } catch {
    // Never log or leak raw Pluggy responses, tokens, or personal data
    return NextResponse.json(
      { ok: false, configured: true, error: 'Falha ao consultar dados bancários no servidor.', accounts: [], transactions: [] },
      { status: 500, headers: NO_STORE },
    );
  }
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
    const apiKey = await getPluggyApiKey();
    let itemId: string | undefined;
    try {
      const body = (await req.json()) as { itemId?: string };
      if (body?.itemId) {
        const cleanId = String(body.itemId).trim();
        if (!/^[a-zA-Z0-9_-]{8,80}$/.test(cleanId)) {
          return NextResponse.json({ ok: false, error: 'itemId inválido.' }, { status: 400, headers: NO_STORE });
        }
        const ownership = await callPluggyOwnershipRpc('verify_owner', { item_id: cleanId });
        if (!ownership.ok || !ownership.owned) {
          return NextResponse.json(
            { ok: false, error: 'Item não pertence a esta conta.' },
            { status: 403, headers: NO_STORE },
          );
        }
        itemId = cleanId;
      }
    } catch {
      // body optional
    }

    const res = await fetch(`${PLUGGY_BASE}/connect_token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-KEY': apiKey,
      },
      body: JSON.stringify({
        ...(itemId ? { itemId } : {}),
        options: { clientUserId: PLUGGY_CLIENT_USER_ID },
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: `Pluggy connect_token HTTP ${res.status}` },
        { status: 502, headers: NO_STORE },
      );
    }

    const data = (await res.json()) as { accessToken?: string };
    const accessToken = String(data?.accessToken || '');
    return NextResponse.json(
      {
        ok: Boolean(accessToken),
        accessToken,
        connectUrl: accessToken ? `https://connect.pluggy.ai/?connect_token=${encodeURIComponent(accessToken)}` : null,
      },
      { status: 200, headers: NO_STORE },
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Falha ao iniciar conexão Pluggy.' },
      { status: 500, headers: NO_STORE },
    );
  }
}
