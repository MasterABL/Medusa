import { NextRequest } from 'next/server';
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { GET } from '@/app/api/spotify/status/route';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import {
  buildSpotifyAuthUrl,
  createSpotifyPkceSession,
  getSpotifyStatus,
  isSpotifyConfigured,
  type SpotifyDevice,
  type SpotifyPlaybackState,
  type SpotifyPlaylist,
  type SpotifyStatus,
} from '../spotifyClient';

vi.mock('@/lib/security/ownerAuthDb', () => ({ requireOwnerSession: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

const oauth = {
  redirectUri: 'https://medusa.example/api/spotify/callback?source=music',
  // RFC 7636 Appendix B.
  codeVerifier: 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk',
  state: 'opaque+state&value',
};

describe('Spotify OAuth PKCE', () => {
  it.each([undefined, '', '  '])('fails closed with client ID %j', (clientId) => {
    vi.stubEnv('SPOTIFY_CLIENT_ID', clientId);

    expect(isSpotifyConfigured()).toBe(false);
    expect(buildSpotifyAuthUrl(oauth)).toBeNull();
    expect(getSpotifyStatus()).toEqual({
      ok: true, configured: false, connected: false, reason: 'not_configured',
    });
  });

  it('builds the authorize URL with the RFC 7636 S256 challenge', () => {
    vi.stubEnv('SPOTIFY_CLIENT_ID', ' spotify-test ');
    const url = new URL(buildSpotifyAuthUrl(oauth)!);

    expect(url.origin + url.pathname).toBe('https://accounts.spotify.com/authorize');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: 'spotify-test',
      response_type: 'code',
      redirect_uri: oauth.redirectUri,
      state: oauth.state,
      code_challenge_method: 'S256',
      code_challenge: 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
      scope: 'user-read-playback-state user-modify-playback-state playlist-read-private',
    });
  });

  it('generates an independent verifier and state for each authorization', () => {
    const first = createSpotifyPkceSession();
    const second = createSpotifyPkceSession();

    expect(first.codeVerifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(first.state).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(first.codeVerifier).not.toBe(first.state);
    expect(first.codeVerifier).not.toBe(second.codeVerifier);
    expect(first.state).not.toBe(second.state);
  });

  it('requires a valid verifier and a state', () => {
    vi.stubEnv('SPOTIFY_CLIENT_ID', 'spotify-test');

    expect(() => buildSpotifyAuthUrl({ ...oauth, codeVerifier: 'short' })).toThrow(TypeError);
    expect(() => buildSpotifyAuthUrl({ ...oauth, state: ' ' })).toThrow(TypeError);
  });

  it.each(['http://example.com/callback', 'https://localhost/callback', 'https://example.com/callback#fragment'])(
    'rejects redirect URI %s',
    (redirectUri) => {
      vi.stubEnv('SPOTIFY_CLIENT_ID', 'spotify-test');

      expect(() => buildSpotifyAuthUrl({ ...oauth, redirectUri })).toThrow(TypeError);
    },
  );

  it('preserves a loopback redirect URI', () => {
    vi.stubEnv('SPOTIFY_CLIENT_ID', 'spotify-test');
    const redirectUri = 'http://[::1]:3000/api/spotify/callback';

    const url = new URL(buildSpotifyAuthUrl({ ...oauth, redirectUri })!);
    expect(url.searchParams.get('redirect_uri')).toBe(redirectUri);
  });
});

describe('Spotify contracts', () => {
  it('supports nullable Spotify data and distinguishes connection from configuration', () => {
    expectTypeOf<SpotifyDevice['id']>().toEqualTypeOf<string | null>();
    expectTypeOf<SpotifyDevice['volume_percent']>().toEqualTypeOf<number | null>();
    expectTypeOf<SpotifyPlaybackState['item']>().toBeNullable();
    expectTypeOf<SpotifyPlaybackState['progress_ms']>().toEqualTypeOf<number | null>();
    expectTypeOf<SpotifyPlaylist>().toMatchTypeOf<{ id: string; name: string; uri: string }>();
    expectTypeOf<Extract<SpotifyStatus, { connected: true }>>().toEqualTypeOf<
      { ok: true } & { configured: true; connected: true; reason: null }
    >();
  });

  it('requires the owner session before returning Spotify status', async () => {
    vi.mocked(requireOwnerSession).mockResolvedValue({ ok: false, status: 401, error: 'Sessão ausente.' });
    const request = new NextRequest('https://medusa.example/api/spotify/status');
    const response = await GET(request);

    expect(requireOwnerSession).toHaveBeenCalledWith(request);
    expect(response.status).toBe(401);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ ok: false, error: 'Sessão ausente.' });
  });

  it.each([
    { clientId: undefined, configured: false, reason: 'not_configured' },
    { clientId: 'spotify-test', configured: true, reason: 'not_connected' },
  ])('returns $reason to the owner without claiming a connection', async ({ clientId, configured, reason }) => {
    vi.stubEnv('SPOTIFY_CLIENT_ID', clientId);
    vi.mocked(requireOwnerSession).mockResolvedValue({ ok: true });

    const response = await GET(new NextRequest('https://medusa.example/api/spotify/status'));

    expect(isSpotifyConfigured()).toBe(configured);
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ ok: true, configured, connected: false, reason });
  });
});
