/**
 * Singleflight + cache curto (15s) para POST /api/iahub { action: 'medusa_cloud_load' }.
 *
 * Elimina a duplicação de requisições idênticas no reload entre MedusaLiveProfileContext
 * e AgendaContext, preservando isolamento por sessão (limpável via clearMedusaCloudLoadCache).
 */

export interface MedusaCloudLoadResponse {
  ok?: boolean;
  liveProfile?: Record<string, unknown> | null;
  councilState?: { top3?: string[] } | null;
  googleCalendarEvents?: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

const DEFAULT_TTL_MS = 15_000;

interface CacheEntry {
  data: MedusaCloudLoadResponse;
  expiresAt: number;
  scopeKey: string;
}

let inflightByScope = new Map<string, Promise<MedusaCloudLoadResponse | null>>();
let cacheByScope = new Map<string, CacheEntry>();

export function clearMedusaCloudLoadCache(): void {
  inflightByScope = new Map();
  cacheByScope = new Map();
}

export async function fetchMedusaCloudLoad(options?: {
  force?: boolean;
  ttlMs?: number;
  scopeKey?: string;
  fetcher?: typeof fetch;
}): Promise<MedusaCloudLoadResponse | null> {
  const scopeKey = options?.scopeKey || 'owner-session';
  const ttlMs = options?.ttlMs ?? DEFAULT_TTL_MS;
  const fetchFn = options?.fetcher ?? fetch;
  const now = Date.now();

  if (!options?.force) {
    const cached = cacheByScope.get(scopeKey);
    if (cached && cached.expiresAt > now) {
      return cached.data;
    }
    const existing = inflightByScope.get(scopeKey);
    if (existing) {
      return existing;
    }
  }

  const run = (async (): Promise<MedusaCloudLoadResponse | null> => {
    try {
      const response = await fetchFn('/api/iahub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'medusa_cloud_load' }),
        signal: typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(12000) : undefined,
      });
      const data = (await response.json().catch(() => null)) as MedusaCloudLoadResponse | null;
      if (!response.ok || !data?.ok) {
        return null;
      }
      cacheByScope.set(scopeKey, {
        data,
        expiresAt: Date.now() + ttlMs,
        scopeKey,
      });
      return data;
    } catch {
      return null;
    } finally {
      inflightByScope.delete(scopeKey);
    }
  })();

  inflightByScope.set(scopeKey, run);
  return run;
}
