import { describe, expect, it } from 'vitest';
import {
  adjustForQuietHoursBrt,
  computeRetryBackoffSeconds,
  isDeadLetterEligibleForRecovery,
  partitionSubscriptionsByPriority,
  sanitizeLockscreenNotification,
} from '@/lib/personalOs/notificationRouter';
import { describeFocusLifecycle, TOPPAN_BLOCK } from '@/lib/android/focusStatus';

describe('Medusa Vivo & Android Reliability (sintético)', () => {
  it('remove valores monetários, PII e dados médicos (CID-10/medições) antes da tela bloqueada', () => {
    const safe = sanitizeLockscreenNotification(
      'Fatura Nubank R$ 489,90 · CID-10: J06.9',
      'Glicemia: 142 mg/dL, colesterol 215 mg/dL. Pague 350 reais hoje ou ligue 11988887777.',
    );
    expect(safe.title).not.toContain('489,90');
    expect(safe.title).not.toMatch(/J06\.9/i);
    expect(safe.body).not.toContain('142');
    expect(safe.body).not.toContain('215');
    expect(safe.body).not.toContain('350 reais');
    expect(safe.body).not.toContain('11988887777');
  });

  it('recupera dead_letter apenas após cooldown de 30 min e dentro do TTL de 6h sem loop infinito', () => {
    const now = new Date('2026-12-28T15:00:00Z');
    const recentFail = {
      status: 'dead_letter',
      attempts: 3,
      max_attempts: 3,
      run_at: '2026-12-28T14:30:00Z',
      updated_at: '2026-12-28T14:45:00Z', // apenas 15 min atrás -> bloqueado por cooldown
    };
    expect(isDeadLetterEligibleForRecovery(recentFail, now)).toBe(false);

    const eligible = {
      status: 'dead_letter',
      attempts: 3,
      max_attempts: 3,
      run_at: '2026-12-28T13:00:00Z',
      updated_at: '2026-12-28T14:10:00Z', // 50 min atrás -> elegível
    };
    expect(isDeadLetterEligibleForRecovery(eligible, now)).toBe(true);

    const tooManyAttempts = { ...eligible, attempts: 5, max_attempts: 3 };
    expect(isDeadLetterEligibleForRecovery(tooManyAttempts, now)).toBe(false);

    const expired = { ...eligible, run_at: '2026-12-28T06:00:00Z' }; // > 6h atrás
    expect(isDeadLetterEligibleForRecovery(expired, now)).toBe(false);
  });

  it('prioriza celular sobre notebook e aplica backoff exponencial determinístico', () => {
    const subs = [
      { id: 'd1', endpoint: 'https://a', p256dh: 'k', auth: 'a', device_label: 'Windows', is_active: true },
      { id: 'm1', endpoint: 'https://b', p256dh: 'k', auth: 'a', device_label: 'Xiaomi Android', is_active: true },
    ];
    const { primary, fallbackDesktop } = partitionSubscriptionsByPriority(subs);
    expect(primary.map((s) => s.id)).toEqual(['m1']);
    expect(fallbackDesktop.map((s) => s.id)).toEqual(['d1']);
    expect(computeRetryBackoffSeconds(1)).toBe(60);
    expect(computeRetryBackoffSeconds(2)).toBe(300);
    expect(computeRetryBackoffSeconds(3)).toBe(900);
  });

  it('respeita silêncio noturno (22h–07h BRT) exceto urgência critical', () => {
    // 23:30 BRT = 02:30 UTC do dia seguinte
    const lateNight = new Date('2026-12-29T02:30:00Z');
    const normal = adjustForQuietHoursBrt(lateNight, 'normal');
    expect(normal.deferredByQuietHours).toBe(true);
    expect(normal.scheduledAt.toISOString()).toBe('2026-12-29T10:15:00.000Z'); // 07:15 BRT

    const critical = adjustForQuietHoursBrt(lateNight, 'critical');
    expect(critical.deferredByQuietHours).toBe(false);
  });

  it('cobre ciclo completo do foco Android: requested -> received -> acked / failed / blocked / cancelled / expired', () => {
    const createdAt = new Date(0).toISOString();
    expect(describeFocusLifecycle({ command: 'enable_dnd', status: 'pending', duration_minutes: 45, created_at: createdAt, reason: null }, 60_000).phase).toBe('requested');
    expect(describeFocusLifecycle({ command: 'enable_dnd', status: 'received', duration_minutes: 45, created_at: createdAt, reason: null }, 60_000).phase).toBe('received');
    expect(describeFocusLifecycle({ command: 'enable_dnd', status: 'acked', duration_minutes: 45, created_at: createdAt, reason: null }, 60_000)).toMatchObject({ active: true, phase: 'applied' });
    expect(describeFocusLifecycle({ command: 'enable_dnd', status: 'failed', duration_minutes: 45, created_at: createdAt, reason: 'missing_dnd_permission' }, 60_000)).toMatchObject({ active: false, phase: 'unavailable' });
    expect(describeFocusLifecycle({ command: 'enable_dnd', status: 'acked', duration_minutes: 45, created_at: createdAt, reason: TOPPAN_BLOCK }, 60_000)).toMatchObject({ active: false, phase: 'blocked' });
    expect(describeFocusLifecycle({ command: 'enable_dnd', status: 'cancelled', duration_minutes: 45, created_at: createdAt, reason: null }, 60_000)).toMatchObject({ active: false, phase: 'cancelled' });
    expect(describeFocusLifecycle({ command: 'enable_dnd', status: 'pending', duration_minutes: 45, created_at: createdAt, reason: null }, 16 * 60_000)).toMatchObject({ active: false, phase: 'expired' });
  });
});
