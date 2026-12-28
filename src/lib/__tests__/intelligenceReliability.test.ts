import { describe, expect, it, vi } from 'vitest';
import {
  CircuitBreaker,
  ContextualCache,
  ResourceBudgetTracker,
  classifyOperationalFailure,
  withResilientRetry,
} from '@/lib/reliability/resilienceEngine';
import {
  computeRealFreeWindows,
  evaluateIntelligenceContext,
  shouldInvokeLlm,
} from '@/lib/intelligence/intelligenceCore';
import {
  forgetMemoryEntry,
  pruneExpiredMemory,
  queryContextualMemory,
  rankHojeItemsWithMemory,
  shouldSuppressRecommendation,
  upsertMemoryEntry,
} from '@/lib/learning/memoryEngine';
import { evaluateAutonomyGate } from '@/lib/guardian/autonomyContract';
import {
  createStructuredHandoff,
  detectTaskLoop,
  evaluateAgentHeartbeat,
  findAbandonedTasks,
  findDuplicateTask,
} from '@/lib/iahub/agentCoordinator';
import {
  isDeadLetterEligibleForRecovery,
  isNotificationJobExpired,
  partitionSubscriptionsByPriority,
  type PushSubscriptionRow,
} from '@/lib/personalOs/notificationRouter';

describe('Autorrecuperação & Confiabilidade (resilienceEngine)', () => {
  it('diferencia falhas transitórias recuperáveis de falhas que exigem ação humana', () => {
    const authFail = classifyOperationalFailure(new Error('invalid_grant: token revoked'), 401);
    expect(authFail.severity).toBe('human_action_required');
    expect(authFail.retryable).toBe(false);
    expect(authFail.requiresHumanIntervention).toBe(true);

    const netFail = classifyOperationalFailure(new Error('fetch failed timeout'), 503);
    expect(netFail.severity).toBe('transient_recoverable');
    expect(netFail.retryable).toBe(true);
    expect(netFail.requiresHumanIntervention).toBe(false);
  });

  it('abre circuit breaker após falhas consecutivas e recupera após cooldown', () => {
    const cb = new CircuitBreaker('test_service', 2, 1000);
    const t0 = 10_000;
    expect(cb.canExecute(t0)).toBe(true);
    cb.recordFailure('err 1', t0);
    expect(cb.getSnapshot().state).toBe('closed');
    cb.recordFailure('err 2', t0 + 10);
    expect(cb.getSnapshot().state).toBe('open');
    expect(cb.canExecute(t0 + 500)).toBe(false);
    expect(cb.canExecute(t0 + 1050)).toBe(true);
    expect(cb.getSnapshot().state).toBe('half_open');
    cb.recordSuccess(t0 + 1100);
    expect(cb.getSnapshot().state).toBe('closed');
    expect(cb.getSnapshot().recoveryCount).toBe(1);
  });

  it('executa retry com backoff para falhas transitórias e para imediatamente em 401', async () => {
    let calls = 0;
    const okRes = await withResilientRetry(
      async () => {
        calls += 1;
        if (calls < 3) {
          const e = new Error('HTTP 503');
          (e as { status?: number }).status = 503;
          throw e;
        }
        return 'recovered';
      },
      { maxAttempts: 3, sleep: async () => {} },
    );
    expect(okRes.ok).toBe(true);
    if (okRes.ok) expect(okRes.value).toBe('recovered');
    expect(calls).toBe(3);

    let authCalls = 0;
    const failRes = await withResilientRetry(
      async () => {
        authCalls += 1;
        const e = new Error('Unauthorized');
        (e as { status?: number }).status = 401;
        throw e;
      },
      { maxAttempts: 3, sleep: async () => {} },
    );
    expect(failRes.ok).toBe(false);
    expect(authCalls).toBe(1);
  });

  it('deduplica chamadas concorrentes em voo (singleflight) e economiza cota via cache', async () => {
    const cache = new ContextualCache<string>();
    const compute = vi.fn(async () => {
      await new Promise((r) => setTimeout(r, 15));
      return 'resultado-unico';
    });

    const [a, b, c] = await Promise.all([
      cache.getOrCompute('weather:jundiai', 60_000, compute),
      cache.getOrCompute('weather:jundiai', 60_000, compute),
      cache.getOrCompute('weather:jundiai', 60_000, compute),
    ]);
    expect(a).toBe('resultado-unico');
    expect(b).toBe('resultado-unico');
    expect(c).toBe('resultado-unico');
    expect(compute).toHaveBeenCalledTimes(1);
    expect(cache.getStats().savedCalls).toBeGreaterThanOrEqual(2);

    const budget = new ResourceBudgetTracker(60_000);
    budget.recordCall('llm', 2);
    budget.recordSaved('llm', 2, 'deterministic');
    expect(budget.canConsume('llm', 2)).toBe(true);
    budget.recordCall('llm', 2);
    expect(budget.canConsume('llm', 2)).toBe(false);
  });
});

