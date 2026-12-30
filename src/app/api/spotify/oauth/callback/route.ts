import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { connectSpotify } from '@/lib/spotify/spotifyConnection';
import {
  readSpotifyCodeVerifier,
  spotifyOAuthCookie,
  spotifyPrivateHeaders,
  spotifyRedirectUri,
} from '@/lib/spotify/spotifyOAuth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const headers = spotifyPrivateHeaders;

  function finish(response: NextResponse) {
    response.cookies.set({ ...spotifyOAuthCookie(req, 0), value: '' });
    return response;
  }

  const auth = await requireOwnerSession(req);
  if (!auth.ok) {
    return finish(NextResponse.json({ ok: false, error: auth.error }, { status: auth.status ?? 401, headers }));
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  if (!clientId) {
    return finish(NextResponse.json({ ok: false, reason: 'not_configured' }, { status: 503, headers }));
  }

  const codeVerifier = readSpotifyCodeVerifier(req);
  if (!codeVerifier) {
    return finish(NextResponse.json({ ok: false, reason: 'invalid_state' }, { status: 400, headers }));
  }

  const code = req.nextUrl.searchParams.get('code')?.trim();
  if (!code || req.nextUrl.searchParams.has('error')) {
    return finish(NextResponse.json({ ok: false, reason: 'authorization_incomplete' }, { status: 400, headers }));
  }

  try {
    await connectSpotify(clientId, code, codeVerifier, spotifyRedirectUri(req));
    return finish(NextResponse.redirect(new URL('/?spotify=connected', req.nextUrl.origin), { headers }));
  } catch {
    return finish(NextResponse.json({ ok: false, reason: 'connection_failed' }, { status: 502, headers }));
  }
}
