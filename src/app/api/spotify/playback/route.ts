import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import type { SpotifyDevice, SpotifyPlaybackState } from '@/lib/spotify/spotifyClient';
import { getSpotifyAccessToken } from '@/lib/spotify/spotifyConnection';
import { spotifyPrivateHeaders } from '@/lib/spotify/spotifyOAuth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const PLAYER_URL = 'https://api.spotify.com/v1/me/player';
const commands = { play: 'PUT', pause: 'PUT', next: 'POST', previous: 'POST' } as const;
type Command = keyof typeof commands;

function isCommand(action: unknown): action is Command {
  return typeof action === 'string' && Object.hasOwn(commands, action);
}

function playbackError(reason: string, status: number, extraHeaders?: Record<string, string>) {
  return NextResponse.json({ ok: false, reason }, { status, headers: { ...spotifyPrivateHeaders, ...extraHeaders } });
}

function providerError(response: Response) {
  if (response.status === 401) return playbackError('not_connected', 409);
  if (response.status === 403) return playbackError('playback_forbidden', 403);
  if (response.status === 404) return playbackError('playback_not_found', 404);
  if (response.status === 429) {
    const retryAfter = response.headers.get('Retry-After');
    return playbackError('rate_limited', 429, retryAfter && /^\d+$/.test(retryAfter) ? { 'Retry-After': retryAfter } : undefined);
  }
  return playbackError('playback_unavailable', 502);
}

async function withSpotify(
  req: NextRequest,
  handle: (player: (suffix?: string, method?: string) => Promise<Response>) => Promise<NextResponse>,
) {
  const auth = await requireOwnerSession(req);
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status ?? 401, headers: spotifyPrivateHeaders });
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  if (!clientId) return playbackError('not_configured', 503);

  try {
    const accessToken = await getSpotifyAccessToken(clientId);
    if (!accessToken) return playbackError('not_connected', 409);

    return await handle((suffix = '', method = 'GET') => fetch(`${PLAYER_URL}${suffix}`, {
      method,
      headers: { Authorization: `Bearer ${accessToken}` },
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    }));
  } catch {
    return playbackError('playback_unavailable', 502);
  }
}

export function GET(req: NextRequest) {
  return withSpotify(req, async (player) => {
    const [playbackResponse, devicesResponse] = await Promise.all([player(), player('/devices')]);
    if (!playbackResponse.ok) return providerError(playbackResponse);
    if (!devicesResponse.ok) return providerError(devicesResponse);

    const playback: SpotifyPlaybackState | null = playbackResponse.status === 204
      ? null
      : await playbackResponse.json();
    const { devices }: { devices: SpotifyDevice[] } = await devicesResponse.json();
    if (!Array.isArray(devices)) return playbackError('playback_unavailable', 502);
    return NextResponse.json({ ok: true, connected: true, playback, devices }, { headers: spotifyPrivateHeaders });
  });
}

export function POST(req: NextRequest) {
  return withSpotify(req, async (player) => {
    const body = await req.json().catch(() => null);
    const action: unknown = body?.action;
    if (!isCommand(action)) return playbackError('invalid_action', 400);

    const response = await player(`/${action}`, commands[action]);
    if (!response.ok) return providerError(response);
    return NextResponse.json({ ok: true }, { headers: spotifyPrivateHeaders });
  });
}
