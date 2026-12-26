import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';
import { autocompletePlacesPhoton, computeFreeOsmRoute, OPENFREEMAP_STYLES } from '@/lib/maps/hybridMaps';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export interface RouteTurnStep {
  instruction: string;
  distanceText: string;
  durationText: string;
  travelMode: string;
  transitLine?: string;
  departureStop?: string;
  arrivalStop?: string;
  numStops?: number;
}

const routeCache = new Map<string, { expiresAt: number; payload: unknown }>();
const CACHE_TTL_MS = 15 * 60 * 1000;

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: false });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401 });
  }
  const q = req.nextUrl.searchParams.get('q') || '';
  const suggestions = q.trim().length >= 3 ? await autocompletePlacesPhoton(q) : [];
  return NextResponse.json(
    {
      ok: true,
      suggestions,
      mapStyles: OPENFREEMAP_STYLES,
    },
    { headers: { 'Cache-Control': 'private, max-age=300' } },
  );
}

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status || 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'google_routes',
    windowSeconds: 60,
    maxHits: 12,
    globalMaxHits: 80,
    globalWindowSeconds: 86400,
    failClosed: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: rl.error },
      { status: rl.status, headers: { 'Retry-After': String(rl.retryAfter), 'Cache-Control': 'no-store' } },
    );
  }

  const apiKey = (process.env.GOOGLE_MAPS_API_KEY || '').trim();
  if (!apiKey) {
    return NextResponse.json(
      { ok: false, configured: false, error: 'GOOGLE_MAPS_API_KEY não configurada.' },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  try {
    const body = (await req.json()) as {
      origin?: string;
      destination?: string;
      travelMode?: string;
      includeSteps?: boolean;
    };
    const origin = String(body?.origin || 'Parque Residencial Jundiaí, Jundiaí - SP').trim().slice(0, 240);
    const destination = String(body?.destination || '').trim().slice(0, 240);
    const travelMode = String(body?.travelMode || 'TRANSIT').toUpperCase();
    const includeSteps = body?.includeSteps !== false;
    if (!destination) {
      return NextResponse.json({ ok: false, error: 'Destino obrigatório.' }, { status: 400 });
    }

    const allowedMode = ['TRANSIT', 'DRIVE', 'WALK'].includes(travelMode) ? travelMode : 'TRANSIT';
    const cacheKey = `v2:${allowedMode}:${includeSteps ? 'steps' : 'basic'}:${origin.toLowerCase()}->${destination.toLowerCase()}`;
    const cached = routeCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json(
        { ...(cached.payload as Record<string, unknown>), cached: true },
        { headers: { 'Cache-Control': 'no-store' } },
      );
    }

    // Google Routes API v2 com instruções passo a passo (ônibus/linhas/paradas + curvas de carro/a pé)!
    const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': includeSteps
          ? 'routes.duration,routes.distanceMeters,routes.localizedValues,routes.legs.steps.navigationInstruction,routes.legs.steps.localizedValues,routes.legs.steps.travelMode,routes.legs.steps.transitDetails'
          : 'routes.duration,routes.distanceMeters,routes.localizedValues',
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
      // Fallback gratuito OSRM para carro/a pé caso Google Routes oscile
      if (allowedMode === 'DRIVE' || allowedMode === 'WALK') {
        const freeRoute = await computeFreeOsmRoute(origin, destination, allowedMode);
        if (freeRoute) {
          const payload = {
            ok: true,
            configured: true,
            provider: freeRoute.provider,
            origin,
            destination,
            travelMode: allowedMode,
            durationText: freeRoute.durationText,
            distanceText: freeRoute.distanceText,
            distanceMeters: freeRoute.distanceMeters,
            steps: [] as RouteTurnStep[],
          };
          routeCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
          return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } });
        }
      }
      return NextResponse.json(
        { ok: false, configured: true, error: `Google Routes HTTP ${res.status}` },
        { status: 502, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const data = (await res.json()) as {
      routes?: Array<{
        duration?: string;
        distanceMeters?: number;
        localizedValues?: {
          duration?: { text?: string };
          distance?: { text?: string };
        };
        legs?: Array<{
          steps?: Array<{
            travelMode?: string;
            navigationInstruction?: { instructions?: string };
            localizedValues?: {
              distance?: { text?: string };
              staticDuration?: { text?: string };
            };
            transitDetails?: {
              stopDetails?: {
                departureStop?: { name?: string };
                arrivalStop?: { name?: string };
              };
              transitLine?: {
                nameShort?: string;
                name?: string;
              };
              stopCount?: number;
            };
          }>;
        }>;
      }>;
    };

    const route = data?.routes?.[0];
    if (!route) {
      return NextResponse.json({ ok: false, configured: true, error: 'Nenhuma rota encontrada.' }, { status: 404 });
    }

    const rawSteps = route.legs?.[0]?.steps || [];
    const steps: RouteTurnStep[] = rawSteps
      .map((st) => {
        const line = st.transitDetails?.transitLine?.nameShort || st.transitDetails?.transitLine?.name || undefined;
        const depStop = st.transitDetails?.stopDetails?.departureStop?.name || undefined;
        const arrStop = st.transitDetails?.stopDetails?.arrivalStop?.name || undefined;
        const rawInstr = st.navigationInstruction?.instructions?.trim();
        const fallbackInstr = line
          ? `Pegue a linha ${line}${depStop ? ` em ${depStop}` : ''}${arrStop ? ` até ${arrStop}` : ''}`
          : st.travelMode === 'WALK'
            ? 'Caminhe seguindo a rota'
            : 'Siga pela via indicada';

        return {
          instruction: rawInstr || fallbackInstr,
          distanceText: st.localizedValues?.distance?.text || '',
          durationText: st.localizedValues?.staticDuration?.text || '',
          travelMode: st.travelMode || allowedMode,
          transitLine: line,
          departureStop: depStop,
          arrivalStop: arrStop,
          numStops: st.transitDetails?.stopCount,
        };
      })
      .filter((s) => s.instruction.length > 0)
      .slice(0, 18);

    const payload = {
      ok: true,
      configured: true,
      origin,
      destination,
      travelMode: allowedMode,
      durationText: route?.localizedValues?.duration?.text || route?.duration || '',
      distanceText: route?.localizedValues?.distance?.text || '',
      distanceMeters: route?.distanceMeters ?? null,
      steps,
    };

    routeCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
    return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro em /api/routes' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
