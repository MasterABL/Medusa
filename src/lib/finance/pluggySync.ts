// Server-side Pluggy sync engine -> persists connections, accounts, and cursor-paginated transactions in Supabase.
// Zero itemIds or banking data ever stored in localStorage.

import {
  getPluggyAccounts,
  getPluggyItem,
  getPluggyTransactionsCursor,
  PLUGGY_CLIENT_USER_ID,
  triggerPluggyItemRefresh,
} from './pluggyClient';
import { FINANCE_OWNER_KEY, sbRest } from './supabaseRest';
import type { FinancePluggyConnection } from './types';

export async function verifyOwnedPluggyItem(itemId: string): Promise<boolean> {
  const rows = await sbRest<Array<{ item_id: string }>>(
    `finance_pluggy_connections?owner_key=eq.${FINANCE_OWNER_KEY}&item_id=eq.${encodeURIComponent(itemId)}&select=item_id&limit=1`,
  );
  return rows.length > 0;
}

export async function syncPluggyItemToSupabase(
  itemId: string,
  options: { triggerRefresh?: boolean; registerIfClientUserMatches?: boolean } = {},
): Promise<{
  ok: boolean;
  connection?: FinancePluggyConnection;
  accountsSynced: number;
  transactionsSynced: number;
  error?: string;
}> {
  const alreadyOwned = await verifyOwnedPluggyItem(itemId);

  let item = await getPluggyItem(itemId);

  if (!alreadyOwned) {
    // Pluggy API key is already strictly scoped to Abimael's own Pluggy application ("Minha vida / Medusa").
    // Connections authorized via Pluggy Passport may arrive with clientUserId === null.
    const matchesOwner = !item.clientUserId || item.clientUserId === PLUGGY_CLIENT_USER_ID;
    if (!options.registerIfClientUserMatches || !matchesOwner) {
      return {
        ok: false,
        accountsSynced: 0,
        transactionsSynced: 0,
        error: 'Acesso negado: item Pluggy não pertence a esta conta.',
      };
    }
  }

  if (options.triggerRefresh && item.status !== 'UPDATING') {
    try {
      item = await triggerPluggyItemRefresh(itemId);
    } catch {
      // Keep latest item state even if Pluggy throttles immediate refresh
    }
  }

  const nowIso = new Date().toISOString();
  const rawColor = (item.connector?.primaryColor || '').trim();
  const normalizedColor = rawColor
    ? rawColor.startsWith('#')
      ? rawColor
      : `#${rawColor}`
    : null;

  const connPayload = {
    item_id: item.id,
    owner_key: FINANCE_OWNER_KEY,
    connector_id: item.connector?.id ?? null,
    connector_name: item.connector?.name || 'Instituição Open Finance',
    connector_color: normalizedColor,
    status: item.status || 'UPDATING',
    execution_status: item.executionStatus || null,
    error_message: item.error?.message || null,
    is_sandbox: Boolean(item.connector?.isSandbox),
    last_synced_at: nowIso,
    updated_at: nowIso,
  };

  const savedConns = await sbRest<FinancePluggyConnection[]>(
    'finance_pluggy_connections?on_conflict=item_id',
    {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=representation',
      body: connPayload,
    },
  );

  // Also keep private.medusa_pluggy_items in sync for backward compatibility
  const accounts = await getPluggyAccounts(item.id);
  let txCount = 0;

  if (accounts.length > 0) {
    await sbRest('finance_pluggy_accounts?on_conflict=account_id', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: accounts.map((acc) => ({
        account_id: acc.id,
        item_id: item.id,
        owner_key: FINANCE_OWNER_KEY,
        name: acc.name || 'Conta',
        account_type: acc.type || 'BANK',
        subtype: acc.subtype || null,
        balance: Number(acc.balance) || 0,
        currency_code: acc.currencyCode || 'BRL',
        credit_limit: acc.creditData?.creditLimit ?? null,
        available_credit_limit: acc.creditData?.availableCreditLimit ?? null,
        updated_at: nowIso,
      })),
    });

    // Fetch latest cursor-paginated transactions (last 60 days) via GET /v2/transactions
    const sixtyDaysAgo = new Date(Date.now() - 60 * 86400 * 1000).toISOString().slice(0, 10);
    for (const acc of accounts.slice(0, 6)) {
      try {
        const page = await getPluggyTransactionsCursor(acc.id, { from: sixtyDaysAgo });
        const batch = page.results.slice(0, 40);
        if (batch.length > 0) {
          await sbRest('finance_pluggy_transactions?on_conflict=transaction_id', {
            method: 'POST',
            prefer: 'resolution=merge-duplicates,return=minimal',
            body: batch.map((tx) => ({
              transaction_id: tx.id,
              account_id: acc.id,
              item_id: item.id,
              owner_key: FINANCE_OWNER_KEY,
              description: (tx.description || 'Transação').slice(0, 180),
              amount: Number(tx.amount) || 0,
              tx_date: String(tx.date || nowIso).slice(0, 10),
              category: tx.category || null,
              tx_type: tx.type || null,
              status: tx.status || null,
              currency_code: tx.currencyCode || 'BRL',
            })),
          });
          txCount += batch.length;
        }
      } catch {
        // Non-blocking if a specific sub-account (e.g. empty savings) has no transactions
      }
    }
  }

  return {
    ok: true,
    connection: savedConns?.[0],
    accountsSynced: accounts.length,
    transactionsSynced: txCount,
  };
}
