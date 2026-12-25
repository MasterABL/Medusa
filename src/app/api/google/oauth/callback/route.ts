import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import {
  exchangeGoogleCode,
  fetchGoogleUserEmail,
  getGoogleRedirectUri,
  saveGoogleConnectionTokens,
  syncAllGoogleSources,
} from '@/lib/google/googleClient';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface ConsumedStateRow {
  state: string;
  code_verifier: string;
  return_to: string;
}

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const owner = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.redirect(new URL('/login?google=unauthorized', origin));
  }

  const errorParam = req.nextUrl.searchParams.get('error');
  if (errorParam) {
    return NextResponse.redirect(
      new URL(`/?google=denied&reason=${encodeURIComponent(errorParam)}`, origin),
    );
  }

  const code = (req.nextUrl.searchParams.get('code') || '').trim();
  const state = (req.nextUrl.searchParams.get('state') || '').trim();
  if (!code || !state) {
    return NextResponse.redirect(new URL('/?google=error&reason=missing_params', origin));
  }

  try {
    const consumed = await sbRest<ConsumedStateRow[]>('rpc/consume_google_oauth_state', {
      method: 'POST',
      body: { p_state: state, p_owner_key: FINANCE_OWNER_KEY },
    });

    if (!Array.isArray(consumed) || consumed.length === 0) {
      return NextResponse.redirect(new URL('/?google=error&reason=invalid_or_expired_state', origin));
    }

    const { code_verifier: codeVerifier, return_to: returnTo } = consumed[0];
    const redirectUri = getGoogleRedirectUri(origin);

    const tokens = await exchangeGoogleCode({ code, codeVerifier, redirectUri });
    const googleEmail = await fetchGoogleUserEmail(tokens.access_token);
    const scopes = (tokens.scope || '').split(/\s+/).filter(Boolean);

    await saveGoogleConnectionTokens({
      ownerKey: FINANCE_OWNER_KEY,
      googleEmail,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token || null,
      expiresInSeconds: tokens.expires_in,
      scopes,
    });

    // Primeiro sync imediato (best-effort para não bloquear o redirect caso uma API demore)
    await syncAllGoogleSources(FINANCE_OWNER_KEY).catch(() => null);

    const dest = new URL(returnTo.startsWith('/') ? returnTo : '/', origin);
    dest.searchParams.set('google', 'connected');
    return NextResponse.redirect(dest);
  } catch (err) {
    const reason = err instanceof Error ? err.message.slice(0, 120) : 'oauth_exchange_failed';
    return NextResponse.redirect(
      new URL(`/?google=error&reason=${encodeURIComponent(reason)}`, origin),
    );
  }
}
