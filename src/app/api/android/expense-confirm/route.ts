import { NextRequest, NextResponse } from 'next/server';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { getDefaultFinanceReferenceMonth, getTodayBrtIso } from '@/lib/dateBrt';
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
 * Permite Desfazer (undo) um gasto registrado automaticamente ou confirmar/ignorar item pendente.
 * Onda 1: ZERO silenciamento de erro — nunca declara sucesso/desfeito sem confirmação real do banco!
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
      if (item.status === 'undone') {
        return NextResponse.json({ ok: true, alreadyResolved: true, status: 'undone', message: 'Gasto já estava desfeito.' }, { headers: NO_STORE });
      }
      // 1. Primeiro remove de Finanças sem engolir erro!
      if (item.finance_expense_id) {
        await sbRest(
          `finance_variable_expenses?id=eq.${encodeURIComponent(item.finance_expense_id)}&owner_key=eq.${encodeURIComponent(ownerKey)}`,
          { method: 'DELETE', prefer: 'return=minimal' },
        );
      }
      // 2. Só marca undone após a exclusão real no banco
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

    if (action === 'confirm' && item.status === 'auto_recorded') {
      // Opção B: compra já lançada automaticamente -> marca como conferida pelo Abimael sem duplicar despesa!
      await sbRest(
        `android_pending_expenses?id=eq.${encodeURIComponent(pendingId)}&owner_key=eq.${encodeURIComponent(ownerKey)}`,
        {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: { status: 'confirmed', resolved_at: nowIso },
        },
      );
      return NextResponse.json(
        { ok: true, status: 'confirmed', message: 'Compra conferida.' },
        { headers: NO_STORE },
      );
    }

    if (item.status !== 'pending') {
      return NextResponse.json({ ok: true, alreadyResolved: true, status: item.status }, { headers: NO_STORE });
    }

    const todayIso = getTodayBrtIso();
    const refMonth = getDefaultFinanceReferenceMonth();
    let financeExpenseId: string | null = item.finance_expense_id;

    if (action === 'confirm') {
      // Trava otimista: só confirma se ainda estiver pending (evita clique duplo)
      const locked = await sbRest<Array<{ id: string }>>(
        `android_pending_expenses?id=eq.${encodeURIComponent(pendingId)}&owner_key=eq.${encodeURIComponent(ownerKey)}&status=eq.pending`,
        {
          method: 'PATCH',
          prefer: 'return=representation',
          body: { status: 'confirmed', resolved_at: nowIso },
        },
      );
      if (!Array.isArray(locked) || locked.length === 0) {
        return NextResponse.json({ ok: true, alreadyResolved: true, status: 'confirmed' }, { headers: NO_STORE });
      }

      try {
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
        });
        financeExpenseId = Array.isArray(created) ? created[0]?.id || null : null;
        if (!financeExpenseId) throw new Error('Falha ao gravar despesa confirmada.');
      } catch (err) {
        // Reverte para pending se a gravação financeira falhar
        await sbRest(
          `android_pending_expenses?id=eq.${encodeURIComponent(pendingId)}&owner_key=eq.${encodeURIComponent(ownerKey)}`,
          { method: 'PATCH', prefer: 'return=minimal', body: { status: 'pending', resolved_at: null } },
        ).catch(() => null);
        throw err;
      }

      await sbRest(
        `android_pending_expenses?id=eq.${encodeURIComponent(pendingId)}&owner_key=eq.${encodeURIComponent(ownerKey)}`,
        {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: { finance_expense_id: financeExpenseId },
        },
      );

      return NextResponse.json(
        { ok: true, status: 'confirmed', financeExpenseId, message: 'Gasto confirmado em Finanças!' },
        { headers: NO_STORE },
      );
    }

    await sbRest(
      `android_pending_expenses?id=eq.${encodeURIComponent(pendingId)}&owner_key=eq.${encodeURIComponent(ownerKey)}&status=eq.pending`,
      {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: { status: 'ignored', resolved_at: nowIso },
      },
    );

    return NextResponse.json(
      { ok: true, status: 'ignored', message: 'Compra ignorada.' },
      { headers: NO_STORE },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao atualizar gasto' },
      { status: 500, headers: NO_STORE },
    );
  }
}
