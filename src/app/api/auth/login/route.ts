import { NextRequest, NextResponse } from 'next/server';
import {
  callMedusaAuthRpc,
  getClientIpHash,
  verifyPasswordScrypt,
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

  // P0.6: Atomic per-IP + global rate-limit (fail-closed)
  const rl = await checkAtomicRateLimit(req, {
    scope: 'auth_login',
    windowSeconds: 900, // 15 min
    maxHits: 5,
    globalMaxHits: 25,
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

  let body: { password?: string; next?: string };
  try {
    body = (await req.json()) as { password?: string; next?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: 'JSON inválido.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const password = String(body.password || '');
  if (!password || password.length > 128) {
    return NextResponse.json(
      { ok: false, error: 'Informe sua senha.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const record = await callMedusaAuthRpc('get_auth_record');
  if (!record.ok) {
    return NextResponse.json(
      { ok: false, error: 'Serviço de autenticação indisponível.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  if (!record.configured || !record.password_hash) {
    return NextResponse.json(
      { ok: false, error: 'Senha mestra ainda não configurada. Complete a ativação inicial.' },
      { status: 409, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  // Progressive lockout check (temporary, never locks out permanently)
  if (record.locked_until) {
    const lockedUntilMs = Date.parse(record.locked_until);
    if (Number.isFinite(lockedUntilMs) && lockedUntilMs > Date.now()) {
      const retrySec = Math.max(1, Math.ceil((lockedUntilMs - Date.now()) / 1000));
      const retryMin = Math.max(1, Math.ceil(retrySec / 60));
      return NextResponse.json(
        {
          ok: false,
          error: `Acesso temporariamente bloqueado após tentativas inválidas. Tente novamente em ${retryMin} min.`,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(retrySec), 'Cache-Control': 'no-store' },
        },
      );
    }
  }

  const ipHash = getClientIpHash(req);
  const valid = verifyPasswordScrypt(password, record.password_hash);
  if (!valid) {
    const failRes = await callMedusaAuthRpc('record_login_failure', { ip_hash: ipHash });
    const lockedMin = failRes.locked_minutes || 0;
    return NextResponse.json(
      {
        ok: false,
        error:
          lockedMin > 0
            ? `Senha incorreta. Acesso pausado por ${lockedMin} minutos para proteção contra força bruta.`
            : 'Senha incorreta.',
      },
      { status: lockedMin > 0 ? 429 : 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const okRes = await callMedusaAuthRpc('record_login_success', { ip_hash: ipHash });
  const version = typeof okRes.session_version === 'number' ? okRes.session_version : (record.session_version || 1);
  const { token } = await signOwnerSessionToken(version);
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