describe('Medusa Vivo — Priorização Celular, Expiração e Recuperação Dead-Letter', () => {
  it('prioriza celular sobre notebook mantendo notebook apenas como fallback', () => {
    const subs: PushSubscriptionRow[] = [
      { id: '1', endpoint: 'https://win', p256dh: 'a', auth: 'b', device_label: 'Windows Chrome', is_active: true },
      { id: '2', endpoint: 'https://mob', p256dh: 'a', auth: 'b', device_label: 'Xiaomi Android', is_active: true },
    ];
    const { primary, fallbackDesktop } = partitionSubscriptionsByPriority(subs);
    expect(primary).toHaveLength(1);
    expect(primary[0].id).toBe('2');
    expect(fallbackDesktop).toHaveLength(1);
    expect(fallbackDesktop[0].id).toBe('1');
  });

  it('expira jobs antigos e aplica resfriamento na recuperação de dead_letter', () => {
    const now = new Date('2026-12-28T15:00:00Z');
    expect(isNotificationJobExpired('2026-12-28T10:00:00Z', 180, now)).toBe(true);
    expect(isNotificationJobExpired('2026-12-28T14:30:00Z', 180, now)).toBe(false);

    expect(
      isDeadLetterEligibleForRecovery(
        { status: 'dead_letter', attempts: 3, max_attempts: 3, run_at: '2026-12-28T14:00:00Z', updated_at: '2026-12-28T14:50:00Z' },
        now,
      ),
    ).toBe(false);
    expect(
      isDeadLetterEligibleForRecovery(
        { status: 'dead_letter', attempts: 3, max_attempts: 3, run_at: '2026-12-28T13:00:00Z', updated_at: '2026-12-28T14:00:00Z' },
        now,
      ),
    ).toBe(true);
  });
});

describe('Intelligence Core & Rotina (Regra do Ônibus + Proatividade)', () => {
  it('nunca sugere estudo durante deslocamento de ônibus e detecta conflito trabalho x estudo', () => {
    const events = [
      { id: 'bus', title: 'Ônibus para TOPPAN', domain: 'commute' as const, startMinutes: 430, endMinutes: 480, isBusCommute: true },
      { id: 'work', title: 'TOPPAN', domain: 'work' as const, startMinutes: 480, endMinutes: 960 },
      { id: 'edu', title: 'Revisão ADM', domain: 'education' as const, startMinutes: 930, endMinutes: 990 },
    ];

    const windows = computeRealFreeWindows(events, 430, 1020);
    // Entre 07:10 e 16:30 está tudo ocupado (ônibus + trabalho + revisão); só sobra 16:30-17:00
    expect(windows).toHaveLength(1);
    expect(windows[0].startMinutes).toBe(990);

    const snapDuringBus = evaluateIntelligenceContext({
      nowBrtIso: '2026-12-28T07:30:00-03:00',
      todayBrtIso: '2026-12-28',
      nowMinutesBrt: 450, // dentro do ônibus!
      eventsToday: events,
      overdueReviewsCount: 5,
      pendingInvoices: [{ id: 'p1', cardName: 'PicPay', dueDateIso: '2026-12-25', isOverdue: true }],
      rainProbabilityPct: 80,
    });

    expect(snapDuringBus.conflicts).toHaveLength(1);
    expect(snapDuringBus.conflicts[0].isWorkVsStudy).toBe(true);
    // Não pode sugerir revisão acadêmica enquanto está no ônibus (enjoo)
    expect(snapDuringBus.canDefer.some((r) => r.category === 'overdue_review')).toBe(false);
    expect(snapDuringBus.needsAttention.some((r) => r.category === 'invoice_due')).toBe(true);
    expect(snapDuringBus.requiresApproval.some((r) => r.autonomyLevel === 'L3')).toBe(true);
    expect(shouldInvokeLlm({ kind: 'schedule_conflict' }).invokeLlm).toBe(false);
  });
});

