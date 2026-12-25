import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { getBrasilMacroSnapshot } from '@/lib/finance/macroBrasilApi';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: false });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401 });
  }

  const snap = await getBrasilMacroSnapshot();
  return NextResponse.json(
    { ok: true, holidays: snap.nextHolidays, source: snap.source },
    { headers: { 'Cache-Control': 'private, max-age=43200' } },
  );
}
