import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { getBrasilMacroSnapshot } from '@/lib/finance/macroBrasilApi';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status || 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const macro = await getBrasilMacroSnapshot();
  return NextResponse.json(
    { ok: true, macro },
    { headers: { 'Cache-Control': 'private, max-age=3600' } },
  );
}
