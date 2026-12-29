import { createHash } from 'node:crypto';
import { GET as startSpotify } from '@/app/api/spotify/oauth/start/route';
import { GET as finishSpotify } from '@/app/api/spotify/oauth/callback/route';
import { GET as getPlayback, POST as postPlayback } from '@/app/api/spotify/playback/route';
import { sbRest } from '@/lib/finance/supabaseRest';
import { decryptOAuthToken, encryptOAuthToken } from '@/lib/google/tokenCrypto';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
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

vi.mock('@/lib/finance/supabaseRest', () => ({ FINANCE_OWNER_KEY: 'abimael', sbRest: vi.fn() }));

afterEach(() => {
  vi.unstubAllGlobals();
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
    if (configured) vi.mocked(sbRest).mockResolvedValueOnce([]);

    const response = await GET(new NextRequest('https://medusa.example/api/spotify/status'));

    expect(isSpotifyConfigured()).toBe(configured);
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ ok: true, configured, connected: false, reason });
    expect(sbRest).toHaveBeenCalledTimes(configured ? 1 : 0);
  });

  it('reports the saved owner connection without selecting tokens or calling Spotify', async () => {
    vi.stubEnv('SPOTIFY_CLIENT_ID', 'spotify-test');
    const providerFetch = vi.fn();
    vi.stubGlobal('fetch', providerFetch);
    vi.mocked(sbRest).mockResolvedValueOnce([{ owner_key: 'abimael' }]);
    vi.mocked(requireOwnerSession).mockResolvedValue({ ok: true });

    const response = await GET(new NextRequest('https://medusa.example/api/spotify/status'));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, configured: true, connected: true, reason: null });
    expect(sbRest).toHaveBeenCalledExactlyOnceWith('spotify_oauth_connections?owner_key=eq.abimael&select=owner_key&limit=1');
    expect(providerFetch).not.toHaveBeenCalled();
  });

  it('returns a status error when the connection lookup fails', async () => {
    vi.stubEnv('SPOTIFY_CLIENT_ID', 'spotify-test');
    vi.mocked(sbRest).mockRejectedValueOnce(new Error('Supabase unavailable'));
    vi.mocked(requireOwnerSession).mockResolvedValue({ ok: true });

    const response = await GET(new NextRequest('https://medusa.example/api/spotify/status'));

    expect(response.status).toBe(503);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ ok: false, reason: 'status_unavailable' });
  });
});

const appOrigin = 'https://medusa.example';
const callbackPath = '/api/spotify/oauth/callback';
const spotifyCookie = '__Host-medusa_spotify_pkce';

