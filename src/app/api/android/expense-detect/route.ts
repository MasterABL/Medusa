import { NextRequest, NextResponse } from 'next/server';
import { FINANCE_OWNER_KEY, loadFinanceBundle, sbRest } from '@/lib/finance/supabaseRest';
import { computeRealEquation } from '@/lib/finance/engine';
import { authenticateAndroidDevice } from '@/lib/android/androidBridge';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

/**
 * Lista compras recentes do Guardião "Quanto Me Sobra" para a aba Radar do app Android e guia Hoje.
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
 * Guardião "Quanto Me Sobra" v1.6 (Regra direta do Abimael):
 * Se a notificação do banco chegou, a compra JÁ ACONTECEU!
 * - Compras reais (isTest !== true): registra automaticamente em `finance_variable_expenses`
 *   (evitando confirmação repetitiva) e envia notificação clara com quanto ainda sobra + botão [Desfazer] caso precise reverter!
 * - Simulações do botão "Testar Compra" (isTest === true): não poluem os gastos reais do mês.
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
      isTest?: boolean;
    };

    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 500000) {
      return NextResponse.json({ ok: false, error: 'Valor inválido.' }, { status: 400, headers: NO_STORE });
    }

    const bankName = String(body.bankName || 'Banco').slice(0, 40);
    const merchant = String(body.merchant || 'Compra no cartão/Pix').slice(0, 80);
    const isTest = Boolean(body.isTest);
    const roundedAmount = Math.round(amount * 100) / 100;
    const ownerKey = device.owner_key || FINANCE_OWNER_KEY;
    const nowBrt = new Date(Date.now() - 3 * 3600 * 1000);
    const todayIso = nowBrt.toISOString().slice(0, 10);
    const currentMonth = todayIso.slice(0, 7);

    // 1. Calcula Equação Viva real antes de registrar
    const bundle = await loadFinanceBundle();
    const eqBefore = computeRealEquation(bundle, currentMonth);
    const remainingAfterPurchase = Math.round((eqBefore.saldoReal - roundedAmount) * 100) / 100;

    // 2. Se for compra real do banco, já registra automaticamente em Finanças!
    let financeExpenseId: string | null = null;
    if (!isTest) {
      const createdExp = await sbRest<Array<{ id: string }>>('finance_variable_expenses', {
        method: 'POST',
        prefer: 'return=representation',
        body: {
          owner_key: ownerKey,
          name: `${merchant} (${bankName})`.slice(0, 120),
          amount: roundedAmount,
          committed_date: todayIso,
          reference_month: currentMonth,
          category: 'variavel',
          source: 'manual',
          notes: 'Registrado automaticamente pela notificação bancária (Android v1.6)',
        },
      }).catch(() => []);
      financeExpenseId = Array.isArray(createdExp) ? createdExp[0]?.id || null : null;
    }

    // 3. Salva o histórico no Radar com referência ao lançamento (permite Desfazer em 1 toque!)
    const status = isTest ? 'pending' : 'auto_recorded';
    const inserted = await sbRest<Array<{ id: string }>>('android_pending_expenses', {
      method: 'POST',
      prefer: 'return=representation',
      body: {
        owner_key: ownerKey,
        device_id: device.id,
        bank_name: bankName,
        merchant,
        amount: roundedAmount,
        remaining_free_cash: remainingAfterPurchase,
        finance_expense_id: financeExpenseId,
        status,
        resolved_at: isTest ? null : new Date().toISOString(),
      },
    });

    const pendingId = Array.isArray(inserted) ? inserted[0]?.id || '' : '';
    const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

    const balanceLine =
      remainingAfterPurchase >= 0
        ? `Ainda sobram ${brl(remainingAfterPurchase)} livres até o dia 30.`
        : `Atenção: passa ${brl(Math.abs(remainingAfterPurchase))} do seu limite do mês.`;

    const libertyHint =
      remainingAfterPurchase < 0
        ? ' Isso aperta a folga da sua meta 2027.'
        : roundedAmount >= 100
          ? ' Meta 2027 segue no trilho, mas vale segurar extras.'
          : '';

    const prefix = isTest ? 'Simulação · ' : 'Já registrado em Finanças! ';

    return NextResponse.json(
      {
        ok: true,
        pendingId,
        autoRecorded: !isTest,
        financeExpenseId,
        bankName,
        merchant,
        amount: roundedAmount,
        remainingFreeCash: remainingAfterPurchase,
        notificationTitle: `${bankName} · ${brl(roundedAmount)} (${merchant})`,
        notificationBody: `${prefix}${balanceLine}${libertyHint}`,
      },
      { headers: NO_STORE },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao registrar Quanto Me Sobra' },
      { status: 500, headers: NO_STORE },
    );
  }
}
