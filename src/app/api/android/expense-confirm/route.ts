import { NextRequest, NextResponse } from 'next/server';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { authenticateAndroidDevice } from '@/lib/android/androidBridge';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

interface PendingExpenseRow {
  id: string;
  owner_key: string;
  bank_name: string;
  merchant: string;
  amount: number;
  finance_expense_id: string | null;
  status: 'pending' | 'confirmed' | 'ignored' | 'auto_recorded' | 'undone';
}

/**
 * Permite Desfazer (undo) um gasto registrado automaticamente (caso tenha sido estorno/teste),
 * ou confirmar/ignorar qualquer item antigo pendente.
 */
export async function POST(req: NextRequest) {
  const device = await authenticateAndroidDevice(req);
  if (!device) {
    const owner = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
    if (!owner.ok) {
      return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
    }
  }

  try {
    const body = (await req.json()) as {
      pendingId?: string;
      action?: 'confirm' | 'ignore' | 'undo';
    };

    const pendingId = String(body.pendingId || '').trim();
    const action = body.action;
    if (!pendingId || !action || !['confirm', 'ignore', 'undo'].includes(action)) {
      return NextResponse.json({ ok: false, error: 'pendingId e action são obrigatórios.' }, { status: 400, headers: NO_STORE });
    }

    const ownerKey = device?.owner_key || FINANCE_OWNER_KEY;
    const rows = await sbRest<PendingExpenseRow[]>(
      `android_pending_expenses?id=eq.${encodeURIComponent(pendingId)}&owner_key=eq.${encodeURIComponent(ownerKey)}&limit=1`,
    );

    const item = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
    if (!item) {
      return NextResponse.json({ ok: false, error: 'Registro não encontrado.' }, { status: 404, headers: NO_STORE });
    }

    const nowIso = new Date().toISOString();

    if (action === 'undo') {
      if (item.finance_expense_id) {
        await sbRest(
          `finance_variable_expenses?id=eq.${encodeURIComponent(item.finance_expense_id)}&owner_key=eq.${encodeURIComponent(ownerKey)}`,
          { method: 'DELETE', prefer: 'return=minimal' },
        ).catch(() => null);
      }
      await sbRest(
        `android_pending_expenses?id=eq.${encodeURIComponent(pendingId)}&owner_key=eq.${encodeURIComponent(ownerKey)}`,
        {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: { status: 'undone', resolved_at: nowIso },
        },
      );
      return NextResponse.json(
        { ok: true, status: 'undone', message: 'Gasto desfeito e removido de Finanças.' },
        { headers: NO_STORE },
      );
    }

    if (item.status !== 'pending') {
      return NextResponse.json({ ok: true, alreadyResolved: true, status: item.status }, { headers: NO_STORE });
    }

    const todayIso = nowIso.slice(0, 10);
    const refMonth = nowIso.slice(0, 7);
    let financeExpenseId: string | null = item.finance_expense_id;

    if (action === 'confirm') {
      const created = await sbRest<Array<{ id: string }>>('finance_variable_expenses', {
        method: 'POST',
        prefer: 'return=representation',
        body: {
          owner_key: ownerKey,
          name: `${item.merchant} (${item.bank_name})`.slice(0, 120),
          amount: Number(item.amount),
          committed_date: todayIso,
          reference_month: refMonth,
          category: 'variavel',
          source: 'manual',
          notes: 'Confirmado pelo Radar Android',
        },
      }).catch(() => []);
      financeExpenseId = Array.isArray(created) ? created[0]?.id || null : null;
    }

    await sbRest(
      `android_pending_expenses?id=eq.${encodeURIComponent(pendingId)}&owner_key=eq.${encodeURIComponent(ownerKey)}`,
      {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: {
          status: action === 'confirm' ? 'confirmed' : 'ignored',
          finance_expense_id: financeExpenseId,
          resolved_at: nowIso,
        },
      },
    );

    return NextResponse.json(
      {
        ok: true,
        status: action === 'confirm' ? 'confirmed' : 'ignored',
        message: action === 'confirm' ? 'Gasto confirmado em Finanças!' : 'Compra ignorada.',
      },
      { headers: NO_STORE },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao atualizar gasto' },
      { status: 500, headers: NO_STORE },
    );
  }
}