describe('Spotify OAuth and playback routes', () => {
  const providerFetch = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubEnv('SPOTIFY_CLIENT_ID', 'spotify-test');
    vi.stubEnv('GOOGLE_OAUTH_TOKEN_KEY', 'spotify-test-encryption-key');
    vi.stubGlobal('fetch', providerFetch);
    vi.mocked(requireOwnerSession).mockResolvedValue({ ok: true });
  });

  function request(path: string, init?: ConstructorParameters<typeof NextRequest>[1]) {
    return new NextRequest(new URL(path, appOrigin), init);
  }

  async function startAuthorization() {
    const response = await startSpotify(request('/api/spotify/oauth/start'));
    const authUrl = new URL(response.headers.get('location')!);
    const cookie = response.cookies.get(spotifyCookie)!;
    return { response, authUrl, cookie, state: authUrl.searchParams.get('state')! };
  }

  it.each([
    ['OAuth start', startSpotify, '/api/spotify/oauth/start', 'GET'],
    ['OAuth callback', finishSpotify, callbackPath, 'GET'],
    ['playback read', getPlayback, '/api/spotify/playback', 'GET'],
    ['playback command', postPlayback, '/api/spotify/playback', 'POST'],
  ] as const)('gates %s on the owner session', async (_label, handler, path, method) => {
    vi.mocked(requireOwnerSession).mockResolvedValue({ ok: false, status: 401 });

    const response = await handler(request(path, { method }));

    expect(response.status).toBe(401);
    expect(response.headers.get('location')).toBeNull();
    expect(sbRest).not.toHaveBeenCalled();
    expect(providerFetch).not.toHaveBeenCalled();
  });

  it('does not redirect or set a PKCE cookie when the client ID is missing', async () => {
    vi.stubEnv('SPOTIFY_CLIENT_ID', ' ');
    const response = await startSpotify(request('/api/spotify/oauth/start'));

    expect(response.status).toBe(503);
    expect(response.headers.get('location')).toBeNull();
    expect(response.cookies.getAll()).toEqual([]);
    expect(await response.json()).toEqual({ ok: false, reason: 'not_configured' });
    expect(providerFetch).not.toHaveBeenCalled();
  });

  it('binds the challenge and state to a short-lived HttpOnly cookie', async () => {
    const { response, authUrl, cookie, state } = await startAuthorization();
    const [cookieState, verifier, expires] = cookie.value.split('.');

    expect(response.status).toBe(307);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 600 });
    expect(cookieState).toBe(state);
    expect(Number(expires)).toBeGreaterThan(Date.now());
    expect(authUrl.searchParams.get('redirect_uri')).toBe(appOrigin + callbackPath);
    expect(authUrl.searchParams.get('code_challenge')).toBe(createHash('sha256').update(verifier).digest('base64url'));
    expect(authUrl.toString()).not.toContain(verifier);
  });

  it.each(['missing cookie', 'mismatched state', 'expired cookie', 'missing code', 'missing client ID'] as const)(
    'rejects a callback with %s before exchanging the code',
    async (scenario) => {
      const { state, cookie } = await startAuthorization();
      const url = new URL(callbackPath, appOrigin);
      url.searchParams.set('state', scenario === 'mismatched state' ? 'a'.repeat(43) : state);
      if (scenario !== 'missing code') url.searchParams.set('code', 'auth-code');
      if (scenario === 'missing client ID') vi.stubEnv('SPOTIFY_CLIENT_ID', '');
      const cookieValue = scenario === 'expired cookie' ? cookie.value.replace(/\d+$/, '1') : cookie.value;
      const headers = scenario === 'missing cookie' ? undefined : { cookie: `${spotifyCookie}=${cookieValue}` };

      const response = await finishSpotify(new NextRequest(url, { headers }));

      expect(response.status).toBe(scenario === 'missing client ID' ? 503 : 400);
      expect(response.cookies.get(spotifyCookie)).toMatchObject({ value: '', maxAge: 0 });
      expect(providerFetch).not.toHaveBeenCalled();
      expect(sbRest).not.toHaveBeenCalled();
    },
  );

  it('exchanges the code using PKCE and stores encrypted tokens', async () => {
    const { state, cookie } = await startAuthorization();
    providerFetch.mockResolvedValueOnce(Response.json({
      access_token: 'spotify-access', refresh_token: 'spotify-refresh', expires_in: 3600,
    }));

    const response = await finishSpotify(request(`${callbackPath}?code=auth-code&state=${state}`, {
      headers: { cookie: `${spotifyCookie}=${cookie.value}` },
    }));

    expect(providerFetch).toHaveBeenCalledWith('https://accounts.spotify.com/api/token', expect.objectContaining({
      method: 'POST',
      body: new URLSearchParams({
        client_id: 'spotify-test', grant_type: 'authorization_code', code: 'auth-code',
        code_verifier: cookie.value.split('.')[1], redirect_uri: appOrigin + callbackPath,
      }),
    }));
    const [path, options] = vi.mocked(sbRest).mock.calls[0];
    const row = options?.body as { access_token_enc: string; refresh_token_enc: string; token_expires_at: string };
    expect(path).toBe('spotify_oauth_connections?on_conflict=owner_key');
    expect(options).toMatchObject({ method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal' });
    expect(decryptOAuthToken(row.access_token_enc)).toBe('spotify-access');
    expect(decryptOAuthToken(row.refresh_token_enc)).toBe('spotify-refresh');
    expect(Date.parse(row.token_expires_at)).toBeGreaterThan(Date.now());
    expect(response.headers.get('location')).toBe(appOrigin + '/?spotify=connected');
    expect(response.cookies.get(spotifyCookie)?.maxAge).toBe(0);
  });

  it('fails closed on an incomplete token response', async () => {
    const { state, cookie } = await startAuthorization();
    providerFetch.mockResolvedValueOnce(Response.json({ access_token: 'incomplete', expires_in: 3600 }));

    const response = await finishSpotify(request(`${callbackPath}?code=auth-code&state=${state}`, {
      headers: { cookie: `${spotifyCookie}=${cookie.value}` },
    }));

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ ok: false, reason: 'connection_failed' });
    expect(sbRest).not.toHaveBeenCalled();
  });

  it.each(['GET', 'POST'])('returns a disconnected error without Spotify calls for %s', async (method) => {
    vi.mocked(sbRest).mockResolvedValueOnce([]);
    const handler = method === 'GET' ? getPlayback : postPlayback;

    const response = await handler(request('/api/spotify/playback', { method }));

    expect(response.status).toBe(409);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ ok: false, reason: 'not_connected' });
    expect(providerFetch).not.toHaveBeenCalled();
  });

  function mockConnection(expiresInMs = 3_600_000) {
    const connection = {
      access_token_enc: encryptOAuthToken('spotify-access'),
      refresh_token_enc: encryptOAuthToken('spotify-refresh'),
      token_expires_at: new Date(Date.now() + expiresInMs).toISOString(),
    };
    vi.mocked(sbRest).mockResolvedValueOnce([connection]);
    return connection;
  }

  it('returns the real device list with null playback for a Spotify 204', async () => {
    mockConnection();
    const devices = [{
      id: 'desktop', name: 'Desktop', type: 'Computer', is_active: false, is_restricted: false, volume_percent: 50,
    }];
    providerFetch
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(Response.json({ devices }));

    const response = await getPlayback(request('/api/spotify/playback'));

    expect(await response.json()).toEqual({ ok: true, connected: true, playback: null, devices });
    expect(providerFetch.mock.calls.map(([url]) => url)).toEqual([
      'https://api.spotify.com/v1/me/player', 'https://api.spotify.com/v1/me/player/devices',
    ]);
  });

  it.each([['play', 'PUT'], ['pause', 'PUT'], ['next', 'POST'], ['previous', 'POST']])(
    'maps %s to a single Spotify %s request',
    async (action, method) => {
      mockConnection();
      providerFetch.mockResolvedValueOnce(new Response(null, { status: 204 }));

      const response = await postPlayback(request('/api/spotify/playback', {
        method: 'POST', body: JSON.stringify({ action }),
      }));

      expect(await response.json()).toEqual({ ok: true });
      expect(providerFetch).toHaveBeenCalledTimes(1);
      expect(providerFetch).toHaveBeenCalledWith(`https://api.spotify.com/v1/me/player/${action}`, expect.objectContaining({
        method, headers: { Authorization: 'Bearer spotify-access' },
      }));
    },
  );

  it('rejects actions outside the playback allowlist', async () => {
    mockConnection();
    const response = await postPlayback(request('/api/spotify/playback', {
      method: 'POST', body: JSON.stringify({ action: 'constructor' }),
    }));

    expect(response.status).toBe(400);
    expect(providerFetch).not.toHaveBeenCalled();
  });

  it('renews an expired token without replacing a refresh token Spotify omitted', async () => {
    const connection = mockConnection(-1);
    vi.mocked(sbRest).mockResolvedValueOnce([{ owner_key: 'abimael' }]);
    providerFetch
      .mockResolvedValueOnce(Response.json({ access_token: 'renewed-access', expires_in: 3600 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const response = await postPlayback(request('/api/spotify/playback', {
      method: 'POST', body: JSON.stringify({ action: 'pause' }),
    }));

    expect(response.status).toBe(200);
    expect(providerFetch.mock.calls[0][1]?.body).toEqual(new URLSearchParams({
      client_id: 'spotify-test', grant_type: 'refresh_token', refresh_token: 'spotify-refresh',
    }));
    expect(sbRest).toHaveBeenLastCalledWith(
      expect.stringContaining(`access_token_enc=eq.${encodeURIComponent(connection.access_token_enc)}`),
      expect.objectContaining({
        method: 'PATCH',
        body: expect.objectContaining({ refresh_token_enc: connection.refresh_token_enc }),
      }),
    );
    expect(providerFetch.mock.calls[1][1]?.headers).toEqual({ Authorization: 'Bearer renewed-access' });
  });
});
