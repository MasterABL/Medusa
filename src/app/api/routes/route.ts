import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Cache simples em memória para proteger a cota diária de 100 chamadas do Google Maps
const routeCache = new Map<string, { expiresAt: number; payload: unknown }>();
const CACHE_TTL_MS = 15 * 60 * 1000;

export async function POST(req: NextRequest) {
  const apiKey = (process.env.GOOGLE_MAPS_API_KEY || '').trim();
  if (!apiKey) {
    return NextResponse.json(
      { ok: false, configured: false, error: 'GOOGLE_MAPS_API_KEY não configurada.' },
      { status: 200 },
    );
  }

  try {
    const body = await req.json();
    const origin = String(body?.origin || 'Parque Residencial Jundiaí, Jundiaí - SP').trim();
    const destination = String(body?.destination || '').trim();
    const travelMode = String(body?.travelMode || 'TRANSIT').toUpperCase();
    if (!destination) {
      return NextResponse.json({ ok: false, error: 'Destino obrigatório.' }, { status: 400 });
    }

    const allowedMode = ['TRANSIT', 'DRIVE', 'WALK'].includes(travelMode) ? travelMode : 'TRANSIT';
    const cacheKey = `${allowedMode}:${origin.toLowerCase()}->${destination.toLowerCase()}`;
    const cached = routeCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json({ ...(cached.payload as Record<string, unknown>), cached: true });
    }

    const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.localizedValues',
      },
      body: JSON.stringify({
        origin: { address: origin },
        destination: { address: destination },
        travelMode: allowedMode,
        languageCode: 'pt-BR',
        units: 'METRIC',
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, configured: true, error: `Google Routes HTTP ${res.status}` },
        { status: 502 },
      );
    }

    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route) {
      return NextResponse.json({ ok: false, configured: true, error: 'Nenhuma rota encontrada.' }, { status: 404 });
    }

    const payload = {
      ok: true,
      configured: true,
      origin,
      destination,
      travelMode: allowedMode,
      durationText: route?.localizedValues?.duration?.text || route?.duration || '',
      distanceText: route?.localizedValues?.distance?.text || '',
      distanceMeters: route?.distanceMeters ?? null,
    };

    routeCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro em /api/routes' },
      { status: 500 },
    );
  }
}
