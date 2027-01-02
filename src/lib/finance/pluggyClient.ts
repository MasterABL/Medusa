// Server-only Pluggy API client (validated against docs.pluggy.ai Dez/2026)
// - POST /auth -> apiKey valid 2h (cached server-side with automatic refresh at 110 min)
// - POST /connect_token -> valid 30 min, options.clientUserId nested inside `options` (NEVER at root)
// - GET /accounts & GET /transactions -> strictly uses server apiKey + cursor-based pagination
// - PATCH /items/:id -> real refresh trigger

export const PLUGGY_BASE = 'https://api.pluggy.ai';
export const PLUGGY_CLIENT_USER_ID = 'abimael-medusa';

const API_KEY_TTL_MS = 110 * 60 * 1000; // 110 min (safe margin under Pluggy's 2h expiry)

let cachedApiKey: { token: string; expiresAt: number } | null = null;

export function resetPluggyKeyCacheForTests() {
  cachedApiKey = null;
}

export function isPluggyConfigured(): boolean {
  return Boolean((process.env.PLUGGY_CLIENT_ID || '').trim() && (process.env.PLUGGY_CLIENT_SECRET || '').trim());
}

export async function getPluggyApiKey(forceRefresh = false): Promise<string> {
  if (!forceRefresh && cachedApiKey && cachedApiKey.expiresAt > Date.now()) {
    return cachedApiKey.token;
  }

  const clientId = (process.env.PLUGGY_CLIENT_ID || '').trim();
  const clientSecret = (process.env.PLUGGY_CLIENT_SECRET || '').trim();
  if (!clientId || !clientSecret) {
    throw new Error('PLUGGY_CLIENT_ID ou PLUGGY_CLIENT_SECRET não configurados no servidor.');
  }

  const res = await fetch(`${PLUGGY_BASE}/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clientId, clientSecret }),
    cache: 'no-store',
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) {
    cachedApiKey = null;
    throw new Error(`Pluggy auth HTTP ${res.status}`);
  }

  const data = (await res.json()) as { apiKey?: string };
  if (!data?.apiKey) {
    cachedApiKey = null;
    throw new Error('Pluggy não retornou apiKey.');
  }

  cachedApiKey = {
    token: String(data.apiKey),
    expiresAt: Date.now() + API_KEY_TTL_MS,
  };
  return cachedApiKey.token;
}

async function pluggyFetch<T>(path: string, init: RequestInit = {}, retried = false): Promise<T> {
  const apiKey = await getPluggyApiKey(retried);
  const res = await fetch(`${PLUGGY_BASE}${path}`, {
    ...init,
    headers: {
      ...(init.headers || {}),
      'X-API-KEY': apiKey,
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });

  // Auto-renew API key once on 401/403 expiry
  if ((res.status === 401 || res.status === 403) && !retried) {
    cachedApiKey = null;
    return pluggyFetch<T>(path, init, true);
  }

  if (!res.ok) {
    throw new Error(`Pluggy ${path} HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export interface PluggyConnectTokenResponse {
  accessToken: string;
  connectUrl: string;
}

/**
 * Generates a short-lived Connect Token (30 min, single connection).
 * IMPORTANT (docs.pluggy.ai): clientUserId MUST live inside `options`.
 */
export async function createPluggyConnectToken(params: {
  itemId?: string;
  includeSandbox?: boolean;
  oauthRedirectUri?: string;
} = {}): Promise<PluggyConnectTokenResponse> {
  const redirectUri =
    params.oauthRedirectUri ||
    process.env.PLUGGY_OAUTH_REDIRECT_URI ||
    'https://medusa-livid-iota.vercel.app/#financas';

  const body: Record<string, unknown> = {
    options: {
      clientUserId: PLUGGY_CLIENT_USER_ID,
      oauthRedirectUri: redirectUri,
      // MUST be false: connector 200 (MeuPluggy / Pluggy Passport) sends empty parameters {}
      // and fails with HTTP 400 ITEM_USER_ALREADY_EXISTS on any 2nd bank authorization if true!
      avoidDuplicates: false,
    },
  };
  if (params.itemId) {
    body.itemId = params.itemId;
  }

  const data = await pluggyFetch<{ accessToken?: string }>('/connect_token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const accessToken = String(data?.accessToken || '');
  if (!accessToken) {
    throw new Error('Pluggy não retornou connect_token.');
  }

  const url = new URL('https://connect.pluggy.ai/');
  url.searchParams.set('connect_token', accessToken);
  if (params.includeSandbox) {
    url.searchParams.set('include_sandbox', 'true');
  }

  return {
    accessToken,
    connectUrl: url.toString(),
  };
}

export interface PluggyItemRaw {
  id: string;
  clientUserId?: string;
  status: string;
  executionStatus?: string;
  error?: { code?: string; message?: string } | null;
  lastUpdatedAt?: string | null;
  connector?: {
    id?: number;
    name?: string;
    primaryColor?: string;
    isSandbox?: boolean;
  };
}

export async function getPluggyItem(itemId: string): Promise<PluggyItemRaw> {
  return pluggyFetch<PluggyItemRaw>(`/items/${encodeURIComponent(itemId)}`);
}

export async function triggerPluggyItemRefresh(itemId: string): Promise<PluggyItemRaw> {
  return pluggyFetch<PluggyItemRaw>(`/items/${encodeURIComponent(itemId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
}

export interface PluggyAccountRaw {
  id: string;
  itemId: string;
  name: string;
  type: string;
  subtype?: string;
  balance: number;
  currencyCode?: string;
  creditData?: {
    creditLimit?: number;
    availableCreditLimit?: number;
    balanceCloseDate?: string | null;
    balanceDueDate?: string | null;
  } | null;
}

export interface PluggyBillRaw {
  id: string;
  dueDate: string;
  billClosingDate?: string | null;
  totalAmount: number;
  totalAmountCurrencyCode?: string;
  minimumPaymentAmount?: number | null;
  payments?: Array<{ amount?: number; paymentDate?: string; valueType?: string }>;
}

export async function getPluggyCreditCardBills(accountId: string): Promise<PluggyBillRaw[]> {
  try {
    const data = await pluggyFetch<{ results?: PluggyBillRaw[] }>(
      `/bills?accountId=${encodeURIComponent(accountId)}`,
    );
    return Array.isArray(data?.results) ? data.results : [];
  } catch {
    return [];
  }
}

export async function getPluggyAccounts(itemId: string): Promise<PluggyAccountRaw[]> {
  const data = await pluggyFetch<{ results?: PluggyAccountRaw[] }>(
    `/accounts?itemId=${encodeURIComponent(itemId)}`,
  );
  return Array.isArray(data?.results) ? data.results : [];
}

export interface PluggyTransactionRaw {
  id: string;
  accountId: string;
  description: string;
  amount: number;
  date: string;
  category?: string;
  type?: string;
  status?: string;
  currencyCode?: string;
}

export interface PluggyTransactionsPage {
  results: PluggyTransactionRaw[];
  nextCursor: string | null;
  total?: number;
}

/**
 * Fetches transactions strictly via server API key using Pluggy's current
 * cursor-based endpoint GET /v2/transactions (params: accountId, dateFrom, after).
 * Falls back to legacy GET /transactions only if v2 returns 404.
 */
export async function getPluggyTransactionsCursor(
  accountId: string,
  options: { cursor?: string | null; pageSize?: number; from?: string } = {},
): Promise<PluggyTransactionsPage> {
  async function legacyPage(page: number): Promise<PluggyTransactionsPage> {
    const qs = new URLSearchParams({
      accountId,
      page: String(page),
      pageSize: String(Math.min(50, Math.max(5, options.pageSize || 20))),
    });
    if (options.from) qs.set('from', options.from.slice(0, 10));
    const data = await pluggyFetch<{
      results?: PluggyTransactionRaw[];
      next?: string | null;
      nextCursor?: string | null;
      total?: number;
    }>(`/transactions?${qs.toString()}`);
    let nextPage: number | null = null;
    if (data.next) {
      const parsed = new URL(data.next, PLUGGY_BASE);
      const candidate = Number(parsed.searchParams.get('page'));
      if (!Number.isSafeInteger(candidate) || candidate <= page) {
        throw new Error('Invalid Pluggy legacy pagination.');
      }
      nextPage = candidate;
    }
    return {
      results: Array.isArray(data.results) ? data.results : [],
      nextCursor: nextPage ? `legacy-page:${nextPage}` : null,
      total: data.total,
    };
  }
  if (options.cursor?.startsWith('legacy-page:')) {
    const page = Number(options.cursor.slice('legacy-page:'.length));
    if (!Number.isSafeInteger(page) || page < 2) throw new Error('Invalid Pluggy page.');
    return legacyPage(page);
  }
  const qsV2 = new URLSearchParams();
  qsV2.set('accountId', accountId);
  if (options.from) qsV2.set('dateFrom', options.from.slice(0, 10));
  if (options.cursor) qsV2.set('after', options.cursor);

  try {
    const data = await pluggyFetch<{
      results?: PluggyTransactionRaw[];
      next?: string | null;
      nextCursor?: string | null;
      total?: number;
    }>(`/v2/transactions?${qsV2.toString()}`);

    // Pluggy v2 returns `next` as query string (e.g. "?after=xyz" or raw token) or `nextCursor`
    let nextCursor: string | null = data?.nextCursor || null;
    if (!nextCursor && typeof data?.next === 'string' && data.next.trim()) {
      const m = data.next.match(/[?&]after=([^&]+)/);
      nextCursor = m ? decodeURIComponent(m[1]) : data.next.trim();
    }

    return {
      results: Array.isArray(data?.results) ? data.results : [],
      nextCursor,
      total: data?.total,
    };
  } catch (err) {
    // Fallback to legacy v1 endpoint only if v2 is unavailable
    const msg = err instanceof Error ? err.message : '';
    if (!msg.includes('HTTP 404')) throw err;

    return legacyPage(1);
  }
}
