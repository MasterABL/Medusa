import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';
import { FINANCE_OWNER_KEY, loadFinanceBundle, sbRest } from '@/lib/finance/supabaseRest';
import { parseBrazilianMoney } from '@/lib/finance/engine';
import { getTodayBrtIso } from '@/lib/dateBrt';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' };
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'finance_upload_confirm',
    windowSeconds: 60,
    maxHits: 20,
    failClosed: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: rl.error },
      { status: rl.status, headers: { ...NO_STORE, 'Retry-After': String(rl.retryAfter) } },
    );
  }

  let body: {
    uploadId?: string;
    action?: 'confirm' | 'discard';
    operation?: 'create_invoice' | 'update_invoice' | 'create_variable' | 'update_fixed';
    targetId?: string | null;
    cardId?: string | null;
    referenceMonth?: string | null;
    dueDate?: string | null;
    title?: string;
    amount?: number | string;
    invoiceStatus?: 'aberta' | 'fechada' | 'paga';
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'JSON inválido.' }, { status: 400, headers: NO_STORE });
  }

  const uploadId = String(body.uploadId || '').trim();
  const qOwner = `owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}`;

  if (body.action === 'discard') {
    if (UUID_RE.test(uploadId)) {
      await sbRest(`finance_document_uploads?id=eq.${uploadId}&${qOwner}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: { status: 'discarded', updated_at: new Date().toISOString() },
      });
    }
    return NextResponse.json({ ok: true, discarded: true }, { status: 200, headers: NO_STORE });
  }

  const amount = parseBrazilianMoney(body.amount);
  if (amount === null || amount <= 0) {
    return NextResponse.json({ ok: false, error: 'Informe um valor válido (> 0) antes de confirmar.' }, { status: 400, headers: NO_STORE });
  }

  const operation = body.operation || 'create_variable';
  const safeTitle = String(body.title || 'Lançamento de fatura/comprovante').trim().slice(0, 120);
  const safeDueDate =
    typeof body.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)
      ? body.dueDate
      : getTodayBrtIso();
  const safeRefMonth =
    typeof body.referenceMonth === 'string' && /^\d{4}-\d{2}$/.test(body.referenceMonth)
      ? body.referenceMonth
      : safeDueDate.slice(0, 7);

  try {
    // Trava otimista de idempotência contra clique duplo no mesmo uploadId
    if (UUID_RE.test(uploadId)) {
      const locked = await sbRest<Array<{ id: string }>>(
        `finance_document_uploads?id=eq.${uploadId}&${qOwner}&status=neq.confirmed`,
        {
          method: 'PATCH',
          prefer: 'return=representation',
          body: {
            status: 'confirmed',
            confirmed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        },
      );
      if (!Array.isArray(locked) || locked.length === 0) {
        const bundle = await loadFinanceBundle();
        return NextResponse.json(
          { ok: true, alreadyConfirmed: true, confirmed: true, bundle },
          { status: 200, headers: NO_STORE },
        );
      }
    }
    if ((operation === 'update_invoice' || operation === 'create_invoice') && body.cardId && UUID_RE.test(body.cardId)) {
      const status = body.invoiceStatus && ['aberta', 'fechada', 'paga'].includes(body.invoiceStatus)
        ? body.invoiceStatus
        : 'fechada';
      await sbRest('finance_invoices?on_conflict=card_id,reference_month', {
        method: 'POST',
        prefer: 'resolution=merge-duplicates,return=minimal',
        body: {
          owner_key: FINANCE_OWNER_KEY,
          card_id: body.cardId,
          reference_month: safeRefMonth,
          amount,
          due_date: safeDueDate,
          status,
          paid_at: status === 'paga' ? new Date().toISOString() : null,
          notes: `Confirmado via upload IA (${safeTitle})`,
          updated_at: new Date().toISOString(),
        },
      });
    } else if (operation === 'update_fixed' && body.targetId && UUID_RE.test(body.targetId)) {
      const dueDay = Number(safeDueDate.slice(8, 10)) || 10;
      await sbRest(`finance_fixed_bills?id=eq.${body.targetId}&${qOwner}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: {
          amount,
          due_day: Math.max(1, Math.min(31, dueDay)),
          updated_at: new Date().toISOString(),
        },
      });
    } else {
      await sbRest('finance_variable_expenses', {
        method: 'POST',
        prefer: 'return=minimal',
        body: {
          owner_key: FINANCE_OWNER_KEY,
          name: safeTitle,
          amount,
          committed_date: safeDueDate,
          reference_month: safeRefMonth,
          category: 'comprovante',
          source: 'ai_upload',
          notes: 'Confirmado após revisão humana de upload IA',
        },
      });
    }

    const bundle = await loadFinanceBundle();
    return NextResponse.json({ ok: true, confirmed: true, bundle }, { status: 200, headers: NO_STORE });
  } catch (err) {
    // Reverte lock do upload se a gravação falhar
    if (UUID_RE.test(uploadId)) {
      await sbRest(`finance_document_uploads?id=eq.${uploadId}&${qOwner}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: { status: 'preview_ready', confirmed_at: null, updated_at: new Date().toISOString() },
      }).catch(() => null);
    }
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao confirmar gravação.' },
      { status: 500, headers: NO_STORE },
    );
  }
}
