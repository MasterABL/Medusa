/**
 * Conector Macro Brasil (Frente 3 Finanças + Frente 4 Agenda):
 * - BrasilAPI: Selic, CDI, IPCA + Feriados Nacionais (gratuito, sem chave)
 * - BCB SGS: IPCA mensal recente (série 433, Banco Central)
 * - AwesomeAPI: Câmbio USD/BRL e EUR/BRL (100k req/mês grátis)
 * Cache em memória 12h + revalidação Next.js 24h (zero sobrecarga).
 */

import { getNowBrtParts } from '@/lib/dateBrt';

export interface BrasilMacroSnapshot {
  selic: number | null;
  cdi: number | null;
  ipca: number | null;
  ipcaLastMonth: { date: string; value: number } | null;
  usdBrl: number | null;
  eurBrl: number | null;
  nextHolidays: Array<{ date: string; name: string }>;
  fetchedAt: string;
  source: 'brasilapi' | 'fallback';
}

let memoryCache: { data: BrasilMacroSnapshot; expiresAt: number } | null = null;
const TTL_MS = 12 * 60 * 60 * 1000;

export async function getBrasilMacroSnapshot(): Promise<BrasilMacroSnapshot> {
  if (memoryCache && Date.now() < memoryCache.expiresAt) {
    return memoryCache.data;
  }

  const brt = getNowBrtParts();
  const todayIso = brt.todayIso;
  const year = brt.year;
  const nextYear = year + 1;

  let selic: number | null = null;
  let cdi: number | null = null;
  let ipca: number | null = null;
  let ipcaLastMonth: { date: string; value: number } | null = null;
  let usdBrl: number | null = null;
  let eurBrl: number | null = null;
  const holidays: Array<{ date: string; name: string }> = [];
  let anyLive = false;

  try {
    const [taxasRes, holCurrRes, holNextRes, fxRes, bcbIpcaRes] = await Promise.allSettled([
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
      fetch('https://economia.awesomeapi.com.br/last/USD-BRL,EUR-BRL', {
        next: { revalidate: 43200 },
        signal: AbortSignal.timeout(4000),
      }),
      fetch('https://api.bcb.gov.br/dados/serie/bcdata.sgs.433/dados/ultimos/1?formato=json', {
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

    if (fxRes.status === 'fulfilled' && fxRes.value.ok) {
      const fx = (await fxRes.value.json()) as {
        USDBRL?: { bid?: string };
        EURBRL?: { bid?: string };
      };
      const u = Number(fx?.USDBRL?.bid);
      const e = Number(fx?.EURBRL?.bid);
      if (Number.isFinite(u) && u > 0) {
        usdBrl = Math.round(u * 100) / 100;
        anyLive = true;
      }
      if (Number.isFinite(e) && e > 0) {
        eurBrl = Math.round(e * 100) / 100;
        anyLive = true;
      }
    }

    if (bcbIpcaRes.status === 'fulfilled' && bcbIpcaRes.value.ok) {
      const arr = (await bcbIpcaRes.value.json()) as Array<{ data?: string; valor?: string }>;
      if (Array.isArray(arr) && arr[0]?.valor) {
        const v = Number(arr[0].valor);
        if (Number.isFinite(v)) {
          ipcaLastMonth = { date: String(arr[0].data || ''), value: v };
          anyLive = true;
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
    ipcaLastMonth,
    usdBrl,
    eurBrl,
    nextHolidays: holidays.slice(0, 14),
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
  if (snap.usdBrl !== null) rates.push(`USD R$ ${snap.usdBrl.toFixed(2).replace('.', ',')}`);
  if (snap.eurBrl !== null) rates.push(`EUR R$ ${snap.eurBrl.toFixed(2).replace('.', ',')}`);
  if (rates.length > 0) parts.push(`Indicadores BrasilAPI/BCB/AwesomeAPI: ${rates.join(' · ')}`);
  if (snap.nextHolidays.length > 0) {
    const hols = snap.nextHolidays
      .slice(0, 4)
      .map((h) => `${h.date.slice(8, 10)}/${h.date.slice(5, 7)} (${h.name})`)
      .join(', ');
    parts.push(`Próximos feriados nacionais: ${hols}`);
  }
  return parts.join('\n');
}
