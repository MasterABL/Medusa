import { timingSafeEqual } from 'node:crypto';
import type { NextRequest } from 'next/server';

const CALLBACK_PATH = '/api/spotify/oauth/callback';
const PKCE_VALUE = /^[A-Za-z0-9_-]{43}$/;
const COOKIE_TTL_SECONDS = 600;

export const spotifyPrivateHeaders = {
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
};

export function spotifyRedirectUri(req: NextRequest) {
  return new URL(CALLBACK_PATH, req.nextUrl.origin).toString();
}

export function spotifyOAuthCookie(req: NextRequest, maxAge = COOKIE_TTL_SECONDS) {
  const secure = req.nextUrl.protocol === 'https:';
  return {
    name: secure ? '__Host-medusa_spotify_pkce' : 'medusa_spotify_pkce_dev',
    path: '/',
    secure,
    httpOnly: true,
    sameSite: 'lax' as const,
    maxAge,
  };
}

export function readSpotifyCodeVerifier(req: NextRequest): string | null {
  const state = req.nextUrl.searchParams.get('state') ?? '';
  const cookie = req.cookies.get(spotifyOAuthCookie(req).name)?.value ?? '';
  const [expectedState, codeVerifier, expires, extra] = cookie.split('.');
  const expiresAt = Number(expires);

  if (
    extra !== undefined ||
    !PKCE_VALUE.test(state) ||
    !PKCE_VALUE.test(expectedState) ||
    !codeVerifier || !PKCE_VALUE.test(codeVerifier) ||
    !Number.isSafeInteger(expiresAt) || expiresAt <= Date.now() ||
    !timingSafeEqual(Buffer.from(state), Buffer.from(expectedState))
  ) {
    return null;
  }

  return codeVerifier;
}
