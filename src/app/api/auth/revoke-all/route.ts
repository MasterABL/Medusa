import { NextRequest, NextResponse } from 'next/server';
import { callMedusaAuthRpc, requireOwnerSession } from '@/lib/security/ownerAuthDb';
import {
  DEV_COOKIE_NAME,
  isHttpsRequest,
  PROD_COOKIE_NAME,
} from '@/lib/security/ownerSession';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status || 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const revoked = await callMedusaAuthRpc('revoke_all_sessions');
  if (!revoked.ok) {
    return NextResponse.json(
      { ok: false, error: revoked.error || 'Falha ao revogar sessões.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const res = NextResponse.json(
    { ok: true, sessionVersion: revoked.session_version },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );

  const secure = isHttpsRequest(req);
  for (const name of [PROD_COOKIE_NAME, DEV_COOKIE_NAME]) {
    res.cookies.set({
      name,
      value: '',
      httpOnly: true,
      secure: name === PROD_COOKIE_NAME ? true : secure,
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
  }

  return res;
}
