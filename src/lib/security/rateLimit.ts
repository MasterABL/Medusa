import type { NextRequest } from 'next/server';
import { getClientIpHash } from './ownerAuthDb';

export interface RateLimitResult {
  allowed: boolean;
  hits: number;
  limit: number;
  retryAfter: number;
  status: number;
  error?: string;
}

/**
 * Atomic serverless-safe rate limiter backed by Supabase (private.medusa_rate_limits).
 * P0.6 Claude audit: memory maps do not hold across Vercel serverless instances.
 * Supports failClosed=true for login and billed/quota-bearing APIs.
 */
export async function checkAtomicRateLimit(
  req: NextRequest,
  options: {
    scope: string;
    windowSeconds: number;
    maxHits: number;
    globalMaxHits?: number;
    globalWindowSeconds?: number;
    failClosed?: boolean;
  },
): Promise<RateLimitResult> {
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
  const serverKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  const authSecret = (process.env.MEDUSA_AUTH_DB_SECRET || '').trim();
  const failClosed = options.failClosed ?? true;

  if (!supabaseUrl || !serverKey || !authSecret) {
    if (failClosed) {
      return {
        allowed: false,
        hits: options.maxHits,
        limit: options.maxHits,
        retryAfter: 30,
        status: 503,
        error: 'Proteção de taxa indisponível no servidor.',
      };
    }
    return { allowed: true, hits: 1, limit: options.maxHits, retryAfter: 0, status: 200 };
  }

  const ipHash = getClientIpHash(req);
  const runCheck = async (bucketKey: string, windowSeconds: number, maxHits: number) => {
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/medusa_rate_limit_check`, {
      method: 'POST',
      headers: {
        apikey: serverKey,
        Authorization: `Bearer ${serverKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        p_auth_secret: authSecret,
        p_bucket_key: bucketKey,
        p_window_seconds: windowSeconds,
        p_max_hits: maxHits,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      throw new Error(`RateLimit RPC HTTP ${res.status}`);
    }
    return (await res.json()) as {
      ok: boolean;
      allowed: boolean;
      hits: number;
      limit: number;
      retry_after: number;
    };
  };

  try {
    const perIp = await runCheck(`rl:${options.scope}:ip:${ipHash}`, options.windowSeconds, options.maxHits);
    if (!perIp.allowed) {
      return {
        allowed: false,
        hits: perIp.hits,
        limit: perIp.limit,
        retryAfter: perIp.retry_after || options.windowSeconds,
        status: 429,
        error: `Muitas requisições em ${options.scope}. Aguarde ${perIp.retry_after || options.windowSeconds}s.`,
      };
    }

    if (options.globalMaxHits && options.globalMaxHits > 0) {
      const globalWin = options.globalWindowSeconds || options.windowSeconds;
      const globalRes = await runCheck(`rl:${options.scope}:global`, globalWin, options.globalMaxHits);
      if (!globalRes.allowed) {
        return {
          allowed: false,
          hits: globalRes.hits,
          limit: globalRes.limit,
          retryAfter: globalRes.retry_after || globalWin,
          status: 429,
          error: `Cota global temporária atingida para ${options.scope}. Aguarde ${globalRes.retry_after || globalWin}s.`,
        };
      }
    }

    return {
      allowed: true,
      hits: perIp.hits,
      limit: perIp.limit,
      retryAfter: 0,
      status: 200,
    };
  } catch {
    if (failClosed) {
      return {
        allowed: false,
        hits: options.maxHits,
        limit: options.maxHits,
        retryAfter: 15,
        status: 503,
        error: 'Serviço de controle de taxa temporariamente indisponível.',
      };
    }
    return { allowed: true, hits: 1, limit: options.maxHits, retryAfter: 0, status: 200 };
  }
}
