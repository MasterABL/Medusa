import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import {
  evaluateSyncOperation,
  type OutboxMutationOp,
  type PersonalOsItemRecord,
  type SyncConflictRecord,
} from '@/lib/personalOs/syncContract';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' };
const ALLOWED_TYPES = new Set(['task', 'event', 'reminder', 'capture', 'focus_session']);

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  const since = req.nextUrl.searchParams.get('since');
  const qs = new URLSearchParams({
    owner_key: `eq.${FINANCE_OWNER_KEY}`,
    order: 'updated_at.desc',
    limit: '500',
  });
  if (since && /^\d{4}-\d{2}-\d{2}T/.test(since)) {
    qs.set('updated_at', `gte.${since}`);
  }

  const items = await sbRest<PersonalOsItemRecord[]>(`/rest/v1/personal_os_items?${qs.toString()}`);
  return NextResponse.json(
    {
      ok: true,
      serverItems: items,
      serverTime: new Date().toISOString(),
    },
    { headers: NO_STORE },
  );
}

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  try {
    const body = (await req.json()) as { ops?: OutboxMutationOp[] };
    const ops = Array.isArray(body?.ops) ? body.ops.slice(0, 100) : [];

    const applied: string[] = [];
    const skippedDuplicates: string[] = [];
    const conflicts: SyncConflictRecord[] = [];
    const nowIso = new Date().toISOString();

    for (const op of ops) {
      if (!op?.idempotencyKey || !op?.entityId || !ALLOWED_TYPES.has(op.entityType)) continue;

      // 1. Check idempotency log
      const seen = await sbRest<Array<{ idempotency_key: string }>>(
        `/rest/v1/personal_os_sync_ops?idempotency_key=eq.${encodeURIComponent(op.idempotencyKey)}&owner_key=eq.${FINANCE_OWNER_KEY}&limit=1`,
      );
      const alreadyProcessed = Boolean(seen[0]);

      // 2. Load current canonical item if it exists
      const existingRows = await sbRest<PersonalOsItemRecord[]>(
        `/rest/v1/personal_os_items?id=eq.${encodeURIComponent(op.entityId)}&owner_key=eq.${FINANCE_OWNER_KEY}&limit=1`,
      );
      const existing = existingRows[0] || null;

      const decision = evaluateSyncOperation(op, existing, alreadyProcessed);

      if (decision.outcome === 'duplicate') {
        skippedDuplicates.push(op.idempotencyKey);
        continue;
      }

      if (decision.outcome === 'conflict' && existing) {
        conflicts.push({
          idempotencyKey: op.idempotencyKey,
          entityId: op.entityId,
          entityType: op.entityType,
          baseVersion: op.baseVersion,
          serverVersion: existing.version,
          localSnapshot: {
            title: op.title,
            status: op.status,
            payload: op.payload || {},
            clientUpdatedAt: op.clientUpdatedAt,
          },
          serverSnapshot: existing,
        });
        await sbRest('/rest/v1/personal_os_sync_ops?on_conflict=idempotency_key', {
          method: 'POST',
          prefer: 'resolution=ignore-duplicates,return=minimal',
          body: {
            idempotency_key: op.idempotencyKey,
            owner_key: FINANCE_OWNER_KEY,
            entity_id: op.entityId,
            entity_type: op.entityType,
            action: op.action,
            applied_version: existing.version,
            result_status: 'conflict',
          },
        });
        continue;
      }

      // 3. Apply mutation atomically and record idempotency key
      await sbRest('/rest/v1/personal_os_items?on_conflict=id', {
        method: 'POST',
        prefer: 'resolution=merge-duplicates,return=minimal',
        body: {
          id: op.entityId,
          owner_key: FINANCE_OWNER_KEY,
          entity_type: op.entityType,
          title: String(op.title || 'Item').slice(0, 240),
          status: String(op.status || 'open').slice(0, 40),
          domain: String(op.domain || 'hoje').slice(0, 40),
          payload: op.payload || {},
          version: decision.nextVersion,
          deleted_at: op.action === 'delete' ? nowIso : null,
          client_updated_at: op.clientUpdatedAt || nowIso,
          updated_at: nowIso,
        },
      });

      await sbRest('/rest/v1/personal_os_sync_ops?on_conflict=idempotency_key', {
        method: 'POST',
        prefer: 'resolution=ignore-duplicates,return=minimal',
        body: {
          idempotency_key: op.idempotencyKey,
          owner_key: FINANCE_OWNER_KEY,
          entity_id: op.entityId,
          entity_type: op.entityType,
          action: op.action,
          applied_version: decision.nextVersion,
          result_status: 'applied',
        },
      });

      applied.push(op.idempotencyKey);
    }

    const serverItems = await sbRest<PersonalOsItemRecord[]>(
      `/rest/v1/personal_os_items?owner_key=eq.${FINANCE_OWNER_KEY}&order=updated_at.desc&limit=500`,
    );

    return NextResponse.json(
      {
        ok: true,
        applied,
        skippedDuplicates,
        conflicts,
        serverItems,
        serverTime: nowIso,
      },
      { headers: NO_STORE },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro no sync do Personal OS' },
      { status: 500, headers: NO_STORE },
    );
  }
}
