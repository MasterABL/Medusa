import { NextRequest, NextResponse } from 'next/server';
import {
  DEV_COOKIE_NAME,
  isHttpsRequest,
  isValidCsrfOrigin,
  PROD_COOKIE_NAME,
} from '@/lib/security/ownerSession';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  if (!isValidCsrfOrigin(req)) {
    return NextResponse.json(
      { ok: false, error: 'Origem inválida (proteção CSRF).' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const res = NextResponse.json({ ok: true }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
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
