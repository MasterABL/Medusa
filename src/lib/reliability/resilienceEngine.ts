/**
 * Medusa Reliability Engine — Autorrecuperação, Circuit Breaker, Retry com Backoff,
 * Cache Contextual com Singleflight (deduplicação em voo) e Orçamento Operacional.
 *
 * Princípio: diferenciar claramente falhas recuperáveis automaticamente
 * (timeout, 429, 502/503/504, rede transitória) de falhas que exigem ação humana
 * (401/403 revogado, invalid_grant, credencial ausente).
 */

export type FailureSeverity = 'transient_recoverable' | 'human_action_required' | 'permanent_invalid';

export interface ClassifiedFailure {
  severity: FailureSeverity;
  code: string;
  retryable: boolean;
  requiresHumanIntervention: boolean;
  humanActionHint: string | null;
  message: string;
}

export function classifyOperationalFailure(err: unknown, httpStatus?: number): ClassifiedFailure {
  const rawMessage = err instanceof Error ? err.message : String(err || 'Erro desconhecido');
  const lower = rawMessage.toLowerCase();

  // 1) Falhas que EXIGEM intervenção humana (nunca fazer retry cego em loop!)
  if (
    httpStatus === 401 ||
    httpStatus === 403 ||
    /invalid_grant|token.*(revogad|expirad|inv[áa]lid)|unauthorized|forbidden|credencial.*ausente|n[ãa]o configurada/i.test(
      lower,
    )
  ) {
    return {
      severity: 'human_action_required',
      code: httpStatus ? `http_${httpStatus}` : 'auth_or_config_required',
      retryable: false,
      requiresHumanIntervention: true,
      humanActionHint: 'Reconecte a integração ou verifique a credencial nas configurações.',
      message: rawMessage.slice(0, 220),
    };
  }

  // 2) Falhas de contrato / payload inválido (não adianta repetir o mesmo pedido)
  if (httpStatus === 400 || httpStatus === 404 || httpStatus === 422) {
    return {
      severity: 'permanent_invalid',
      code: `http_${httpStatus}`,
      retryable: false,
      requiresHumanIntervention: false,
      humanActionHint: null,
      message: rawMessage.slice(0, 220),
    };
  }

  // 3) Falhas transitórias recuperáveis automaticamente
  if (
    httpStatus === 408 ||
    httpStatus === 429 ||
    (typeof httpStatus === 'number' && httpStatus >= 500) ||
    /timeout|timed out|abort|econnreset|enotfound|fetch failed|network|rate limit|temporariamente|503|502|504/i.test(
      lower,
    )
  ) {
    return {
      severity: 'transient_recoverable',
      code: httpStatus ? `http_${httpStatus}` : 'transient_network',
      retryable: true,
      requiresHumanIntervention: false,
      humanActionHint: null,
      message: rawMessage.slice(0, 220),
    };
  }

  return {
    severity: 'transient_recoverable',
    code: 'unknown_error',
    retryable: true,
    requiresHumanIntervention: false,
    humanActionHint: null,
    message: rawMessage.slice(0, 220),
  };
}

export type CircuitState = 'closed' | 'open' | 'half_open';

export interface CircuitBreakerSnapshot {
  service: string;
  state: CircuitState;
  consecutiveFailures: number;
  lastFailureAt: string | null;
  lastSuccessAt: string | null;
  openedUntil: string | null;
  lastError: string | null;
  recoveryCount: number;
}

export class CircuitBreaker {
  private state: CircuitState = 'closed';
  private consecutiveFailures = 0;
  private lastFailureAt: number | null = null;
  private lastSuccessAt: number | null = null;
  private openedUntil: number | null = null;
  private lastError: string | null = null;
  private recoveryCount = 0;

  constructor(
    public readonly service: string,
    private readonly failureThreshold = 3,
    private readonly cooldownMs = 60_000,
  ) {}

