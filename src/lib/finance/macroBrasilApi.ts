/**
 * Conector leve BrasilAPI (taxas oficiais Selic, CDI, IPCA + feriados nacionais).
 * Origem: Dossiês técnicos Gemini (25/12/2026) — gratuito, sem API key, cache 24h no servidor.
 */

export interface BrasilMacroSnapshot {
  selic: number | null;
  cdi: number | null;
  ipca: number | null;
  nextHolidays: Array<{ date: string; name: string }>;
  fetchedAt: string;
  source: 'brasilapi' | 'fallback';
}

let memoryCache: { data: BrasilMacroSnapshot; expiresAt: number } | null = null;
const TTL_MS = 12 * 60 * 60 * 1000; // 12h in-memory cache on Node runtime

export async function getBrasilMacroSnapshot(): Promise<BrasilMacroSnapshot> {
  if (memoryCache && Date.now() < memoryCache.expiresAt) {
    return memoryCache.data;
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const year = new Date().getFullYear();
  const nextYear = year + 1;

  let selic: number | null = null;
  let cdi: number | null = null;
  let ipca: number | null = null;
  const holidays: Array<{ date: string; name: string }> = [];
  let anyLive = false;

  try {
    const [taxasRes, holCurrRes, holNextRes] = await Promise.allSettled([
      fetch('https://brasilapi.com.br/api/taxas/v1', {
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(4000),
      }),
      fetch(`https://brasilapi.com.br/api/feriados/v1/${year}`, {
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(4000),
      }),
      fetch(`https://brasilapi.com.br/api/feriados/v1/${nextYear}`, {
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(4000),
      }),
    ]);

    if (taxasRes.status === 'fulfilled' && taxasRes.value.ok) {
      const arr = (await taxasRes.value.json()) as Array<{ nome?: string; valor?: number }>;
      if (Array.isArray(arr)) {
        anyLive = true;
        for (const item of arr) {
          const name = String(item?.nome || '').toLowerCase();
          const val = typeof item?.valor === 'number' ? item.valor : Number(item?.valor);
          if (!Number.isFinite(val)) continue;
          if (name.includes('selic')) selic = val;
          else if (name.includes('cdi')) cdi = val;
          else if (name.includes('ipca')) ipca = val;
        }
      }
    }

    for (const r of [holCurrRes, holNextRes]) {
      if (r.status === 'fulfilled' && r.value.ok) {
        const arr = (await r.value.json()) as Array<{ date?: string; name?: string }>;
        if (Array.isArray(arr)) {
          anyLive = true;
          for (const h of arr) {
            if (h?.date && h?.name && h.date >= todayIso) {
              holidays.push({ date: String(h.date), name: String(h.name) });
            }
          }
        }
      }
    }
  } catch {
    // Graceful fallback — never block chat or finance routes
  }

  holidays.sort((a, b) => a.date.localeCompare(b.date));

  const snapshot: BrasilMacroSnapshot = {
    selic,
    cdi,
    ipca,
    nextHolidays: holidays.slice(0, 6),
    fetchedAt: new Date().toISOString(),
    source: anyLive ? 'brasilapi' : 'fallback',
  };

  if (anyLive) {
    memoryCache = { data: snapshot, expiresAt: Date.now() + TTL_MS };
  }
  return snapshot;
}

export function formatMacroContextBlock(snap: BrasilMacroSnapshot): string {
  const parts: string[] = [];
  const rates: string[] = [];
  if (snap.selic !== null) rates.push(`Selic ${snap.selic.toFixed(2).replace('.', ',')}% a.a.`);
  if (snap.cdi !== null) rates.push(`CDI ${snap.cdi.toFixed(2).replace('.', ',')}% a.a.`);
  if (snap.ipca !== null) rates.push(`IPCA ${snap.ipca.toFixed(2).replace('.', ',')}%`);
  if (rates.length > 0) parts.push(`Taxas oficiais BrasilAPI: ${rates.join(' · ')}`);
  if (snap.nextHolidays.length > 0) {
    const hols = snap.nextHolidays
      .slice(0, 4)
      .map((h) => `${h.date.slice(8, 10)}/${h.date.slice(5, 7)} (${h.name})`)
      .join(', ');
    parts.push(`Próximos feriados nacionais: ${hols}`);
  }
  return parts.join('\n');
}
