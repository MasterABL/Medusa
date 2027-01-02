import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getPluggyTransactionsCursor, resetPluggyKeyCacheForTests } from './pluggyClient';

beforeEach(() => {
  vi.stubEnv('PLUGGY_CLIENT_ID', 'fixture');
  vi.stubEnv('PLUGGY_CLIENT_SECRET', 'fixture');
  resetPluggyKeyCacheForTests();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  resetPluggyKeyCacheForTests();
});

it('continues legacy pages after v2 is unavailable', async () => {
  const urls: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async (input: string) => {
    urls.push(input);
    const url = new URL(input);
    if (url.pathname === '/auth') return Response.json({ apiKey: 'fixture' });
    if (url.pathname === '/v2/transactions') return new Response(null, { status: 404 });
    return Response.json({
      results: [],
      next: url.searchParams.get('page') === '1' ? '/transactions?page=2' : null,
    });
  }));
  const first = await getPluggyTransactionsCursor('fixture');
  expect(first.nextCursor).toBe('legacy-page:2');
  const second = await getPluggyTransactionsCursor('fixture', { cursor: first.nextCursor });
  expect(second.nextCursor).toBeNull();
  expect(urls.filter((url) => url.includes('/v2/transactions'))).toHaveLength(1);
  expect(new URL(urls.at(-1)!).searchParams.get('page')).toBe('2');
});
