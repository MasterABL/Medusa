import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const PLUGGY_BASE = 'https://api.pluggy.ai';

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
  const data = await res.json();
  if (!data?.apiKey) throw new Error('Pluggy não retornou apiKey.');
  return String(data.apiKey);
}

export async function GET(req: NextRequest) {
  const hasCreds = Boolean(process.env.PLUGGY_CLIENT_ID && process.env.PLUGGY_CLIENT_SECRET);
  if (!hasCreds) {
    return NextResponse.json({ ok: false, configured: false, accounts: [] });
  }

  const itemId = (req.nextUrl.searchParams.get('itemId') || '').trim();
  if (!itemId) {
    return NextResponse.json({ ok: true, configured: true, accounts: [] });
  }

  try {
    const apiKey = await getPluggyApiKey();
    const accRes = await fetch(`${PLUGGY_BASE}/accounts?itemId=${encodeURIComponent(itemId)}`, {
      headers: { 'X-API-KEY': apiKey },
      signal: AbortSignal.timeout(12000),
    });
    if (!accRes.ok) {
      return NextResponse.json({ ok: false, configured: true, error: `Pluggy accounts HTTP ${accRes.status}`, accounts: [] }, { status: 502 });
    }
    const accData = await accRes.json();
    return NextResponse.json({
      ok: true,
      configured: true,
      accounts: Array.isArray(accData?.results) ? accData.results : [],
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, configured: true, error: err instanceof Error ? err.message : 'Erro Pluggy', accounts: [] },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = await getPluggyApiKey();
    let itemId: string | undefined;
    try {
      const body = await req.json();
      if (body?.itemId) itemId = String(body.itemId);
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
        options: { clientUserId: 'abimael-medusa' },
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      return NextResponse.json({ ok: false, error: `Pluggy connect_token HTTP ${res.status}` }, { status: 502 });
    }

    const data = await res.json();
    const accessToken = String(data?.accessToken || '');
    return NextResponse.json({
      ok: Boolean(accessToken),
      accessToken,
      connectUrl: accessToken ? `https://connect.pluggy.ai/?connect_token=${encodeURIComponent(accessToken)}` : null,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao iniciar Pluggy' },
      { status: 500 },
    );
  }
}