describe('Memória & Aprendizado + Guardian L1/L2/L3 + IA-Hub 2.1', () => {
  it('protege preferência explícita contra inferência, bloqueia PII e adapta ranking da guia Hoje', () => {
    const now = new Date('2026-12-28T14:00:00Z');
    const r1 = upsertMemoryEntry([], {
      key: 'study_on_bus',
      domain: 'rotina',
      context: 'ônibus',
      value: 'nunca estudar no ônibus',
      source: 'explicit',
      now,
    });
    expect(r1.applied).toBe(true);

    const r2 = upsertMemoryEntry(r1.entries, {
      key: 'study_on_bus',
      domain: 'rotina',
      context: 'ônibus',
      value: 'talvez ouvir aula',
      source: 'inferred',
      now,
    });
    expect(r2.applied).toBe(false);
    expect(r2.blockedReason).toBe('explicit_preference_protected');

    const rPii = upsertMemoryEntry(r1.entries, {
      key: 'doc',
      domain: 'financas',
      context: 'teste',
      value: 'CPF 123.456.789-00 saldo R$ 500',
      source: 'explicit',
      now,
    });
    expect(rPii.applied).toBe(false);
    expect(rPii.blockedReason).toBe('sensitive_data_blocked');

    expect(queryContextualMemory(r1.entries, 'rotina', now)).toHaveLength(1);
    expect(forgetMemoryEntry(r1.entries, 'rotina', 'study_on_bus')).toHaveLength(0);
    expect(pruneExpiredMemory(r1.entries, now)).toHaveLength(1);

    expect(
      shouldSuppressRecommendation(
        'rec-1',
        'hydration',
        'medium',
        [{ recommendationId: 'rec-1', category: 'hydration', rejectedAtIso: '2026-12-28T13:00:00Z', suppressUntilIso: '2026-12-29T13:00:00Z' }],
        now,
      ),
    ).toBe(true);

    const ranked = rankHojeItemsWithMemory(
      [
        { id: 't1', title: 'Lavar louça', category: 'casa' },
        { id: 't2', title: 'Estudar ADM', category: 'estudo' },
      ],
      [
        { category: 'casa', action: 'delete' },
        { category: 'estudo', action: 'complete' },
      ],
    );
    expect(ranked[0].id).toBe('t2');
  });

  it('bloqueia ação L3 financeira sem aprovação humana explícita e gera auditoria explicável', () => {
    const blocked = evaluateAutonomyGate({
      actionCategory: 'finance_write',
      description: 'Quitar fatura PicPay',
      actorAgent: 'antigravity',
      basis: 'Fatura vencida',
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.requiredLevel).toBe('L3');
    expect(blocked.auditRecord.reversible).toBe(false);

    const approved = evaluateAutonomyGate({
      actionCategory: 'finance_write',
      description: 'Quitar fatura PicPay',
      actorAgent: 'antigravity',
      basis: 'Fatura vencida',
      explicitHumanApprovalId: 'APP-20261228-01',
    });
    expect(approved.allowed).toBe(true);
  });

  it('detecta heartbeat stale, duplicatas, tarefas abandonadas e loops no IA-Hub 2.1', () => {
    const now = new Date('2026-12-28T14:00:00Z');
    expect(evaluateAgentHeartbeat('online', '2026-12-28T13:50:00Z', now)).toBe('available');
    expect(evaluateAgentHeartbeat('online', '2026-12-28T11:00:00Z', now)).toBe('stale');

    const tasks = [
      {
        id: '1',
        taskCode: 'TASK-1',
        title: '[GEMINI] Revisar notificações',
        domain: 'produto',
        status: 'in_progress' as const,
        assignedTo: 'gemini',
        leaseExpiresAt: '2026-12-28T13:00:00Z',
        attempts: 3,
      },
    ];
    expect(findDuplicateTask('Revisar notificações', 'produto', tasks)?.taskCode).toBe('TASK-1');
    expect(findAbandonedTasks(tasks, now)).toHaveLength(1);
    expect(detectTaskLoop(tasks[0]).isLooping).toBe(true);

    const ho = createStructuredHandoff({
      fromAgent: 'antigravity',
      toAgent: 'codex',
      branch: 'feat/intelligence-reliability-core',
      baseCommit: 'd2af0ed',
      summary: 'Contratos estáveis prontos',
      touchedFiles: ['src/app/api/health/system/route.ts'],
      contractsChanged: ['GET /api/health/system'],
      pendingHumanActions: ['Configurar CRON_SECRET'],
      verificationCommands: ['npm run typecheck'],
    });
    expect(ho.handoffId).toMatch(/^HO-/);
  });
});
