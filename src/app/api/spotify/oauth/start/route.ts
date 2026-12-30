import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { buildSpotifyAuthUrl, createSpotifyPkceSession } from '@/lib/spotify/spotifyClient';
import { spotifyOAuthCookie, spotifyPrivateHeaders, spotifyRedirectUri } from '@/lib/spotify/spotifyOAuth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req);
  const headers = spotifyPrivateHeaders;
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status ?? 401, headers });
  }

  const { codeVerifier, state } = createSpotifyPkceSession();
  let authorizationUrl: string | null;
  try {
    authorizationUrl = buildSpotifyAuthUrl({ redirectUri: spotifyRedirectUri(req), codeVerifier, state });
  } catch {
    return NextResponse.json({ ok: false, reason: 'invalid_redirect_uri' }, { status: 503, headers });
  }
  if (!authorizationUrl) {
    return NextResponse.json({ ok: false, reason: 'not_configured' }, { status: 503, headers });
  }

  const response = NextResponse.redirect(authorizationUrl, { headers });
  const cookie = spotifyOAuthCookie(req);
  const expiresAt = Date.now() + cookie.maxAge * 1000;
  response.cookies.set({ ...cookie, value: `${state}.${codeVerifier}.${expiresAt}` });
  return response;
}
