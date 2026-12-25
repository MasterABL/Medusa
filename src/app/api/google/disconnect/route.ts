import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY } from '@/lib/finance/supabaseRest';
import { disconnectGoogleAccount } from '@/lib/google/googleClient';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401 });
  }

  try {
    await disconnectGoogleAccount(FINANCE_OWNER_KEY);
    return NextResponse.json(
      { ok: true, status: 'disconnected' },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao desconectar Google' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
