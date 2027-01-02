// Server-side Pluggy sync engine -> persists connections, accounts, and cursor-paginated transactions in Supabase.
// Zero itemIds or banking data ever stored in localStorage.

import {
  getPluggyAccounts,
  getPluggyCreditCardBills,
  getPluggyItem,
  getPluggyTransactionsCursor,
  PLUGGY_CLIENT_USER_ID,
  triggerPluggyItemRefresh,
} from './pluggyClient';
import { getTodayBrtIso } from '@/lib/dateBrt';
import { processPluggyTransactionPages } from './pluggyTransactionPages';
import { FINANCE_OWNER_KEY, sbRest } from './supabaseRest';
import type { FinanceCreditCard, FinanceInvoice, FinancePluggyConnection } from './types';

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
  failedAccounts?: number;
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
  let failedAccounts = 0;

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

    // Sync official credit card bills (dueDate, billClosingDate, totalAmount) into finance_credit_cards & finance_invoices
    const creditAccs = accounts.filter((a) => a.type === 'CREDIT');
    if (creditAccs.length > 0) {
      const connLow = String(item.connector?.name || '').toLowerCase();
      const matchedSlug = connLow.includes('inter')
        ? 'inter'
        : connLow.includes('nubank') || connLow.includes('nu ')
          ? 'nubank'
          : connLow.includes('picpay')
            ? 'picpay'
            : null;

      if (matchedSlug) {
        try {
          const cards = await sbRest<FinanceCreditCard[]>(
            `finance_credit_cards?owner_key=eq.${FINANCE_OWNER_KEY}&slug=eq.${matchedSlug}&limit=1`,
          );
          const card = cards?.[0];
          const primaryCredit = creditAccs[0];
          if (card && primaryCredit) {
            const closeDay = primaryCredit.creditData?.balanceCloseDate
              ? Number(String(primaryCredit.creditData.balanceCloseDate).slice(8, 10)) || card.closing_day
              : card.closing_day;
            const dueDay = primaryCredit.creditData?.balanceDueDate
              ? Number(String(primaryCredit.creditData.balanceDueDate).slice(8, 10)) || card.due_day
              : card.due_day;
            const realLimit = Number(primaryCredit.creditData?.creditLimit) || card.credit_limit;

            await sbRest(`finance_credit_cards?id=eq.${card.id}&owner_key=eq.${FINANCE_OWNER_KEY}`, {
              method: 'PATCH',
              prefer: 'return=minimal',
              body: {
                closing_day: Math.max(1, Math.min(31, closeDay)),
                due_day: Math.max(1, Math.min(31, dueDay)),
                credit_limit: realLimit,
                updated_at: nowIso,
              },
            });

            const bills = await getPluggyCreditCardBills(primaryCredit.id);
            if (bills.length > 0) {
              const existingInvs = await sbRest<Array<FinanceInvoice & { is_manual_override?: boolean }>>(
                `finance_invoices?owner_key=eq.${FINANCE_OWNER_KEY}&card_id=eq.${card.id}`,
              );
              const existingByYm = new Map((existingInvs || []).map((inv) => [inv.reference_month, inv]));

              // Descobre o vencimento mais recente já quitado no cartão (no Pluggy ou no banco)
              // para nunca ressuscitar faturas históricas antigas (ou zeradas) como "em aberto".
              let newestPaidDueDate = '';
              for (const inv of existingInvs || []) {
                if (inv.status === 'paga' && inv.due_date && inv.due_date > newestPaidDueDate) {
                  newestPaidDueDate = inv.due_date;
                }
              }
              for (const b of bills) {
                const bDue = String(b.dueDate || '').slice(0, 10);
                const bAmt = Math.max(0, Number(b.totalAmount) || 0);
                const bPaid = Array.isArray(b.payments)
                  ? b.payments.reduce((s, p) => s + (Number(p?.amount) || 0), 0)
                  : 0;
                if (bAmt > 0 && bPaid >= bAmt * 0.98 && bDue > newestPaidDueDate) {
                  newestPaidDueDate = bDue;
                }
              }

              for (const bill of bills.slice(0, 6)) {
                const dueDate = String(bill.dueDate || '').slice(0, 10);
                if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) continue;
                const refMonth = dueDate.slice(0, 7);
                const existing = existingByYm.get(refMonth);
                // Respeita overrides manuais e nunca regride fatura já marcada como paga
                if (existing?.is_manual_override || existing?.status === 'paga') continue;

                const closingDate = bill.billClosingDate ? String(bill.billClosingDate).slice(0, 10) : null;
                const totalPaid = Array.isArray(bill.payments)
                  ? bill.payments.reduce((s, p) => s + (Number(p?.amount) || 0), 0)
                  : 0;
                const billAmt = Math.max(0, Number(bill.totalAmount) || 0);
                const olderThanPaidCycle = Boolean(newestPaidDueDate && dueDate < newestPaidDueDate);
                const isPaid = billAmt <= 0 || totalPaid >= billAmt * 0.98 || olderThanPaidCycle;
                const isClosed = closingDate ? closingDate <= getTodayBrtIso() : false;
                const status = isPaid ? 'paga' : isClosed ? 'fechada' : 'aberta';

                await sbRest('finance_invoices?on_conflict=card_id,reference_month', {
                  method: 'POST',
                  prefer: 'resolution=merge-duplicates,return=minimal',
                  body: {
                    owner_key: FINANCE_OWNER_KEY,
                    card_id: card.id,
                    reference_month: refMonth,
                    amount: billAmt,
                    closing_date: closingDate,
                    due_date: dueDate,
                    status,
                    pluggy_bill_id: bill.id,
                    updated_at: nowIso,
                  },
                });
              }
            }
          }
        } catch {
          // Non-blocking: bills product may not be enabled for every connector
        }
      }
    }

    // Fetch latest cursor-paginated transactions (last 60 days) via GET /v2/transactions
    const sixtyDaysAgo = getTodayBrtIso(new Date(Date.now() - 60 * 86400 * 1000));
    for (const acc of accounts) {
      try {
        txCount += await processPluggyTransactionPages(
          (cursor) => getPluggyTransactionsCursor(acc.id, { from: sixtyDaysAgo, cursor }),
          async (batch) => {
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
          },
        );
      } catch {
        failedAccounts++;
      }
    }
  }

  return {
    ok: failedAccounts === 0,
    ...(failedAccounts ? { error: 'Sincronização de transações incompleta. Tente novamente.', failedAccounts } : {}),
    connection: savedConns?.[0],
    accountsSynced: accounts.length,
    transactionsSynced: txCount,
  };
}
