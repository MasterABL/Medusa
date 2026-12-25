import { NextRequest, NextResponse } from 'next/server';
import {
  callMedusaAuthRpc,
  hashPasswordScrypt,
  safeEqualString,
} from '@/lib/security/ownerAuthDb';
import {
  getSessionCookieName,
  isHttpsRequest,
  isValidCsrfOrigin,
  sanitizeInternalNextPath,
  SESSION_TTL_SECONDS,
  signOwnerSessionToken,
} from '@/lib/security/ownerSession';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  if (!isValidCsrfOrigin(req)) {
    return NextResponse.json(
      { ok: false, error: 'Origem inválida (proteção CSRF).' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'auth_setup',
    windowSeconds: 900,
    maxHits: 8,
    globalMaxHits: 20,
    failClosed: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: rl.error },
      {
        status: rl.status,
        headers: { 'Retry-After': String(rl.retryAfter), 'Cache-Control': 'no-store' },
      },
    );
  }

  const expectedToken = (process.env.MEDUSA_SETUP_TOKEN || '').trim();
  if (!expectedToken) {
    return NextResponse.json(
      { ok: false, error: 'Ativação inicial indisponível no servidor.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  let body: { setupToken?: string; password?: string; next?: string };
  try {
    body = (await req.json()) as { setupToken?: string; password?: string; next?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Payload inválido.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const givenToken = String(body.setupToken || '').trim();
  const password = String(body.password || '');

  if (!safeEqualString(givenToken, expectedToken)) {
    return NextResponse.json(
      { ok: false, error: 'Código de ativação inválido.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  if (password.length < 10 || password.length > 128) {
    return NextResponse.json(
      { ok: false, error: 'Escolha uma senha pessoal forte com pelo menos 10 caracteres.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const passwordHash = hashPasswordScrypt(password);
  const setupRes = await callMedusaAuthRpc('setup_password', { password_hash: passwordHash });
  if (!setupRes.ok || typeof setupRes.session_version !== 'number') {
    return NextResponse.json(
      { ok: false, error: setupRes.error || 'A senha mestra já foi configurada.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const { token } = await signOwnerSessionToken(setupRes.session_version);
  const nextPath = sanitizeInternalNextPath(body.next, req.nextUrl.origin);
  const res = NextResponse.json(
    { ok: true, redirectTo: nextPath },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );

  res.cookies.set({
    name: getSessionCookieName(req),
    value: token,
    httpOnly: true,
    secure: isHttpsRequest(req),
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });

  return res;
}
