import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/android/androidBridge', () => ({ authenticateAndroidDevice: vi.fn() }));
vi.mock('@/lib/finance/supabaseRest', () => ({ FINANCE_OWNER_KEY: 'test-owner', sbRest: vi.fn() }));
import { authenticateAndroidDevice } from '@/lib/android/androidBridge';
import { sbRest } from '@/lib/finance/supabaseRest';
import { GET } from '@/app/api/android/notification-feed/route';
import { NextRequest } from 'next/server';

describe('Android native notification feed', () => {
  beforeEach(() => { vi.clearAllMocks(); vi.useFakeTimers(); vi.setSystemTime(new Date('2027-01-05T16:00:00Z')); });
  afterEach(() => vi.useRealTimers());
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
  it('pages past 100 jobs sharing the same scheduled time without advancing to now', async () => {
    vi.mocked(authenticateAndroidDevice).mockResolvedValue({ id: 'phone' } as never);
    const scheduledAt = '2027-01-05T15:00:00.123456+00:00';
    const jobs = Array.from({ length: 101 }, (_, index) => ({
      id: `00000000-0000-0000-0000-${String(index).padStart(12, '0')}`,
      title: 'Lembrete', body: 'Abra o Medusa', target_url: '/', run_at: scheduledAt,
    }));
    vi.mocked(sbRest).mockResolvedValueOnce(jobs.slice(0, 100) as never).mockResolvedValueOnce(jobs.slice(100) as never);
    const first = await (await GET(new NextRequest('http://localhost/api/android/notification-feed?since=2027-01-05T14:00:00Z'))).json();
    expect(first.notifications).toHaveLength(100);
    expect(first.hasMore).toBe(true);
    expect(first.cursorSince).toBe(scheduledAt);
    expect(first.cursorAfterId).toBe(jobs[99].id);
    const second = await (await GET(new NextRequest(`http://localhost/api/android/notification-feed?since=${encodeURIComponent(first.cursorSince)}&afterId=${first.cursorAfterId}`))).json();
    expect(second.notifications.map((item: { id: string }) => item.id)).toEqual([jobs[100].id]);
    expect(second.hasMore).toBe(false);
    const lastQuery = vi.mocked(sbRest).mock.lastCall?.[0] || '';
    expect(lastQuery).toContain(encodeURIComponent(`run_at.eq.${scheduledAt}`));
    expect(lastQuery).toContain(encodeURIComponent(`id.gt.${jobs[99].id}`));
  });
  it('rechecks a recent window so a late-inserted due job is not skipped', async () => {
    vi.mocked(authenticateAndroidDevice).mockResolvedValue({ id: 'phone' } as never);
    vi.mocked(sbRest).mockResolvedValue([] as never);
    const response = await GET(new NextRequest('http://localhost/api/android/notification-feed?since=2027-01-05T14:00:00Z'));
    const body = await response.json();
    expect(body.cursorSince).toBe('2027-01-05T15:00:00.000Z');
    expect(body.cursorAfterId).toBeNull();
  });
  it('moves an empty-feed cursor forward while retaining a one-hour overlap', async () => {
    vi.mocked(authenticateAndroidDevice).mockResolvedValue({ id: 'phone' } as never);
    vi.mocked(sbRest).mockResolvedValue([] as never);
    const response = await GET(new NextRequest('http://localhost/api/android/notification-feed?since=2027-01-05T15:45:00Z'));
    expect((await response.json()).cursorSince).toBe('2027-01-05T15:00:00.000Z');
    vi.setSystemTime(new Date('2027-01-05T16:15:00Z'));
    const next = await GET(new NextRequest('http://localhost/api/android/notification-feed?since=2027-01-05T15:00:00.000Z'));
    expect((await next.json()).cursorSince).toBe('2027-01-05T15:15:00.000Z');
  });
});