  public canExecute(now = Date.now()): boolean {
    if (this.state === 'closed') return true;
    if (this.state === 'open') {
      if (this.openedUntil !== null && now >= this.openedUntil) {
        this.state = 'half_open';
        return true;
      }
      return false;
    }
    return true;
  }

  public recordSuccess(now = Date.now()): void {
    if (this.state !== 'closed') {
      this.recoveryCount += 1;
    }
    this.state = 'closed';
    this.consecutiveFailures = 0;
    this.lastSuccessAt = now;
    this.openedUntil = null;
    this.lastError = null;
  }

  public recordFailure(reason: string, now = Date.now()): void {
    this.consecutiveFailures += 1;
    this.lastFailureAt = now;
    this.lastError = reason.slice(0, 180);
    if (this.state === 'half_open' || this.consecutiveFailures >= this.failureThreshold) {
      this.state = 'open';
      this.openedUntil = now + this.cooldownMs;
    }
  }

  public getSnapshot(): CircuitBreakerSnapshot {
    return {
      service: this.service,
      state: this.state,
      consecutiveFailures: this.consecutiveFailures,
      lastFailureAt: this.lastFailureAt ? new Date(this.lastFailureAt).toISOString() : null,
      lastSuccessAt: this.lastSuccessAt ? new Date(this.lastSuccessAt).toISOString() : null,
      openedUntil: this.openedUntil ? new Date(this.openedUntil).toISOString() : null,
      lastError: this.lastError,
      recoveryCount: this.recoveryCount,
    };
  }
}

const breakerRegistry = new Map<string, CircuitBreaker>();

export function getCircuitBreaker(service: string, failureThreshold = 3, cooldownMs = 60_000): CircuitBreaker {
  const existing = breakerRegistry.get(service);
  if (existing) return existing;
  const created = new CircuitBreaker(service, failureThreshold, cooldownMs);
  breakerRegistry.set(service, created);
  return created;
}

export function listCircuitBreakerSnapshots(): CircuitBreakerSnapshot[] {
  return Array.from(breakerRegistry.values()).map((b) => b.getSnapshot());
}

export interface RetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  serviceName?: string;
  sleep?: (ms: number) => Promise<void>;
}

export async function withResilientRetry<T>(
  operation: (attempt: number) => Promise<T>,
  options: RetryOptions = {},
): Promise<{ ok: true; value: T; attempts: number } | { ok: false; failure: ClassifiedFailure; attempts: number; circuitOpen?: boolean }> {
  const maxAttempts = Math.max(1, Math.min(5, options.maxAttempts ?? 3));
  const baseDelayMs = options.baseDelayMs ?? 250;
  const maxDelayMs = options.maxDelayMs ?? 4000;
  const sleep = options.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const breaker = options.serviceName ? getCircuitBreaker(options.serviceName) : null;

  if (breaker && !breaker.canExecute()) {
    return {
      ok: false,
      attempts: 0,
      circuitOpen: true,
      failure: {
        severity: 'transient_recoverable',
        code: 'circuit_open',
        retryable: true,
        requiresHumanIntervention: false,
        humanActionHint: null,
        message: `Circuito temporariamente aberto para ${options.serviceName} para evitar loop de falhas.`,
      },
    };
  }

  let lastFailure: ClassifiedFailure = {
    severity: 'transient_recoverable',
    code: 'unknown_error',
    retryable: false,
    requiresHumanIntervention: false,
    humanActionHint: null,
    message: 'Falha desconhecida',
  };

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const value = await operation(attempt);
      breaker?.recordSuccess();
      return { ok: true, value, attempts: attempt };
    } catch (err) {
      const status = typeof (err as { status?: unknown })?.status === 'number'
        ? (err as { status: number }).status
        : undefined;
      lastFailure = classifyOperationalFailure(err, status);
      breaker?.recordFailure(lastFailure.message);

      if (!lastFailure.retryable || attempt >= maxAttempts) {
        return { ok: false, failure: lastFailure, attempts: attempt };
      }

      const exp = Math.min(maxDelayMs, baseDelayMs * Math.pow(2, attempt - 1));
      const jitter = Math.round(exp * 0.2);
      await sleep(exp + jitter);
    }
  }

  return { ok: false, failure: lastFailure, attempts: maxAttempts };
}

