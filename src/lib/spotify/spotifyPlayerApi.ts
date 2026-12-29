import type { SpotifyPlaybackState, SpotifyStatus } from './spotifyClient';

export type PlaybackCommand = 'previous' | 'play' | 'pause' | 'next';

export const spotifyConnectPath = '/api/spotify/oauth/start';
const playbackPath = '/api/spotify/playback';
let retryAt = 0;

export class SpotifyPlaybackError extends Error {
  constructor(readonly reason: string, readonly retryAfterMs = 0) {
    super(reason);
  }
}

export async function fetchSpotifyStatus(signal: AbortSignal): Promise<SpotifyStatus> {
  const response = await fetch('/api/spotify/status', { cache: 'no-store', signal });
  if (!response.ok) throw new Error('Spotify status unavailable');
  const status: SpotifyStatus = await response.json();
  if (status?.ok !== true || typeof status.configured !== 'boolean' || typeof status.connected !== 'boolean') {
    throw new Error('Invalid Spotify status');
  }
  return status;
}

async function playbackRequest(init: RequestInit) {
  const remainingMs = retryAt - Date.now();
  if (remainingMs > 0) throw new SpotifyPlaybackError('rate_limited', remainingMs);

  const response = await fetch(playbackPath, { cache: 'no-store', ...init });
  const result = await response.json().catch(() => null);
  if (response.status === 429) {
    const retryAfter = response.headers.get('Retry-After') ?? '';
    const seconds = /^\d+$/.test(retryAfter) ? Number(retryAfter) : 0;
    const delayMs = Number.isSafeInteger(seconds * 1000) ? seconds * 1000 : 0;
    const retryAfterMs = Math.max(30_000, delayMs);
    retryAt = Math.max(retryAt, Date.now() + retryAfterMs);
    throw new SpotifyPlaybackError('rate_limited', retryAfterMs);
  }
  if (!response.ok || result?.ok !== true) {
    throw new SpotifyPlaybackError(typeof result?.reason === 'string' ? result.reason : 'playback_unavailable');
  }
  return result;
}

export async function fetchSpotifyPlayback(signal: AbortSignal): Promise<SpotifyPlaybackState | null | undefined> {
  if (document.visibilityState !== 'visible' || signal.aborted) return;
  const result = await playbackRequest({ signal });
  if (
    result.connected !== true ||
    (result.playback !== null && (
      typeof result.playback?.is_playing !== 'boolean' || typeof result.playback.device?.is_active !== 'boolean'
    ))
  ) {
    throw new SpotifyPlaybackError('playback_unavailable');
  }
  return result.playback;
}

export async function postSpotifyPlayback(action: PlaybackCommand, signal: AbortSignal): Promise<void> {
  await playbackRequest({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action }),
    signal,
  });
}
