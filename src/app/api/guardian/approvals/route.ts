import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import {
  evaluateAutonomyGate,
  type GuardianActionCategory,
} from '@/lib/guardian/autonomyContract';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

function hashPayload(payload: unknown): string {
  return crypto.createHash('sha256').update(JSON.stringify(payload || {})).digest('hex');
}

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }
  const rows = await sbRest<unknown[]>(
    `/rest/v1/guardian_approvals?owner_key=eq.${FINANCE_OWNER_KEY}&order=created_at.desc&limit=50`,
  );
  return NextResponse.json({ ok: true, approvals: rows }, { headers: NO_STORE });
}

function inferGuardianCategory(domain?: string, actionType?: string): GuardianActionCategory {
  const hay = `${domain || ''} ${actionType || ''}`.toLowerCase();
  if (/financ|pagar|fatura|pix|gasto|expense|cartao|banco/.test(hay)) return 'finance_write';
  if (/send|enviar|email|gmail|whatsapp|notify/.test(hay)) return 'external_send';
  if (/delete|excluir|remover|revoke|revogar/.test(hay)) return 'destructive_delete';
  if (/saude|corpo|exame|medic/.test(hay)) return 'health_sensitive';
  if (/permiss|oauth|token|auth/.test(hay)) return 'permission_change';
  return 'internal_safe_organize';
}

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  try {
    const body = (await req.json()) as {
      action?: 'create' | 'approve' | 'reject' | 'execute_atomic';
      id?: string;
      idempotencyKey?: string;
      domain?: string;
      actionType?: string;
      title?: string;
      payload?: Record<string, unknown>;
    };

    if (body.action === 'create') {
      const idempotencyKey = String(body.idempotencyKey || '').trim();
      if (!idempotencyKey || !body.title?.trim()) {
        return NextResponse.json({ ok: false, error: 'idempotencyKey e title são obrigatórios.' }, { status: 400, headers: NO_STORE });
      }
      const payload = body.payload || {};
      const gate = evaluateAutonomyGate({
        actionCategory: inferGuardianCategory(body.domain, body.actionType),
        description: body.title.trim(),
        actorAgent: 'medusa_guardian_api',
        basis: `Solicitação no domínio ${body.domain || 'geral'} (${body.actionType || 'generic'}).`,
      });
      const created = await sbRest<unknown[]>('/rest/v1/guardian_approvals?on_conflict=idempotency_key', {
        method: 'POST',
        prefer: 'resolution=ignore-duplicates,return=representation',
        body: {
          owner_key: FINANCE_OWNER_KEY,
          idempotency_key: idempotencyKey,
          domain: body.domain || 'geral',
          action_type: body.actionType || 'generic',
          title: body.title.trim(),
          payload,
          payload_hash: hashPayload(payload),
          status: 'pending',
        },
      });
      return NextResponse.json(
        {
          ok: true,
          approval: created[0] || null,
          autonomy: { requiredLevel: gate.requiredLevel, reversible: gate.auditRecord.reversible },
          auditRecord: gate.auditRecord,
        },
        { headers: NO_STORE },
      );
    }

    if ((body.action === 'approve' || body.action === 'reject') && body.id) {
      const nextStatus = body.action === 'approve' ? 'approved' : 'rejected';
      const updated = await sbRest<unknown[]>(
        `/rest/v1/guardian_approvals?id=eq.${encodeURIComponent(body.id)}&owner_key=eq.${FINANCE_OWNER_KEY}&status=eq.pending`,
        {
          method: 'PATCH',
          prefer: 'return=representation',
          body: { status: nextStatus, decided_at: new Date().toISOString() },
        },
      );
      if (!updated[0]) return NextResponse.json(
        {ok:false, error:'Esta ação já não está pendente.'}, {status:409, headers:NO_STORE},
      );
      return NextResponse.json({ ok: true, approval: updated[0] }, { headers: NO_STORE });
    }

    if (body.action === 'execute_atomic' && body.id) {
      const existing = await sbRest<Array<{ payload_hash: string; status?: string; domain?: string; action_type?: string; title?: string }>>(
        `/rest/v1/guardian_approvals?id=eq.${encodeURIComponent(body.id)}&owner_key=eq.${FINANCE_OWNER_KEY}&limit=1`,
      );
      if (!existing[0]) {
        return NextResponse.json({ ok: false, error: 'Aprovação não encontrada.' }, { status: 404, headers: NO_STORE });
      }
      const gate = evaluateAutonomyGate({
        actionCategory: inferGuardianCategory(existing[0].domain, existing[0].action_type),
        description: existing[0].title || `Execução ${body.id}`,
        actorAgent: 'owner_session',
        basis: `Execução atômica da aprovação ${body.id}`,
        explicitHumanApprovalId: existing[0].status === 'approved' ? body.id : null,
      });
      if (!gate.allowed) {
        return NextResponse.json(
          { ok: false, error: gate.reason, auditRecord: gate.auditRecord },
          { status: 403, headers: NO_STORE },
        );
      }
      const claimed = await sbRest<unknown[]>('/rest/v1/rpc/claim_guardian_approval', {
        method: 'POST',
        body: { p_id: body.id, p_expected_hash: existing[0].payload_hash },
      });
      if (!Array.isArray(claimed) || claimed.length === 0) {
        return NextResponse.json(
          { ok: false, error: 'Ação não pode ser executada (já executada, expirada ou aguardando aprovação humana).' },
          { status: 409, headers: NO_STORE },
        );
      }
      return NextResponse.json({ ok: true, executed: claimed[0], auditRecord: gate.auditRecord }, { headers: NO_STORE });
    }

    return NextResponse.json({ ok: false, error: 'Ação inválida.' }, { status: 400, headers: NO_STORE });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Erro Guardian' },
      { status: 500, headers: NO_STORE },
    );
  }
}