/**
 * Cache contextual em memória com TTL + deduplicação de chamadas concorrentes (singleflight).
 * Evita chamadas duplicadas a APIs externas e economiza cota de IA/Clima/Google.
 */
export class ContextualCache<T = unknown> {
  private readonly store = new Map<string, { value: T; expiresAt: number }>();
  private readonly inflight = new Map<string, Promise<T>>();
  public hits = 0;
  public misses = 0;
  public deduped = 0;

  constructor(private readonly maxEntries = 100) {}

  public async getOrCompute(key: string, ttlMs: number, compute: () => Promise<T>, now = Date.now()): Promise<T> {
    const cached = this.store.get(key);
    if (cached && cached.expiresAt > now) {
      this.hits += 1;
      return cached.value;
    }

    const running = this.inflight.get(key);
    if (running) {
      this.deduped += 1;
      return running;
    }

    this.misses += 1;
    const promise = compute()
      .then((value) => {
        if (this.store.size >= this.maxEntries) {
          const oldestKey = this.store.keys().next().value;
          if (oldestKey !== undefined) this.store.delete(oldestKey);
        }
        this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
        return value;
      })
      .finally(() => {
        this.inflight.delete(key);
      });

    this.inflight.set(key, promise);
    return promise;
  }

  public invalidate(keyPrefix?: string): void {
    if (!keyPrefix) {
      this.store.clear();
      return;
    }
    for (const k of Array.from(this.store.keys())) {
      if (k.startsWith(keyPrefix)) this.store.delete(k);
    }
  }

  public getStats() {
    return {
      size: this.store.size,
      hits: this.hits,
      misses: this.misses,
      deduped: this.deduped,
      savedCalls: this.hits + this.deduped,
    };
  }
}

export interface BudgetUsageSnapshot {
  scope: string;
  used: number;
  limit: number;
  deterministicAvoided: number;
  cacheSaved: number;
  remaining: number;
}

/**
 * Orçamento operacional leve para monitorar e conter consumo de IA e APIs externas.
 */
export class ResourceBudgetTracker {
  private readonly counters = new Map<string, { used: number; limit: number; deterministicAvoided: number; cacheSaved: number; windowStart: number }>();

  constructor(private readonly windowMs = 60 * 60 * 1000) {}

  private ensure(scope: string, limit: number, now = Date.now()) {
    const cur = this.counters.get(scope);
    if (!cur || now - cur.windowStart >= this.windowMs) {
      const fresh = { used: 0, limit, deterministicAvoided: 0, cacheSaved: 0, windowStart: now };
      this.counters.set(scope, fresh);
      return fresh;
    }
    return cur;
  }

  public canConsume(scope: string, limit: number, now = Date.now()): boolean {
    const entry = this.ensure(scope, limit, now);
    return entry.used < entry.limit;
  }

  public recordCall(scope: string, limit: number, now = Date.now()): BudgetUsageSnapshot {
    const entry = this.ensure(scope, limit, now);
    entry.used += 1;
    return this.snapshot(scope, limit, now);
  }

  public recordSaved(scope: string, limit: number, kind: 'deterministic' | 'cache', now = Date.now()): void {
    const entry = this.ensure(scope, limit, now);
    if (kind === 'deterministic') entry.deterministicAvoided += 1;
    else entry.cacheSaved += 1;
  }

  public snapshot(scope: string, limit: number, now = Date.now()): BudgetUsageSnapshot {
    const entry = this.ensure(scope, limit, now);
    return {
      scope,
      used: entry.used,
      limit: entry.limit,
      deterministicAvoided: entry.deterministicAvoided,
      cacheSaved: entry.cacheSaved,
      remaining: Math.max(0, entry.limit - entry.used),
    };
  }
}
