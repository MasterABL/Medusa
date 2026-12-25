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
  status: 'pending' | 'confirmed' | 'ignored';
}

/**
 * Confirma ou ignora uma compra detectada pelo Guardião "Quanto Me Sobra"
 * (acionado pelo botão [Confirmar gasto ✓] ou [Ignorar] na notificação do celular/relógio).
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
      action?: 'confirm' | 'ignore';
    };

    const pendingId = String(body.pendingId || '').trim();
    const action = body.action;
    if (!pendingId || !action || !['confirm', 'ignore'].includes(action)) {
      return NextResponse.json({ ok: false, error: 'pendingId e action são obrigatórios.' }, { status: 400, headers: NO_STORE });
    }

    const ownerKey = device?.owner_key || FINANCE_OWNER_KEY;
    const rows = await sbRest<PendingExpenseRow[]>(
      `android_pending_expenses?id=eq.${encodeURIComponent(pendingId)}&owner_key=eq.${encodeURIComponent(ownerKey)}&limit=1`,
    );

    const item = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
    if (!item) {
      return NextResponse.json({ ok: false, error: 'Compra pendente não encontrada.' }, { status: 404, headers: NO_STORE });
    }

    if (item.status !== 'pending') {
      return NextResponse.json({ ok: true, alreadyResolved: true, status: item.status }, { headers: NO_STORE });
    }

    const nowIso = new Date().toISOString();
    const todayIso = nowIso.slice(0, 10);
    const refMonth = nowIso.slice(0, 7);

    if (action === 'confirm') {
      await sbRest('finance_variable_expenses', {
        method: 'POST',
        prefer: 'return=minimal',
        body: {
          owner_key: ownerKey,
          name: `${item.merchant} (${item.bank_name})`.slice(0, 120),
          amount: Number(item.amount),
          committed_date: todayIso,
          reference_month: refMonth,
          category: 'variavel',
          source: 'manual',
          notes: 'Confirmado em 1 toque pelo Guardião Android v1.3',
        },
      });
    }

    await sbRest(
      `android_pending_expenses?id=eq.${encodeURIComponent(pendingId)}&owner_key=eq.${encodeURIComponent(ownerKey)}`,
      {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: {
          status: action === 'confirm' ? 'confirmed' : 'ignored',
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
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao confirmar gasto' },
      { status: 500, headers: NO_STORE },
    );
  }
}
