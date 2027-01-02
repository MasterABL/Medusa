import { describe, expect, it, vi } from 'vitest';
import { processPluggyTransactionPages } from './pluggyTransactionPages';
import type { PluggyTransactionRaw } from './pluggyClient';

const row = (id: string): PluggyTransactionRaw => ({
  id, accountId: 'fixture', description: 'Fixture', amount: 1, date: '2026-01-01',
});

describe('Pluggy transaction pagination', () => {
  it('persists every page and deduplicates overlapping IDs', async () => {
    const fetchPage = vi.fn()
      .mockResolvedValueOnce({ results: [row('a')], nextCursor: 'two' })
      .mockResolvedValueOnce({ results: [row('a'), row('b')], nextCursor: null });
    const save = vi.fn(async (_rows: PluggyTransactionRaw[]) => {});
    expect(await processPluggyTransactionPages(fetchPage, save)).toBe(2);
    expect(fetchPage.mock.calls).toEqual([[null], ['two']]);
    expect(save.mock.calls.map(([rows]) => rows.map((r) => r.id))).toEqual([['a'], ['b']]);
  });

  it('reports repeated cursors and persistence errors', async () => {
    await expect(processPluggyTransactionPages(
      async () => ({ results: [], nextCursor: 'same' }), async () => {},
    )).rejects.toThrow('cursor repeated');
    await expect(processPluggyTransactionPages(
      async () => ({ results: [row('a')], nextCursor: null }),
      async () => { throw new Error('write failed'); },
    )).rejects.toThrow('write failed');
  });
});
