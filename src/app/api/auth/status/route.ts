import { NextRequest, NextResponse } from 'next/server';
import { callMedusaAuthRpc } from '@/lib/security/ownerAuthDb';
import { extractSessionTokenFromCookieHeader, verifyOwnerSessionToken } from '@/lib/security/ownerSession';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const dbStatus = await callMedusaAuthRpc('get_status');
  if (!dbStatus.ok) {
    return NextResponse.json(
      { ok: false, configured: false, authenticated: false, error: 'Serviço de autenticação indisponível.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  let authenticated = false;
  const token = extractSessionTokenFromCookieHeader(req.headers.get('cookie'));
  const session = await verifyOwnerSessionToken(token);
  if (session && dbStatus.configured && session.ver === dbStatus.session_version) {
    authenticated = true;
  }

  return NextResponse.json(
    {
      ok: true,
      configured: Boolean(dbStatus.configured),
      authenticated,
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}
