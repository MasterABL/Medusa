import type { PluggyTransactionsPage, PluggyTransactionRaw } from './pluggyClient';

// Persist each page separately so a retry can safely upsert the same IDs.
export async function processPluggyTransactionPages(
  fetchPage: (cursor: string | null) => Promise<PluggyTransactionsPage>,
  savePage: (rows: PluggyTransactionRaw[]) => Promise<void>,
): Promise<number> {
  const seenCursors = new Set<string>();
  const seenIds = new Set<string>();
  let cursor: string | null = null;
  let count = 0;
  for (let pageNumber = 0; pageNumber < 100; pageNumber++) {
    const page = await fetchPage(cursor);
    const rows = page.results.filter((row) => {
      if (!row.id || seenIds.has(row.id)) return false;
      seenIds.add(row.id);
      return true;
    });
    if (rows.length) await savePage(rows);
    count += rows.length;
    if (!page.nextCursor) return count;
    if (seenCursors.has(page.nextCursor)) throw new Error('Pluggy cursor repeated.');
    seenCursors.add(page.nextCursor);
    cursor = page.nextCursor;
  }
  throw new Error('Pluggy pagination limit reached.');
}
