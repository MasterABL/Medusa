import { createHash, randomBytes } from 'node:crypto';

export interface SpotifyDevice {
  id: string | null;
  name: string;
  type: string;
  is_active: boolean;
  is_restricted: boolean;
  volume_percent: number | null;
}

export type SpotifyPlaybackItem = { name: string; duration_ms: number } & (
  | { type: 'track'; artists: Array<{ name: string }> }
  | { type: 'episode'; show: { name: string } }
);

export interface SpotifyPlaybackState {
  device: SpotifyDevice;
  is_playing: boolean;
  progress_ms: number | null;
  item: SpotifyPlaybackItem | null;
  actions?: {
    disallows?: Partial<Record<'pausing' | 'resuming' | 'skipping_prev' | 'skipping_next', boolean>>;
  };
}

export interface SpotifyPlaylist {
  id: string;
  name: string;
  uri: string;
}

export type SpotifyStatus = { ok: true } & (
  | { configured: false; connected: false; reason: 'not_configured' }
  | { configured: true; connected: false; reason: 'not_connected' }
  | { configured: true; connected: true; reason: null }
);

export function isSpotifyConfigured(): boolean {
  return Boolean(process.env.SPOTIFY_CLIENT_ID?.trim());
}

export function getSpotifyStatus(): Extract<SpotifyStatus, { connected: false }> {
  return isSpotifyConfigured()
    ? { ok: true, configured: true, connected: false, reason: 'not_connected' }
    : { ok: true, configured: false, connected: false, reason: 'not_configured' };
}

export function createSpotifyPkceSession() {
  return {
    codeVerifier: randomBytes(32).toString('base64url'),
    state: randomBytes(32).toString('base64url'),
  };
}

interface SpotifyAuthOptions {
  redirectUri: string;
  codeVerifier: string;
  state: string;
}

export function buildSpotifyAuthUrl({ redirectUri, codeVerifier, state }: SpotifyAuthOptions): string | null {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  if (!clientId) return null;

  if (!/^[A-Za-z0-9._~-]{43,128}$/.test(codeVerifier) || !state.trim()) {
    throw new TypeError('Spotify OAuth requires a valid PKCE verifier and state.');
  }

  const redirect = new URL(redirectUri);
  const loopback = redirect.hostname === '127.0.0.1' || redirect.hostname === '[::1]';
  const allowedProtocol = redirect.protocol === 'https:' || (redirect.protocol === 'http:' && loopback);
  if (!allowedProtocol || redirect.hostname === 'localhost' || redirect.username || redirect.password || redirectUri.includes('#')) {
    throw new TypeError('Invalid Spotify OAuth redirect URI.');
  }

  const url = new URL('https://accounts.spotify.com/authorize');
  url.search = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    state,
    code_challenge_method: 'S256',
    code_challenge: createHash('sha256').update(codeVerifier).digest('base64url'),
    scope: 'user-read-playback-state user-modify-playback-state playlist-read-private',
  }).toString();
  return url.toString();
}
