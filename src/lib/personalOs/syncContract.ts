/**
 * Contrato canônico de sincronização Offline-First do Personal OS (Fases 1 + 2).
 * Compartilhado entre Dexie/Outbox (cliente) e /api/personal-os/sync (servidor).
 */

export type PersonalOsEntityType = 'task' | 'event' | 'reminder' | 'capture' | 'focus_session';

export interface PersonalOsItemRecord {
  id: string;
  entity_type: PersonalOsEntityType;
  title: string;
  status: string;
  domain: string;
  payload: Record<string, unknown>;
  version: number;
  deleted_at: string | null;
  client_updated_at: string;
  updated_at: string;
}

export interface OutboxMutationOp {
  idempotencyKey: string;
  entityId: string;
  entityType: PersonalOsEntityType;
  action: 'upsert' | 'delete';
  baseVersion: number;
  title: string;
  status: string;
  domain: string;
  payload: Record<string, unknown>;
  clientUpdatedAt: string;
}

export interface SyncConflictRecord {
  idempotencyKey: string;
  entityId: string;
  entityType: PersonalOsEntityType;
  baseVersion: number;
  serverVersion: number;
  localSnapshot: {
    title: string;
    status: string;
    payload: Record<string, unknown>;
    clientUpdatedAt: string;
  };
  serverSnapshot: PersonalOsItemRecord;
}

export interface PersonalOsSyncResponse {
  ok: boolean;
  applied: string[];
  skippedDuplicates: string[];
  conflicts: SyncConflictRecord[];
  serverItems: PersonalOsItemRecord[];
  serverTime: string;
  error?: string;
}

/**
 * Avalia deterministicamente uma operação contra o estado atual do servidor
 * (usado no route handler e validado por testes unitários).
 */
export function evaluateSyncOperation(
  op: OutboxMutationOp,
  existingServerItem: PersonalOsItemRecord | null,
  alreadyProcessed: boolean,
): { outcome: 'duplicate' | 'conflict' | 'apply'; nextVersion: number } {
  if (alreadyProcessed) {
    return { outcome: 'duplicate', nextVersion: existingServerItem?.version ?? op.baseVersion };
  }
  if (existingServerItem && existingServerItem.version > op.baseVersion) {
    return { outcome: 'conflict', nextVersion: existingServerItem.version };
  }
  const nextVersion = existingServerItem ? existingServerItem.version + 1 : Math.max(1, op.baseVersion + 1);
  return { outcome: 'apply', nextVersion };
}
