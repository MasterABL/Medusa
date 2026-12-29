import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fetchSpotifyPlayback, fetchSpotifyStatus, postSpotifyPlayback, spotifyConnectPath,
} from '../spotifyPlayerApi';

const request = vi.fn<typeof fetch>();
const signal = new AbortController().signal;

beforeEach(() => {
  request.mockReset();
  vi.stubGlobal('fetch', request);
  vi.stubGlobal('document', { visibilityState: 'visible' });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Spotify mini-player HTTP contracts', () => {
  it('uses the owner status and OAuth start routes', async () => {
    const status = { ok: true, configured: true, connected: false, reason: 'not_connected' };
    request.mockResolvedValueOnce(Response.json(status));

    await expect(fetchSpotifyStatus(signal)).resolves.toEqual(status);
    expect(request).toHaveBeenCalledWith('/api/spotify/status', { cache: 'no-store', signal });
    expect(spotifyConnectPath).toBe('/api/spotify/oauth/start');
  });

  it('rejects a status failure without declaring the account disconnected', async () => {
    request.mockResolvedValueOnce(Response.json({ ok: false }, { status: 503 }));
    await expect(fetchSpotifyStatus(signal)).rejects.toThrow('Spotify status unavailable');
  });

  it('skips playback reads while hidden and resumes on a visible request', async () => {
    vi.stubGlobal('document', { visibilityState: 'hidden' });
    await expect(fetchSpotifyPlayback(signal)).resolves.toBeUndefined();
    expect(request).not.toHaveBeenCalled();

    vi.stubGlobal('document', { visibilityState: 'visible' });
    request.mockResolvedValueOnce(Response.json({ ok: true, connected: true, playback: null, devices: [] }));
    await expect(fetchSpotifyPlayback(signal)).resolves.toBeNull();
    expect(request).toHaveBeenCalledExactlyOnceWith('/api/spotify/playback', { cache: 'no-store', signal });
  });

  it('skips a cancelled playback read', async () => {
    await expect(fetchSpotifyPlayback(AbortSignal.abort())).resolves.toBeUndefined();
    expect(request).not.toHaveBeenCalled();
  });

  it('returns the reported playback state and rejects a missing state', async () => {
    const playback = { is_playing: true, device: { is_active: true, name: 'Desktop' }, item: null };
    request
      .mockResolvedValueOnce(Response.json({ ok: true, connected: true, playback }))
      .mockResolvedValueOnce(Response.json({ ok: true, connected: true }));

    await expect(fetchSpotifyPlayback(signal)).resolves.toEqual(playback);
    await expect(fetchSpotifyPlayback(signal)).rejects.toMatchObject({ reason: 'playback_unavailable' });
  });

  it.each(['play', 'pause', 'next', 'previous'] as const)('posts %s once as a JSON action', async (action) => {
    request.mockResolvedValueOnce(Response.json({ ok: true }));

    await expect(postSpotifyPlayback(action, signal)).resolves.toBeUndefined();
    expect(request).toHaveBeenCalledExactlyOnceWith('/api/spotify/playback', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }), cache: 'no-store', signal,
    });
  });

  it.each([
    [409, 'not_connected'],
    [403, 'playback_forbidden'],
    [404, 'playback_not_found'],
  ])('preserves playback error %s without retrying the command', async (status, reason) => {
    request.mockResolvedValueOnce(Response.json({ ok: false, reason }, { status }));
    await expect(postSpotifyPlayback('next', signal)).rejects.toMatchObject({ reason });
    expect(request).toHaveBeenCalledTimes(1);
  });

  it.each([['90', 90_000], ['invalid', 30_000]])('uses the rate limit delay from Retry-After %s', async (retryAfter, retryAfterMs) => {
    vi.resetModules();
    const playerApi = await import('../spotifyPlayerApi');
    vi.useFakeTimers();
    request.mockResolvedValueOnce(Response.json({ ok: false, reason: 'rate_limited' }, {
      status: 429, headers: { 'Retry-After': retryAfter },
    }));

    try {
      await expect(playerApi.fetchSpotifyPlayback(signal)).rejects.toMatchObject({ reason: 'rate_limited', retryAfterMs });
      await expect(playerApi.postSpotifyPlayback('play', signal)).rejects.toMatchObject({ reason: 'rate_limited', retryAfterMs });
      expect(request).toHaveBeenCalledTimes(1);

      vi.advanceTimersByTime(retryAfterMs);
      request.mockResolvedValueOnce(Response.json({ ok: true }));
      await expect(playerApi.postSpotifyPlayback('play', signal)).resolves.toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });
});
