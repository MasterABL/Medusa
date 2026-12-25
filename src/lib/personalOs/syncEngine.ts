/**
 * Motor de sincronização Offline-First (Dexie + Outbox transacional <-> Supabase /api/personal-os/sync).
 * - Toda alteração grava imediatamente no IndexedDB e gera operação com UUID idempotencyKey.
 * - Funciona em modo avião e sincroniza ao abrir, ao reconectar ('online') ou sob demanda.
 * - Detecta conflitos de versão explicitamente sem sobrescrever silenciosamente.
 */
import { getPersonalOsLocalDb, type OutboxRow } from './localDb';
import type {
  PersonalOsEntityType,
  PersonalOsItemRecord,
  PersonalOsSyncResponse,
} from './syncContract';

export interface PersonalOsSyncSummary {
  online: boolean;
  syncing: boolean;
  pendingCount: number;
  conflictCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `op-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function listLocalPersonalOsItems(): Promise<PersonalOsItemRecord[]> {
  const db = getPersonalOsLocalDb();
  if (!db) return [];
  try {
    const all = await db.items.toArray();
    return all
      .filter((it) => !it.deleted_at)
      .sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
  } catch {
    return [];
  }
}

export async function readLocalSyncSummary(syncing = false, lastError: string | null = null): Promise<PersonalOsSyncSummary> {
  const online = typeof navigator === 'undefined' ? true : navigator.onLine;
  const db = getPersonalOsLocalDb();
  if (!db) {
    return { online, syncing, pendingCount: 0, conflictCount: 0, lastSyncedAt: null, lastError };
  }
  try {
    const [pendingCount, conflictCount, metaRow] = await Promise.all([
      db.outbox.where('state').equals('pending').count(),
      db.outbox.where('state').equals('conflict').count(),
      db.meta.get('lastSyncedAt'),
    ]);
    return {
      online,
      syncing,
      pendingCount,
      conflictCount,
      lastSyncedAt: metaRow?.value || null,
      lastError,
    };
  } catch {
    return { online, syncing, pendingCount: 0, conflictCount: 0, lastSyncedAt: null, lastError };
  }
}

export async function queuePersonalOsMutation(input: {
  entityId: string;
  entityType: PersonalOsEntityType;
  action: 'upsert' | 'delete';
  title: string;
  status?: string;
  domain?: string;
  payload?: Record<string, unknown>;
}): Promise<{ idempotencyKey: string; item: PersonalOsItemRecord } | null> {
  const db = getPersonalOsLocalDb();
  if (!db) return null;

  const nowIso = new Date().toISOString();
  const existing = await db.items.get(input.entityId);
  const baseVersion = existing?.version ?? 0;
  const idempotencyKey = makeUuid();

  const localItem: PersonalOsItemRecord = {
    id: input.entityId,
    entity_type: input.entityType,
    title: input.title,
    status: input.status || existing?.status || 'open',
    domain: input.domain || existing?.domain || 'hoje',
    payload: input.payload ?? existing?.payload ?? {},
    version: baseVersion,
    deleted_at: input.action === 'delete' ? nowIso : null,
    client_updated_at: nowIso,
    updated_at: nowIso,
  };

  const outboxEntry: OutboxRow = {
    idempotencyKey,
    entityId: input.entityId,
    entityType: input.entityType,
    action: input.action,
    baseVersion,
    title: localItem.title,
    status: localItem.status,
    domain: localItem.domain,
    payload: localItem.payload,
    clientUpdatedAt: nowIso,
    state: 'pending',
    attempts: 0,
    createdAt: nowIso,
  };

  await db.transaction('rw', db.items, db.outbox, async () => {
    await db.items.put(localItem);
    await db.outbox.add(outboxEntry);
  });

  return { idempotencyKey, item: localItem };
}

export async function runPersonalOsSync(): Promise<{
  ok: boolean;
  items: PersonalOsItemRecord[];
  summary: PersonalOsSyncSummary;
}> {
  const db = getPersonalOsLocalDb();
  if (!db) {
    return {
      ok: false,
      items: [],
      summary: { online: true, syncing: false, pendingCount: 0, conflictCount: 0, lastSyncedAt: null, lastError: null },
    };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const items = await listLocalPersonalOsItems();
    const summary = await readLocalSyncSummary(false, null);
    return { ok: false, items, summary };
  }

  try {
    const pendingOps = await db.outbox.where('state').equals('pending').sortBy('seq');

    const res =
      pendingOps.length > 0
        ? await fetch('/api/personal-os/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ops: pendingOps.map((o) => ({
                idempotencyKey: o.idempotencyKey,
                entityId: o.entityId,
                entityType: o.entityType,
                action: o.action,
                baseVersion: o.baseVersion,
                title: o.title,
                status: o.status,
                domain: o.domain,
                payload: o.payload,
                clientUpdatedAt: o.clientUpdatedAt,
              })),
            }),
          })
        : await fetch('/api/personal-os/sync', { cache: 'no-store' });

    if (res.status === 401) {
      const items = await listLocalPersonalOsItems();
      const summary = await readLocalSyncSummary(false, null);
      return { ok: false, items, summary };
    }

    const data = (await res.json()) as PersonalOsSyncResponse;
    if (!res.ok || !data.ok) {
      const items = await listLocalPersonalOsItems();
      const summary = await readLocalSyncSummary(false, data.error || 'Falha no sync');
      return { ok: false, items, summary };
    }

    const doneKeys = new Set([...(data.applied || []), ...(data.skippedDuplicates || [])]);
    const conflictByKey = new Map((data.conflicts || []).map((c) => [c.idempotencyKey, c]));

    await db.transaction('rw', db.items, db.outbox, db.meta, async () => {
      for (const row of pendingOps) {
        if (row.seq == null) continue;
        if (doneKeys.has(row.idempotencyKey)) {
          await db.outbox.delete(row.seq);
        } else if (conflictByKey.has(row.idempotencyKey)) {
          await db.outbox.update(row.seq, {
            state: 'conflict',
            attempts: row.attempts + 1,
            conflict: conflictByKey.get(row.idempotencyKey),
          });
        }
      }

      if (Array.isArray(data.serverItems)) {
        // Não sobrescreve localmente itens que ainda possuem mutação pendente ou em conflito
        const remainingOutbox = await db.outbox.toArray();
        const blockedEntityIds = new Set(remainingOutbox.map((o) => o.entityId));
        for (const srv of data.serverItems) {
          if (!blockedEntityIds.has(srv.id)) {
            await db.items.put(srv);
          }
        }
      }

      await db.meta.put({ key: 'lastSyncedAt', value: data.serverTime || new Date().toISOString() });
    });

    const items = await listLocalPersonalOsItems();
    const summary = await readLocalSyncSummary(false, null);
    return { ok: true, items, summary };
  } catch (err) {
    const items = await listLocalPersonalOsItems();
    const summary = await readLocalSyncSummary(false, err instanceof Error ? err.message : 'Sem conexão');
    return { ok: false, items, summary };
  }
}
