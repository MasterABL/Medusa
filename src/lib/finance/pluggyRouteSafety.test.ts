import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/pluggy/route';
import { POST } from '@/app/api/pluggy/sync/route';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { syncPluggyItemToSupabase } from './pluggySync';
import { sbRest } from './supabaseRest';

vi.mock('@/lib/security/ownerAuthDb', () => ({ requireOwnerSession: vi.fn() }));
vi.mock('@/lib/security/rateLimit', () => ({ checkAtomicRateLimit: async () => ({ allowed: true }) }));
vi.mock('./pluggyClient', () => ({ isPluggyConfigured: () => true, createPluggyConnectToken: vi.fn() }));
vi.mock('./pluggySync', () => ({ syncPluggyItemToSupabase: vi.fn(), verifyOwnedPluggyItem: vi.fn() }));
vi.mock('./supabaseRest', () => ({ FINANCE_OWNER_KEY: 'fixture', sbRest: vi.fn(), loadFinanceBundle: async () => ({}) }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireOwnerSession).mockResolvedValue({ ok: true });
  vi.mocked(sbRest).mockResolvedValue([]);
});

describe('Pluggy read and write boundaries', () => {
  it('reads cached data without syncing or writing', async () => {
    const response = await GET(new NextRequest('https://medusa.example/api/pluggy'));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, connections: [], accounts: [], transactions: [] });
    expect(sbRest).toHaveBeenCalledTimes(3);
    expect(vi.mocked(sbRest).mock.calls.every(([, options]) => !options || !('method' in options))).toBe(true);
    expect(syncPluggyItemToSupabase).not.toHaveBeenCalled();
  });

  it('rejects itemId on GET without invoking synchronization', async () => {
    const response = await GET(new NextRequest('https://medusa.example/api/pluggy?itemId=fixture123'));
    expect(response.status).toBe(400);
    expect(sbRest).not.toHaveBeenCalled();
    expect(syncPluggyItemToSupabase).not.toHaveBeenCalled();
  });

  it('requires CSRF and owner validation before registration', async () => {
    const actual = await vi.importActual<typeof import('@/lib/security/ownerAuthDb')>('@/lib/security/ownerAuthDb');
    vi.mocked(requireOwnerSession).mockImplementationOnce(actual.requireOwnerSession);
    const response = await POST(new NextRequest('https://medusa.example/api/pluggy/sync', {
      method: 'POST', headers: { host: 'medusa.example', origin: 'https://other.example' },
      body: JSON.stringify({ itemId: 'fixture123', registerNew: true }),
    }));
    expect(response.status).toBe(403);
    expect(requireOwnerSession).toHaveBeenCalledWith(expect.anything(), { checkCsrf: true, checkDbVersion: true });
    expect(syncPluggyItemToSupabase).not.toHaveBeenCalled();
  });

  it('registers only through the authenticated POST', async () => {
    vi.mocked(syncPluggyItemToSupabase).mockResolvedValueOnce({ ok: true, accountsSynced: 1, transactionsSynced: 2 });
    const response = await POST(new NextRequest('https://medusa.example/api/pluggy/sync', {
      method: 'POST', headers: { origin: 'https://medusa.example' },
      body: JSON.stringify({ itemId: 'fixture123', registerNew: true }),
    }));
    expect(response.status).toBe(200);
    expect(requireOwnerSession).toHaveBeenCalledWith(expect.anything(), { checkCsrf: true, checkDbVersion: true });
    expect(syncPluggyItemToSupabase).toHaveBeenCalledWith('fixture123', { triggerRefresh: false, registerIfClientUserMatches: true });
  });
});
