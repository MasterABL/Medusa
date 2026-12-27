import { NextRequest, NextResponse } from 'next/server';
import { FINANCE_OWNER_KEY, loadFinanceBundle, sbRest } from '@/lib/finance/supabaseRest';
import { computeRealEquation } from '@/lib/finance/engine';
import { getDefaultFinanceReferenceMonth, getTodayBrtIso } from '@/lib/dateBrt';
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
 * Guardião "Quanto Me Sobra" v1.6.1 (Onda 1 — Atômico, Deduplicado e Sem Silenciamento de Erro):
 * - Compras reais aprovadas (isTest !== true):
 *   1. Deduplica notificações repetidas do mesmo banco/loja/valor em janela de 3 min;
 *   2. Grava primeiro em `finance_variable_expenses` (se falhar, aborta com 502 — nunca mente "registrado");
 *   3. Grava histórico em `android_pending_expenses` com `finance_expense_id`; se falhar, faz rollback do gasto!
 * - Simulações do botão "Testar Compra" (isTest === true): não alteram `finance_variable_expenses`.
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

    const bankName = String(body.bankName || 'Banco').trim().slice(0, 40) || 'Banco';
    const merchant = String(body.merchant || 'Compra no cartão/Pix').trim().slice(0, 80) || 'Compra no cartão/Pix';
    const isTest = Boolean(body.isTest);
    const roundedAmount = Math.round(amount * 100) / 100;
    const ownerKey = device.owner_key || FINANCE_OWNER_KEY;
    const todayIso = getTodayBrtIso();
    const referenceMonth = getDefaultFinanceReferenceMonth();
    const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

    // 1. Deduplicação cruzada em janela de 5 minutos (mesmo valor ±0,01, inclusive entre apps diferentes como Mercado Pago + Nubank/Inter)
    if (!isTest) {
      const sinceIso = new Date(Date.now() - 5 * 60_000).toISOString();
      const minAmt = Math.max(0, Math.round((roundedAmount - 0.01) * 100) / 100).toFixed(2);
      const maxAmt = (Math.round((roundedAmount + 0.01) * 100) / 100).toFixed(2);
      const recent = await sbRest<Array<{ id: string; bank_name?: string; finance_expense_id: string | null; remaining_free_cash: number | null }>>(
        `android_pending_expenses?owner_key=eq.${encodeURIComponent(ownerKey)}&amount=gte.${minAmt}&amount=lte.${maxAmt}&status=in.(auto_recorded,confirmed,pending)&detected_at=gte.${encodeURIComponent(sinceIso)}&order=detected_at.desc&limit=1`,
      );
      if (Array.isArray(recent) && recent.length > 0) {
        const dup = recent[0];
        const rem = Number(dup.remaining_free_cash ?? 0);
        return NextResponse.json(
          {
            ok: true,
            deduplicated: true,
            pendingId: dup.id,
            autoRecorded: true,
            financeExpenseId: dup.finance_expense_id,
            bankName,
            merchant,
            amount: roundedAmount,
            remainingFreeCash: rem,
            notificationTitle: `${bankName} · ${brl(roundedAmount)} (${merchant})`,
            notificationBody: `Compra já registrada há pouco. Restam ${brl(rem)} livres no mês.`,
          },
          { headers: NO_STORE },
        );
      }
    }

    // 2. Calcula Equação Viva real antes de registrar (usando o mesmo mês-referência da guia Finanças)
    const bundle = await loadFinanceBundle();
    const eqBefore = computeRealEquation(bundle, referenceMonth);
    const remainingAfterPurchase = Math.round((eqBefore.saldoReal - roundedAmount) * 100) / 100;

    // 3. Compra real: grava em Finanças sem engolir erro!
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
          reference_month: referenceMonth,
          category: 'variavel',
          source: 'manual',
          notes: 'Registrado automaticamente pela notificação bancária (Android v1.6.1)',
        },
      });
      financeExpenseId = Array.isArray(createdExp) ? createdExp[0]?.id || null : null;
      if (!financeExpenseId) {
        return NextResponse.json(
          { ok: false, error: 'Não foi possível confirmar o lançamento em Finanças.' },
          { status: 502, headers: NO_STORE },
        );
      }
    }

    // 4. Salva histórico no Radar (se falhar após criar despesa, desfaz a despesa para manter consistência!)
    const status = isTest ? 'pending' : 'auto_recorded';
    let pendingId = '';
    try {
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
      pendingId = Array.isArray(inserted) ? inserted[0]?.id || '' : '';
      if (!pendingId) throw new Error('Falha ao gravar histórico no Radar.');
    } catch (historyErr) {
      if (financeExpenseId) {
        await sbRest(
          `finance_variable_expenses?id=eq.${encodeURIComponent(financeExpenseId)}&owner_key=eq.${encodeURIComponent(ownerKey)}`,
          { method: 'DELETE', prefer: 'return=minimal' },
        ).catch(() => null);
      }
      throw historyErr;
    }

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

    const prefix = isTest ? 'Simulação · ' : 'Registrado em Finanças! ';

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
