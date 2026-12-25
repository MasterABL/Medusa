/**
 * Banco local IndexedDB via Dexie.js (Sprint 1 · Fase 1 Offline-First).
 * Armazena réplica local dos itens do Personal OS + fila Outbox transacional + conflitos.
 * ZERO dado bancário entra aqui (Finanças permanece 100% Supabase server-side).
 */
import Dexie, { type Table } from 'dexie';
import type {
  OutboxMutationOp,
  PersonalOsItemRecord,
  SyncConflictRecord,
} from './syncContract';

export interface OutboxRow extends OutboxMutationOp {
  seq?: number;
  state: 'pending' | 'conflict';
  attempts: number;
  createdAt: string;
  conflict?: SyncConflictRecord;
}

export interface SyncMetaRow {
  key: string;
  value: string;
}

class MedusaPersonalOsDexie extends Dexie {
  items!: Table<PersonalOsItemRecord, string>;
  outbox!: Table<OutboxRow, number>;
  meta!: Table<SyncMetaRow, string>;

  constructor() {
    super('MedusaPersonalOS_v1');
    this.version(1).stores({
      items: 'id, entity_type, status, domain, updated_at',
      outbox: '++seq, &idempotencyKey, entityId, entityType, state',
      meta: 'key',
    });
  }
}

let dbInstance: MedusaPersonalOsDexie | null = null;

export function getPersonalOsLocalDb(): MedusaPersonalOsDexie | null {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') return null;
  if (!dbInstance) {
    dbInstance = new MedusaPersonalOsDexie();
  }
  return dbInstance;
}
