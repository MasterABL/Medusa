import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';
import { getPluggyTransactionsCursor, isPluggyConfigured } from '@/lib/finance/pluggyClient';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import type { FinancePluggyTransaction } from '@/lib/finance/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' };

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'pluggy_transactions',
    windowSeconds: 60,
    maxHits: 20,
    failClosed: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: rl.error },
      { status: rl.status, headers: { ...NO_STORE, 'Retry-After': String(rl.retryAfter) } },
    );
  }

  const accountId = (req.nextUrl.searchParams.get('accountId') || '').trim();
  const cursor = (req.nextUrl.searchParams.get('cursor') || '').trim() || null;
  const live = req.nextUrl.searchParams.get('live') === '1';

  // Live cursor-paginated query directly against Pluggy API using server apiKey (verified account ownership)
  if (live && accountId) {
    if (!isPluggyConfigured()) {
      return NextResponse.json({ ok: false, error: 'Pluggy não configurada.' }, { status: 503, headers: NO_STORE });
    }
    const ownedAcc = await sbRest<Array<{ account_id: string }>>(
      `finance_pluggy_accounts?owner_key=eq.${FINANCE_OWNER_KEY}&account_id=eq.${encodeURIComponent(accountId)}&select=account_id&limit=1`,
    );
    if (ownedAcc.length === 0) {
      return NextResponse.json({ ok: false, error: 'Conta não pertence a este usuário.' }, { status: 403, headers: NO_STORE });
    }

    try {
      const page = await getPluggyTransactionsCursor(accountId, { cursor, pageSize: 20 });
      return NextResponse.json(
        {
          ok: true,
          live: true,
          nextCursor: page.nextCursor,
          transactions: page.results.map((tx) => ({
            transaction_id: tx.id,
            account_id: accountId,
            description: tx.description,
            amount: Number(tx.amount) || 0,
            tx_date: String(tx.date || '').slice(0, 10),
            category: tx.category || null,
            tx_type: tx.type || null,
            status: tx.status || null,
            currency_code: tx.currencyCode || 'BRL',
          })),
        },
        { status: 200, headers: NO_STORE },
      );
    } catch {
      return NextResponse.json(
        { ok: false, error: 'Falha ao paginar transações na Pluggy.' },
        { status: 502, headers: NO_STORE },
      );
    }
  }

  // Default: fast read from synced Supabase transactions table
  try {
    const filterAcc = accountId ? `&account_id=eq.${encodeURIComponent(accountId)}` : '';
    const rows = await sbRest<FinancePluggyTransaction[]>(
      `finance_pluggy_transactions?owner_key=eq.${FINANCE_OWNER_KEY}${filterAcc}&order=tx_date.desc&limit=50`,
    );
    return NextResponse.json(
      { ok: true, live: false, nextCursor: null, transactions: (rows || []).map((r) => ({ ...r, amount: Number(r.amount) || 0 })) },
      { status: 200, headers: NO_STORE },
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Erro ao listar lançamentos sincronizados.' },
      { status: 500, headers: NO_STORE },
    );
  }
}
