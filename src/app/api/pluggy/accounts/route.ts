import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';
import { isPluggyConfigured } from '@/lib/finance/pluggyClient';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import type { FinancePluggyAccount, FinancePluggyConnection } from '@/lib/finance/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' };

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'pluggy_accounts',
    windowSeconds: 60,
    maxHits: 30,
    failClosed: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: rl.error },
      { status: rl.status, headers: { ...NO_STORE, 'Retry-After': String(rl.retryAfter) } },
    );
  }

  try {
    const qOwner = `owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}`;
    const [connections, accounts] = await Promise.all([
      sbRest<FinancePluggyConnection[]>(`finance_pluggy_connections?${qOwner}&order=created_at.desc`),
      sbRest<FinancePluggyAccount[]>(`finance_pluggy_accounts?${qOwner}&order=name.asc`),
    ]);

    return NextResponse.json(
      {
        ok: true,
        configured: isPluggyConfigured(),
        connections: connections || [],
        accounts: (accounts || []).map((a) => ({ ...a, balance: Number(a.balance) || 0 })),
      },
      { status: 200, headers: NO_STORE },
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Erro ao carregar contas Open Finance.' },
      { status: 500, headers: NO_STORE },
    );
  }
}
