import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';
import { FINANCE_OWNER_KEY, loadFinanceBundle, sbRest } from '@/lib/finance/supabaseRest';
import { getTodayBrtIso } from '@/lib/dateBrt';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' };
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function safeMoney(v: unknown, fallback = 0): number {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.round(n * 100) / 100;
}

function safeDay(v: unknown, fallback = 10): number {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(1, Math.min(31, n));
}

function safeStr(v: unknown, maxLen = 160): string {
  return String(v ?? '').trim().slice(0, maxLen);
}

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'finance_get',
    windowSeconds: 60,
    maxHits: 60,
    failClosed: false,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: rl.error },
      { status: 429, headers: { ...NO_STORE, 'Retry-After': String(rl.retryAfter) } },
    );
  }

  try {
    const bundle = await loadFinanceBundle();
    return NextResponse.json({ ok: true, bundle }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao carregar dados financeiros.' },
      { status: 500, headers: NO_STORE },
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'finance_write',
    windowSeconds: 60,
    maxHits: 60,
    failClosed: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: rl.error },
      { status: rl.status, headers: { ...NO_STORE, 'Retry-After': String(rl.retryAfter) } },
    );
  }

  let body: { entity?: string; data?: Record<string, unknown> };
  try {
    body = (await req.json()) as { entity?: string; data?: Record<string, unknown> };
  } catch {
    return NextResponse.json({ ok: false, error: 'JSON inválido.' }, { status: 400, headers: NO_STORE });
  }

  const entity = String(body.entity || '').trim();
  const data = body.data || {};

  try {
    switch (entity) {
      case 'extra_income': {
        const name = safeStr(data.name, 120);
        const amount = safeMoney(data.amount, -1);
        if (!name || amount < 0) {
          return NextResponse.json({ ok: false, error: 'Nome e valor válido obrigatórios.' }, { status: 400, headers: NO_STORE });
        }
        const receivedDate = /^\d{4}-\d{2}-\d{2}$/.test(String(data.received_date || ''))
          ? String(data.received_date)
          : getTodayBrtIso();
        const refMonth = /^\d{4}-\d{2}$/.test(String(data.reference_month || ''))
          ? String(data.reference_month)
          : receivedDate.slice(0, 7);

        await sbRest('finance_extra_incomes', {
          method: 'POST',
          prefer: 'return=minimal',
          body: {
            owner_key: FINANCE_OWNER_KEY,
            name,
            amount,
            received_date: receivedDate,
            reference_month: refMonth,
            category: safeStr(data.category || 'extra', 32) || 'extra',
            notes: safeStr(data.notes, 240),
          },
        });
        break;
      }

      case 'fixed': {
        const name = safeStr(data.name, 100);
        if (!name) return NextResponse.json({ ok: false, error: 'Nome obrigatório.' }, { status: 400, headers: NO_STORE });
        await sbRest('finance_fixed_bills', {
          method: 'POST',
          prefer: 'return=minimal',
          body: {
            owner_key: FINANCE_OWNER_KEY,
            name,
            amount: safeMoney(data.amount, 0),
            due_day: safeDay(data.due_day, 10),
            category: safeStr(data.category || 'essencial', 32) || 'essencial',
            is_active: data.is_active !== false,
            notes: safeStr(data.notes, 240),
          },
        });
        break;
      }

      case 'variable': {
        const name = safeStr(data.name, 120);
        const amount = safeMoney(data.amount, -1);
        if (!name || amount < 0) {
          return NextResponse.json({ ok: false, error: 'Nome e valor válido obrigatórios.' }, { status: 400, headers: NO_STORE });
        }
        const committedDate = /^\d{4}-\d{2}-\d{2}$/.test(String(data.committed_date || ''))
          ? String(data.committed_date)
          : getTodayBrtIso();
        const refMonth = /^\d{4}-\d{2}$/.test(String(data.reference_month || ''))
          ? String(data.reference_month)
          : committedDate.slice(0, 7);

        await sbRest('finance_variable_expenses', {
          method: 'POST',
          prefer: 'return=minimal',
          body: {
            owner_key: FINANCE_OWNER_KEY,
            name,
            amount,
            committed_date: committedDate,
            reference_month: refMonth,
            category: safeStr(data.category || 'geral', 32) || 'geral',
            source: 'manual',
            notes: safeStr(data.notes, 240),
          },
        });
        break;
      }

      case 'card': {
        const name = safeStr(data.name, 60);
        if (!name) return NextResponse.json({ ok: false, error: 'Nome do cartão obrigatório.' }, { status: 400, headers: NO_STORE });
        const slug =
          safeStr(data.slug, 40)
            .toLowerCase()
            .replace(/[^a-z0-9-]+/g, '-') ||
          `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}-${Date.now().toString(36).slice(-4)}`;

        await sbRest('finance_credit_cards', {
          method: 'POST',
          prefer: 'return=minimal',
          body: {
            owner_key: FINANCE_OWNER_KEY,
            slug,
            name,
            brand_color: /^#[0-9a-f]{6}$/i.test(String(data.brand_color || '')) ? String(data.brand_color) : '#71DBD2',
            closing_day: safeDay(data.closing_day, 18),
            due_day: safeDay(data.due_day, 25),
            credit_limit: safeMoney(data.credit_limit, 1000),
            is_active: true,
          },
        });
        break;
      }

      case 'invoice': {
        const cardId = String(data.card_id || '');
        const refMonth = String(data.reference_month || '');
        if (!UUID_RE.test(cardId) || !/^\d{4}-\d{2}$/.test(refMonth)) {
          return NextResponse.json({ ok: false, error: 'card_id e reference_month (YYYY-MM) obrigatórios.' }, { status: 400, headers: NO_STORE });
        }
        const status = ['aberta', 'fechada', 'paga'].includes(String(data.status))
          ? String(data.status)
          : 'aberta';
        await sbRest('finance_invoices?on_conflict=card_id,reference_month', {
          method: 'POST',
          prefer: 'resolution=merge-duplicates,return=minimal',
          body: {
            owner_key: FINANCE_OWNER_KEY,
            card_id: cardId,
            reference_month: refMonth,
            amount: safeMoney(data.amount, 0),
            closing_date: /^\d{4}-\d{2}-\d{2}$/.test(String(data.closing_date || '')) ? String(data.closing_date) : null,
            due_date: /^\d{4}-\d{2}-\d{2}$/.test(String(data.due_date || '')) ? String(data.due_date) : null,
            status,
            paid_at: status === 'paga' ? new Date().toISOString() : null,
            is_manual_override: true,
            notes: safeStr(data.notes, 240),
            updated_at: new Date().toISOString(),
          },
        });
        break;
      }

      case 'debt': {
        const name = safeStr(data.name, 100);
        if (!name) return NextResponse.json({ ok: false, error: 'Nome da dívida obrigatório.' }, { status: 400, headers: NO_STORE });
        const totalInst = Math.max(1, Math.round(Number(data.total_installments) || 1));
        const paidInst = Math.max(0, Math.min(totalInst, Math.round(Number(data.paid_installments) || 0)));
        await sbRest('finance_debts', {
          method: 'POST',
          prefer: 'return=minimal',
          body: {
            owner_key: FINANCE_OWNER_KEY,
            name,
            total_amount: safeMoney(data.total_amount, 0),
            monthly_installment: safeMoney(data.monthly_installment, 0),
            total_installments: totalInst,
            paid_installments: paidInst,
            due_day: safeDay(data.due_day, 15),
            is_paid_off: paidInst >= totalInst || Boolean(data.is_paid_off),
            notes: safeStr(data.notes, 240),
          },
        });
        break;
      }

      case 'goal': {
        const name = safeStr(data.name, 100);
        if (!name) return NextResponse.json({ ok: false, error: 'Nome da meta obrigatório.' }, { status: 400, headers: NO_STORE });
        await sbRest('finance_goals', {
          method: 'POST',
          prefer: 'return=minimal',
          body: {
            owner_key: FINANCE_OWNER_KEY,
            name,
            target_amount: safeMoney(data.target_amount, 0),
            current_amount: safeMoney(data.current_amount, 0),
            target_date: /^\d{4}-\d{2}-\d{2}$/.test(String(data.target_date || '')) ? String(data.target_date) : null,
            is_completed: Boolean(data.is_completed),
            notes: safeStr(data.notes, 240),
          },
        });
        break;
      }

      default:
        return NextResponse.json({ ok: false, error: `Entidade inválida: ${entity}` }, { status: 400, headers: NO_STORE });
    }

    const bundle = await loadFinanceBundle();
    return NextResponse.json({ ok: true, bundle }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao criar registro.' },
      { status: 500, headers: NO_STORE },
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'finance_write',
    windowSeconds: 60,
    maxHits: 80,
    failClosed: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: rl.error },
      { status: rl.status, headers: { ...NO_STORE, 'Retry-After': String(rl.retryAfter) } },
    );
  }

  let body: { entity?: string; id?: string; data?: Record<string, unknown> };
  try {
    body = (await req.json()) as { entity?: string; id?: string; data?: Record<string, unknown> };
  } catch {
    return NextResponse.json({ ok: false, error: 'JSON inválido.' }, { status: 400, headers: NO_STORE });
  }

  const entity = String(body.entity || '').trim();
  const id = String(body.id || '').trim();
  const data = body.data || {};
  const qOwner = `owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}`;

  try {
    if (entity === 'settings') {
      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (data.current_balance !== undefined) patch.current_balance = safeMoney(data.current_balance, 0);
      if (data.salary_day_15 !== undefined) patch.salary_day_15 = safeMoney(data.salary_day_15, 0);
      if (data.salary_day_30 !== undefined) patch.salary_day_30 = safeMoney(data.salary_day_30, 0);
      if (data.payday_1 !== undefined) patch.payday_1 = safeDay(data.payday_1, 15);
      if (data.payday_2 !== undefined) patch.payday_2 = safeDay(data.payday_2, 30);
      if (typeof data.include_current_balance_in_equation === 'boolean') {
        patch.include_current_balance_in_equation = data.include_current_balance_in_equation;
      }
      if (typeof data.balance_anchor_month === 'string' && /^\d{4}-\d{2}$/.test(data.balance_anchor_month)) {
        patch.balance_anchor_month = data.balance_anchor_month;
      }
      if (typeof data.balance_purpose === 'string') {
        patch.balance_purpose = safeStr(data.balance_purpose, 120);
      }
      if (data.va_amount !== undefined) patch.va_amount = safeMoney(data.va_amount, 0);
      if (typeof data.va_pass_through_mother === 'boolean') {
        patch.va_pass_through_mother = data.va_pass_through_mother;
      }
      if (data.monthly_premium_amount !== undefined) {
        patch.monthly_premium_amount = safeMoney(data.monthly_premium_amount, 0);
      }
      if (data.plan_2027_monthly_commitment !== undefined) {
        patch.plan_2027_monthly_commitment = safeMoney(data.plan_2027_monthly_commitment, 0);
      }
      if (typeof data.plan_2027_start_month === 'string' && /^\d{4}-\d{2}$/.test(data.plan_2027_start_month)) {
        patch.plan_2027_start_month = data.plan_2027_start_month;
      }
      if (typeof data.smartfit_status === 'string') patch.smartfit_status = safeStr(data.smartfit_status, 40);
      if (typeof data.tim_status === 'string') patch.tim_status = safeStr(data.tim_status, 40);
      if (typeof data.tim_notes === 'string') patch.tim_notes = safeStr(data.tim_notes, 300);
      if (typeof data.clt_confirmed === 'boolean') patch.clt_confirmed = data.clt_confirmed;

      await sbRest(`finance_settings?${qOwner}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: patch,
      });
    } else {
      if (!UUID_RE.test(id)) {
        return NextResponse.json({ ok: false, error: 'ID inválido.' }, { status: 400, headers: NO_STORE });
      }
      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };

      if (entity === 'extra_income') {
        if (data.name !== undefined) patch.name = safeStr(data.name, 120);
        if (data.amount !== undefined) patch.amount = safeMoney(data.amount, 0);
        if (typeof data.received_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.received_date)) {
          patch.received_date = data.received_date;
          patch.reference_month = data.received_date.slice(0, 7);
        }
        if (data.category !== undefined) patch.category = safeStr(data.category, 32);
        if (data.notes !== undefined) patch.notes = safeStr(data.notes, 240);
        await sbRest(`finance_extra_incomes?id=eq.${id}&${qOwner}`, { method: 'PATCH', prefer: 'return=minimal', body: patch });
      } else if (entity === 'fixed') {
        if (data.name !== undefined) patch.name = safeStr(data.name, 100);
        if (data.amount !== undefined) patch.amount = safeMoney(data.amount, 0);
        if (data.due_day !== undefined) patch.due_day = safeDay(data.due_day, 10);
        if (data.category !== undefined) patch.category = safeStr(data.category, 32);
        if (typeof data.is_active === 'boolean') patch.is_active = data.is_active;
        if (data.notes !== undefined) patch.notes = safeStr(data.notes, 240);
        await sbRest(`finance_fixed_bills?id=eq.${id}&${qOwner}`, { method: 'PATCH', prefer: 'return=minimal', body: patch });
      } else if (entity === 'variable') {
        if (data.name !== undefined) patch.name = safeStr(data.name, 120);
        if (data.amount !== undefined) patch.amount = safeMoney(data.amount, 0);
        if (typeof data.committed_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.committed_date)) {
          patch.committed_date = data.committed_date;
          patch.reference_month = data.committed_date.slice(0, 7);
        }
        if (data.category !== undefined) patch.category = safeStr(data.category, 32);
        if (data.notes !== undefined) patch.notes = safeStr(data.notes, 240);
        await sbRest(`finance_variable_expenses?id=eq.${id}&${qOwner}`, { method: 'PATCH', prefer: 'return=minimal', body: patch });
      } else if (entity === 'card') {
        if (data.name !== undefined) patch.name = safeStr(data.name, 60);
        if (data.brand_color !== undefined && /^#[0-9a-f]{6}$/i.test(String(data.brand_color))) {
          patch.brand_color = String(data.brand_color);
        }
        if (data.closing_day !== undefined) patch.closing_day = safeDay(data.closing_day, 18);
        if (data.due_day !== undefined) patch.due_day = safeDay(data.due_day, 25);
        if (data.credit_limit !== undefined) patch.credit_limit = safeMoney(data.credit_limit, 0);
        if (typeof data.is_active === 'boolean') patch.is_active = data.is_active;
        await sbRest(`finance_credit_cards?id=eq.${id}&${qOwner}`, { method: 'PATCH', prefer: 'return=minimal', body: patch });
      } else if (entity === 'invoice') {
        if (data.amount !== undefined) patch.amount = safeMoney(data.amount, 0);
        if (data.closing_date !== undefined) {
          patch.closing_date = /^\d{4}-\d{2}-\d{2}$/.test(String(data.closing_date || '')) ? String(data.closing_date) : null;
        }
        if (data.due_date !== undefined) {
          patch.due_date = /^\d{4}-\d{2}-\d{2}$/.test(String(data.due_date || '')) ? String(data.due_date) : null;
        }
        if (typeof data.status === 'string' && ['aberta', 'fechada', 'paga'].includes(data.status)) {
          patch.status = data.status;
          patch.paid_at = data.status === 'paga' ? new Date().toISOString() : null;
        }
        if (data.notes !== undefined) patch.notes = safeStr(data.notes, 240);
        await sbRest(`finance_invoices?id=eq.${id}&${qOwner}`, { method: 'PATCH', prefer: 'return=minimal', body: patch });
      } else if (entity === 'debt') {
        if (data.name !== undefined) patch.name = safeStr(data.name, 100);
        if (data.total_amount !== undefined) patch.total_amount = safeMoney(data.total_amount, 0);
        if (data.monthly_installment !== undefined) patch.monthly_installment = safeMoney(data.monthly_installment, 0);
        if (data.total_installments !== undefined) {
          patch.total_installments = Math.max(1, Math.round(Number(data.total_installments) || 1));
        }
        if (data.paid_installments !== undefined) {
          patch.paid_installments = Math.max(0, Math.round(Number(data.paid_installments) || 0));
        }
        if (data.due_day !== undefined) patch.due_day = safeDay(data.due_day, 15);
        if (typeof data.is_paid_off === 'boolean') patch.is_paid_off = data.is_paid_off;
        if (data.notes !== undefined) patch.notes = safeStr(data.notes, 240);
        await sbRest(`finance_debts?id=eq.${id}&${qOwner}`, { method: 'PATCH', prefer: 'return=minimal', body: patch });
      } else if (entity === 'goal') {
        if (data.name !== undefined) patch.name = safeStr(data.name, 100);
        if (data.target_amount !== undefined) patch.target_amount = safeMoney(data.target_amount, 0);
        if (data.current_amount !== undefined) patch.current_amount = safeMoney(data.current_amount, 0);
        if (data.target_date !== undefined) {
          patch.target_date = /^\d{4}-\d{2}-\d{2}$/.test(String(data.target_date || '')) ? String(data.target_date) : null;
        }
        if (typeof data.is_completed === 'boolean') patch.is_completed = data.is_completed;
        if (data.notes !== undefined) patch.notes = safeStr(data.notes, 240);
        await sbRest(`finance_goals?id=eq.${id}&${qOwner}`, { method: 'PATCH', prefer: 'return=minimal', body: patch });
      } else {
        return NextResponse.json({ ok: false, error: `Entidade inválida: ${entity}` }, { status: 400, headers: NO_STORE });
      }
    }

    const bundle = await loadFinanceBundle();
    return NextResponse.json({ ok: true, bundle }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao atualizar registro.' },
      { status: 500, headers: NO_STORE },
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'finance_write',
    windowSeconds: 60,
    maxHits: 40,
    failClosed: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: rl.error },
      { status: rl.status, headers: { ...NO_STORE, 'Retry-After': String(rl.retryAfter) } },
    );
  }

  let body: { entity?: string; id?: string };
  try {
    body = (await req.json()) as { entity?: string; id?: string };
  } catch {
    return NextResponse.json({ ok: false, error: 'JSON inválido.' }, { status: 400, headers: NO_STORE });
  }

  const entity = String(body.entity || '').trim();
  const id = String(body.id || '').trim();
  const qOwner = `owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}`;

  const tableMap: Record<string, string> = {
    extra_income: 'finance_extra_incomes',
    fixed: 'finance_fixed_bills',
    variable: 'finance_variable_expenses',
    card: 'finance_credit_cards',
    invoice: 'finance_invoices',
    debt: 'finance_debts',
    goal: 'finance_goals',
  };

  const table = tableMap[entity];
  if (!table || !UUID_RE.test(id)) {
    return NextResponse.json({ ok: false, error: 'Entidade ou ID inválido.' }, { status: 400, headers: NO_STORE });
  }

  try {
    await sbRest(`${table}?id=eq.${id}&${qOwner}`, { method: 'DELETE', prefer: 'return=minimal' });
    const bundle = await loadFinanceBundle();
    return NextResponse.json({ ok: true, bundle }, { status: 200, headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao excluir registro.' },
      { status: 500, headers: NO_STORE },
    );
  }
}
