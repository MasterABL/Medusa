import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/android/androidBridge', () => ({ authenticateAndroidDevice: vi.fn() }));
vi.mock('@/lib/finance/supabaseRest', () => ({ FINANCE_OWNER_KEY: 'test-owner', sbRest: vi.fn() }));
import { authenticateAndroidDevice } from '@/lib/android/androidBridge';
import { sbRest } from '@/lib/finance/supabaseRest';
import { GET } from '@/app/api/android/notification-feed/route';
import { NextRequest } from 'next/server';

describe('Android native notification feed', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it('rejects an unpaired device', async () => {
    vi.mocked(authenticateAndroidDevice).mockResolvedValue(null);
    expect((await GET(new NextRequest('http://localhost/api/android/notification-feed'))).status).toBe(401);
    expect(sbRest).not.toHaveBeenCalled();
  });
  it('returns due jobs with a safe lockscreen message', async () => {
    vi.mocked(authenticateAndroidDevice).mockResolvedValue({ id: 'phone' } as never);
    vi.mocked(sbRest).mockResolvedValue([{ id: 'job-1', title: 'Fatura R$ 123,45', body: 'Abra o Medusa', target_url: '/financas', run_at: '2027-01-05T15:00:00Z' }] as never);
    const response = await GET(new NextRequest('http://localhost/api/android/notification-feed?since=2027-01-05T14:00:00Z'));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.notifications).toMatchObject([{ id: 'job-1', title: 'Fatura R$ •••', url: '/financas' }]);
    expect(sbRest).toHaveBeenCalledWith(expect.stringContaining('status=in.(queued,processing,done,dead_letter)'));
  });
});
