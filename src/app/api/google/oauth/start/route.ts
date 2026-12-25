import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import {
  buildGoogleAuthUrl,
  getGoogleRedirectUri,
  isGoogleOAuthConfigured,
} from '@/lib/google/googleClient';
import { generateOAuthState, generatePkcePair } from '@/lib/google/tokenCrypto';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.redirect(new URL('/login', req.nextUrl.origin));
  }

  if (!isGoogleOAuthConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error: 'GOOGLE_OAUTH_CLIENT_ID e GOOGLE_OAUTH_CLIENT_SECRET ainda não configurados na Vercel.',
        redirectUri: getGoogleRedirectUri(req.nextUrl.origin),
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const state = generateOAuthState();
  const { codeVerifier, codeChallenge } = generatePkcePair();
  const rawReturnTo = req.nextUrl.searchParams.get('returnTo') || '/';
  const safeReturnTo = rawReturnTo.startsWith('/') && !rawReturnTo.startsWith('//') ? rawReturnTo : '/';
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  await sbRest('google_oauth_states', {
    method: 'POST',
    prefer: 'return=minimal',
    body: {
      state,
      owner_key: FINANCE_OWNER_KEY,
      code_verifier: codeVerifier,
      return_to: safeReturnTo,
      expires_at: expiresAt,
    },
  });

  const redirectUri = getGoogleRedirectUri(req.nextUrl.origin);
  const authUrl = buildGoogleAuthUrl({ state, codeChallenge, redirectUri });
  return NextResponse.redirect(authUrl);
}
