/**
 * Lightweight Supabase REST helper using NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.
 * Works across server and client without extra runtime bundle overhead.
 */

export function getSupabaseConfig() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  return {
    url,
    anonKey,
    isConfigured: Boolean(url && anonKey),
  };
}

export async function supabaseRest<T = unknown>(
  table: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    query?: string;
    body?: unknown;
    accessToken?: string;
    prefer?: string;
  } = {},
): Promise<{ ok: boolean; data: T | null; error?: string }> {
  const { url, anonKey, isConfigured } = getSupabaseConfig();
  if (!isConfigured) {
    return { ok: false, data: null, error: 'Supabase não configurado.' };
  }

  const method = options.method || 'GET';
  const endpoint = `${url}/rest/v1/${table}${options.query ? `?${options.query}` : ''}`;

  try {
    const res = await fetch(endpoint, {
      method,
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${options.accessToken || anonKey}`,
        'Content-Type': 'application/json',
        ...(options.prefer ? { Prefer: options.prefer } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });

    if (!res.ok) {
      const errText = await res.text();
      return { ok: false, data: null, error: `Supabase HTTP ${res.status}: ${errText.slice(0, 160)}` };
    }

    if (res.status === 204) {
      return { ok: true, data: null };
    }
    const data = (await res.json()) as T;
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: err instanceof Error ? err.message : 'Erro de conexão com Supabase',
    };
  }
}
