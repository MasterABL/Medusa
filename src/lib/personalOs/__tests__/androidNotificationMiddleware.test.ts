import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

vi.mock('@/lib/security/ownerSession', () => ({
  extractSessionTokenFromCookieHeader: vi.fn(() => null),
  sanitizeInternalNextPath: vi.fn(() => '/'),
  verifyOwnerSessionToken: vi.fn(async () => null),
}));
vi.mock('@/lib/android/androidBridge', () => ({ authenticateAndroidDevice: vi.fn() }));
vi.mock('@/lib/finance/supabaseRest', () => ({ FINANCE_OWNER_KEY: 'test-owner', sbRest: vi.fn() }));

import { middleware } from '@/middleware';
import { GET } from '@/app/api/android/notification-feed/route';
import { authenticateAndroidDevice } from '@/lib/android/androidBridge';
import { sbRest } from '@/lib/finance/supabaseRest';
import { verifyOwnerSessionToken } from '@/lib/security/ownerSession';

describe('Android notification feed through middleware', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lets the device request reach the route without an owner cookie', async () => {
    const request = new NextRequest('http://localhost/api/android/notification-feed', {
      headers: { authorization: 'Bearer paired-device-token' },
    });
    const gate = await middleware(request);
    expect(gate.status).toBe(200);
    expect(gate.headers.get('x-middleware-next')).toBe('1');
    expect(verifyOwnerSessionToken).not.toHaveBeenCalled();

    vi.mocked(authenticateAndroidDevice).mockResolvedValue({ id: 'phone' } as never);
    vi.mocked(sbRest).mockResolvedValue([] as never);
    const response = await GET(request);
    expect(response.status).toBe(200);
  });

  it('still rejects an unpaired device in the route', async () => {
    const request = new NextRequest('http://localhost/api/android/notification-feed');
    expect((await middleware(request)).headers.get('x-middleware-next')).toBe('1');
    vi.mocked(authenticateAndroidDevice).mockResolvedValue(null);
    expect((await GET(request)).status).toBe(401);
    expect(sbRest).not.toHaveBeenCalled();
  });

  it('keeps unrelated Android APIs behind the owner session', async () => {
    const response = await middleware(new NextRequest('http://localhost/api/android/unlisted'));
    expect(response.status).toBe(401);
  });
});
