import { NextRequest, NextResponse } from 'next/server';
import type { BriefingWeather } from '@/lib/hoje/dailyBriefing';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const WEATHER_LABELS: Record<number, string> = {
  0: 'Céu limpo',
  1: 'Poucas nuvens',
  2: 'Parcialmente nublado',
  3: 'Nublado',
  45: 'Neblina',
  48: 'Neblina',
  51: 'Garoa leve',
  53: 'Garoa',
  55: 'Garoa forte',
  61: 'Chuva fraca',
  63: 'Chuva moderada',
  65: 'Chuva forte',
  80: 'Pancadas de chuva',
  81: 'Pancadas moderadas',
  82: 'Temporal',
  95: 'Trovoadas',
  96: 'Trovoadas com granizo',
  99: 'Temporal com granizo',
};

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: false });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: { 'Cache-Control': 'no-store' } });
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'clima_get',
    windowSeconds: 60,
    maxHits: 30,
    failClosed: false,
  });
  if (!rl.allowed) {
    return NextResponse.json({ ok: false, error: rl.error }, { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } });
  }

  try {
    const url =
      'https://api.open-meteo.com/v1/forecast?latitude=-23.1864&longitude=-46.8842&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=America%2FSao_Paulo&forecast_days=1';
    const resp = await fetch(url, { next: { revalidate: 1800 } });
    if (!resp.ok) throw new Error('Clima indisponível');
    const data = await resp.json();

    const code = Number(data?.current?.weather_code ?? 0);
    const temp = Math.round(Number(data?.current?.temperature_2m ?? 0));
    const wind = Math.round(Number(data?.current?.wind_speed_10m ?? 0));
    const max = Math.round(Number(data?.daily?.temperature_2m_max?.[0] ?? temp));
    const min = Math.round(Number(data?.daily?.temperature_2m_min?.[0] ?? temp));
    const rainProb = Number(data?.daily?.precipitation_probability_max?.[0] ?? 0);
    const isAlert = rainProb >= 70 || wind >= 40 || code >= 80;

    const forecastDate = data?.daily?.time?.[0];
    const currentDate = data?.current?.time?.slice(0, 10);
    const weatherCode = data?.current?.weather_code;
    const city = 'Jundiaí · SP';
    const briefingWeather: BriefingWeather | null = typeof forecastDate === 'string' ? {
      date: forecastDate,
      city,
      temperatureC: currentDate === forecastDate && typeof data.current.temperature_2m === 'number' ? temp : null,
      condition: currentDate === forecastDate && typeof weatherCode === 'number' ? WEATHER_LABELS[weatherCode] : null,
      rainProbability: typeof data.daily.precipitation_probability_max?.[0] === 'number' ? rainProb : null,
    } : null;

    return NextResponse.json({
      ok: true,
      briefingWeather,
      city,
      temp,
      min,
      max,
      rainProb,
      wind,
      label: WEATHER_LABELS[code] || 'Tempo variável',
      isAlert,
      updatedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
