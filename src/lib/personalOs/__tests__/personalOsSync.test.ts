import { describe, expect, it } from 'vitest';
import {
  evaluateSyncOperation,
  type OutboxMutationOp,
  type PersonalOsItemRecord,
} from '../syncContract';
import {
  adjustForQuietHoursBrt,
  computeRetryBackoffSeconds,
  sanitizeLockscreenNotification,
} from '../notificationRouter';
import { normalizePostgrestPath } from '@/lib/finance/supabaseRest';

function makeOp(overrides: Partial<OutboxMutationOp> = {}): OutboxMutationOp {
  return {
    idempotencyKey: 'op-uuid-1',
    entityId: 'task-1',
    entityType: 'task',
    action: 'upsert',
    baseVersion: 0,
    title: 'Estudar Administração da Produção',
    status: 'open',
    domain: 'educacao',
    payload: { priority: 'high' },
    clientUpdatedAt: '2026-12-25T16:00:00Z',
    ...overrides,
  };
}

function makeServerItem(version: number): PersonalOsItemRecord {
  return {
    id: 'task-1',
    entity_type: 'task',
    title: 'Versão já salva no servidor',
    status: 'open',
    domain: 'educacao',
    payload: {},
    version,
    deleted_at: null,
    client_updated_at: '2026-12-25T15:50:00Z',
    updated_at: '2026-12-25T15:50:00Z',
  };
}

describe('Personal OS Offline-First Sync Contract (Sprint 1)', () => {
  it('aplica nova criação offline com version = 1', () => {
    const res = evaluateSyncOperation(makeOp({ baseVersion: 0 }), null, false);
    expect(res).toEqual({ outcome: 'apply', nextVersion: 1 });
  });

  it('garante idempotência: retry da mesma idempotencyKey nunca duplica nem incrementa versão', () => {
    const server = makeServerItem(1);
    const res = evaluateSyncOperation(makeOp({ baseVersion: 0 }), server, true);
    expect(res).toEqual({ outcome: 'duplicate', nextVersion: 1 });
  });

  it('detecta conflito explícito quando dois dispositivos editam o mesmo item offline (zero sobrescrita silenciosa)', () => {
    const server = makeServerItem(3);
    const staleMobileEdit = makeOp({ idempotencyKey: 'op-uuid-2', baseVersion: 2 });
    const res = evaluateSyncOperation(staleMobileEdit, server, false);
    expect(res).toEqual({ outcome: 'conflict', nextVersion: 3 });
  });

  it('incrementa versão monotonicamente quando baseVersion bate com servidor', () => {
    const server = makeServerItem(3);
    const validUpdate = makeOp({ idempotencyKey: 'op-uuid-3', baseVersion: 3 });
    const res = evaluateSyncOperation(validUpdate, server, false);
    expect(res).toEqual({ outcome: 'apply', nextVersion: 4 });
  });

  it('Notification Router (Sprint 2 + Trava anti-PII/valores + Silêncio Noturno BRT): protege tela bloqueada e adia 22h-07h', () => {
    const safe = sanitizeLockscreenNotification(
      'Alerta CPF 123.456.789-00',
      'Contato teste@medusa.app (11) 98765-4321 · Fatura R$ 1.706,89 vence hoje',
    );
    expect(safe.title).not.toContain('123.456.789-00');
    expect(safe.body).not.toContain('teste@medusa.app');
    expect(safe.body).not.toContain('98765-4321');
    expect(safe.body).not.toContain('1.706,89');
    expect(safe.body).toContain('R$ •••');
    expect(safe.body).toContain('vence hoje');

    // 23:10 BRT (02:10 UTC do dia seguinte) -> adia para 07:15 BRT (10:15 UTC)
    const lateNight = new Date('2026-12-26T02:10:00Z');
    const deferred = adjustForQuietHoursBrt(lateNight, 'normal');
    expect(deferred.deferredByQuietHours).toBe(true);
    expect(deferred.scheduledAt.toISOString()).toBe('2026-12-26T10:15:00.000Z');

    // Urgência critical fura o silêncio noturno
    const critical = adjustForQuietHoursBrt(lateNight, 'critical');
    expect(critical.deferredByQuietHours).toBe(false);
    expect(critical.scheduledAt.toISOString()).toBe(lateNight.toISOString());

    // 14:00 BRT (17:00 UTC) -> não adia
    const afternoon = new Date('2026-12-25T17:00:00Z');
    const daytime = adjustForQuietHoursBrt(afternoon, 'normal');
    expect(daytime.deferredByQuietHours).toBe(false);

    expect(computeRetryBackoffSeconds(1)).toBe(60);
    expect(computeRetryBackoffSeconds(2)).toBe(300);
    expect(computeRetryBackoffSeconds(3)).toBe(900);
  });

  it('normalizePostgrestPath evita duplicacao de /rest/v1/ em todas as rotas Supabase', () => {
    expect(normalizePostgrestPath('/rest/v1/personal_push_subscriptions?limit=5')).toBe(
      'personal_push_subscriptions?limit=5',
    );
    expect(normalizePostgrestPath('personal_os_jobs?status=eq.queued')).toBe(
      'personal_os_jobs?status=eq.queued',
    );
    expect(normalizePostgrestPath('/rest/v1/rpc/claim_personal_os_jobs')).toBe(
      'rpc/claim_personal_os_jobs',
    );
  });
});
