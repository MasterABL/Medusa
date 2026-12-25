import { NextRequest, NextResponse } from 'next/server';
import { FINANCE_OWNER_KEY, loadFinanceBundle, sbRest } from '@/lib/finance/supabaseRest';
import { computeRealEquation } from '@/lib/finance/engine';
import { authenticateAndroidDevice } from '@/lib/android/androidBridge';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

/**
 * Lista compras recentes do Guardião "Quanto Me Sobra" para a aba Radar do app Android.
 */
export async function GET(req: NextRequest) {
  const device = await authenticateAndroidDevice(req);
  if (!device) {
    const owner = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
    if (!owner.ok) {
      return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
    }
  }

  const ownerKey = device?.owner_key || FINANCE_OWNER_KEY;
  const rows = await sbRest<Array<Record<string, unknown>>>(
    `android_pending_expenses?owner_key=eq.${encodeURIComponent(ownerKey)}&order=detected_at.desc&limit=20`,
  ).catch(() => []);

  return NextResponse.json({ ok: true, items: Array.isArray(rows) ? rows : [] }, { headers: NO_STORE });
}

/**
 * Guardião "Quanto Me Sobra" em Tempo Real (Consenso das 4 IAs · v1.3):
 * Recebe uma compra detectada localmente no celular (Inter / Nubank / PicPay),
 * cruza com a Equação Viva real do mês no Supabase e calcula quanto ainda sobra livre até o dia 30.
 * NUNCA altera o saldo sem confirmação explícita do Abimael!
 */
export async function POST(req: NextRequest) {
  const device = await authenticateAndroidDevice(req);
  if (!device) {
    return NextResponse.json({ ok: false, error: 'Token Android inválido ou revogado.' }, { status: 401, headers: NO_STORE });
  }

  try {
    const body = (await req.json()) as {
      bankName?: string;
      merchant?: string;
      amount?: number;
    };

    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 500000) {
      return NextResponse.json({ ok: false, error: 'Valor inválido.' }, { status: 400, headers: NO_STORE });
    }

    const bankName = String(body.bankName || 'Banco').slice(0, 40);
    const merchant = String(body.merchant || 'Compra no cartão/Pix').slice(0, 80);
    const currentMonth = new Date().toISOString().slice(0, 7);

    // Calcula Equação Viva real do mês atual para saber exatamente quanto ainda sobra
    const bundle = await loadFinanceBundle();
    const eq = computeRealEquation(bundle, currentMonth);
    const remainingAfterPurchase = Math.round((eq.saldoReal - amount) * 100) / 100;

    const inserted = await sbRest<Array<{ id: string }>>('android_pending_expenses', {
      method: 'POST',
      prefer: 'return=representation',
      body: {
        owner_key: device.owner_key || FINANCE_OWNER_KEY,
        device_id: device.id,
        bank_name: bankName,
        merchant,
        amount: Math.round(amount * 100) / 100,
        remaining_free_cash: remainingAfterPurchase,
        status: 'pending',
      },
    });

    const pendingId = Array.isArray(inserted) ? inserted[0]?.id || '' : '';
    const brl = (v: number) =>
      v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

    const balanceLine =
      remainingAfterPurchase >= 0
        ? `Ainda sobram ${brl(remainingAfterPurchase)} livres no mês.`
        : `Atenção: passa ${brl(Math.abs(remainingAfterPurchase))} do planejado no mês.`;

    return NextResponse.json(
      {
        ok: true,
        pendingId,
        bankName,
        merchant,
        amount,
        remainingFreeCash: remainingAfterPurchase,
        notificationTitle: `${bankName} · ${brl(amount)} (${merchant})`,
        notificationBody: `${balanceLine} Confirmar gasto?`,
      },
      { headers: NO_STORE },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao calcular Quanto Me Sobra' },
      { status: 500, headers: NO_STORE },
    );
  }
}
