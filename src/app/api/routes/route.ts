import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';
import {
  autocompletePlacesPhoton,
  computeFreeOsmRoute,
  OPENFREEMAP_STYLES,
  toRoutesWaypoint,
} from '@/lib/maps/hybridMaps';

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

interface GoogleRouteResponse {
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
}

const routeCache = new Map<string, { expiresAt: number; payload: unknown }>();
const CACHE_TTL_MS = 15 * 60 * 1000;

async function fetchGoogleRoute(
  apiKey: string,
  origin: string,
  destination: string,
  mode: 'TRANSIT' | 'DRIVE' | 'WALK',
  includeSteps: boolean,
): Promise<{ ok: boolean; status: number; route?: NonNullable<GoogleRouteResponse['routes']>[number] }> {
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
      origin: toRoutesWaypoint(origin),
      destination: toRoutesWaypoint(destination),
      travelMode: mode,
      languageCode: 'pt-BR',
      units: 'METRIC',
    }),
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) {
    return { ok: false, status: res.status };
  }
  const data = (await res.json()) as GoogleRouteResponse;
  const route = data?.routes?.[0];
  if (!route) {
    return { ok: false, status: 404 };
  }
  return { ok: true, status: 200, route };
}

function mapRouteSteps(
  route: NonNullable<GoogleRouteResponse['routes']>[number],
  fallbackModeLabel: string,
): RouteTurnStep[] {
  const rawSteps = route.legs?.[0]?.steps || [];
  return rawSteps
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
        travelMode: st.travelMode || fallbackModeLabel,
        transitLine: line,
        departureStop: depStop,
        arrivalStop: arrStop,
        numStops: st.transitDetails?.stopCount,
      };
    })
    .filter((s) => s.instruction.length > 0)
    .slice(0, 18);
}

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
      { ok: false, configured: false, error: 'Serviço de rotas indisponível no momento.' },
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
    const origin = String(body?.origin || 'Jundiaí - SP').trim().slice(0, 240);
    const destination = String(body?.destination || '').trim().slice(0, 240);
    const travelMode = String(body?.travelMode || 'TRANSIT').toUpperCase();
    const includeSteps = body?.includeSteps !== false;
    if (!destination) {
      return NextResponse.json({ ok: false, error: 'Informe um destino para calcular a rota.' }, { status: 400 });
    }

    const allowedMode: 'TRANSIT' | 'DRIVE' | 'WALK' =
      travelMode === 'DRIVE' || travelMode === 'WALK' ? travelMode : 'TRANSIT';
    const cacheKey = `v3:${allowedMode}:${includeSteps ? 'steps' : 'basic'}:${origin.toLowerCase()}->${destination.toLowerCase()}`;
    const cached = routeCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json(
        { ...(cached.payload as Record<string, unknown>), cached: true },
        { headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const primary = await fetchGoogleRoute(apiKey, origin, destination, allowedMode, includeSteps);
    if (primary.ok && primary.route) {
      const payload = {
        ok: true,
        configured: true,
        origin,
        destination,
        travelMode: allowedMode,
        durationText: primary.route?.localizedValues?.duration?.text || primary.route?.duration || '',
        distanceText: primary.route?.localizedValues?.distance?.text || '',
        distanceMeters: primary.route?.distanceMeters ?? null,
        steps: mapRouteSteps(primary.route, allowedMode),
      };
      routeCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
      return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } });
    }

    // Fallback inteligente quando ônibus (TRANSIT) falha (400 ou 0 rotas): tenta Google DRIVE -> OSRM DRIVE
    if (allowedMode === 'TRANSIT') {
      const driveFallback = await fetchGoogleRoute(apiKey, origin, destination, 'DRIVE', includeSteps).catch(
        () => ({ ok: false, status: 500, route: undefined }),
      );
      if (driveFallback.ok && driveFallback.route) {
        const payload = {
          ok: true,
          configured: true,
          origin,
          destination,
          travelMode: 'DRIVE',
          requestedMode: 'TRANSIT',
          fallbackMode: 'DRIVE',
          fallbackNote: 'Sem linha de ônibus disponível para esse trecho agora — mostrando trajeto de carro como referência.',
          durationText: driveFallback.route?.localizedValues?.duration?.text || driveFallback.route?.duration || '',
          distanceText: driveFallback.route?.localizedValues?.distance?.text || '',
          distanceMeters: driveFallback.route?.distanceMeters ?? null,
          steps: mapRouteSteps(driveFallback.route, 'DRIVE'),
        };
        routeCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
        return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } });
      }

      const osmFallback = await computeFreeOsmRoute(origin, destination, 'DRIVE');
      if (osmFallback) {
        const payload = {
          ok: true,
          configured: true,
          provider: osmFallback.provider,
          origin,
          destination,
          travelMode: 'DRIVE',
          requestedMode: 'TRANSIT',
          fallbackMode: 'DRIVE',
          fallbackNote: 'Sem linha de ônibus disponível para esse trecho agora — mostrando trajeto de carro como referência.',
          durationText: osmFallback.durationText,
          distanceText: osmFallback.distanceText,
          distanceMeters: osmFallback.distanceMeters,
          steps: [] as RouteTurnStep[],
        };
        routeCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
        return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } });
      }

      return NextResponse.json(
        {
          ok: false,
          configured: true,
          error:
            'Não encontrei rota de ônibus para esse endereço agora. Tente escolher uma sugestão da lista ou mudar para Carro/A pé.',
        },
        { status: 404, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    // Fallback gratuito OSRM para carro/a pé caso Google Routes falhe
    const freeRoute = await computeFreeOsmRoute(origin, destination, allowedMode);
    if (freeRoute) {
      const payload = {
        ok: true,
        configured: true,
        provider: freeRoute.provider,
        origin,
        destination,
        travelMode: allowedMode,
        fallbackMode: allowedMode,
        durationText: freeRoute.durationText,
        distanceText: freeRoute.distanceText,
        distanceMeters: freeRoute.distanceMeters,
        steps: [] as RouteTurnStep[],
      };
      routeCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
      return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } });
    }

    return NextResponse.json(
      {
        ok: false,
        configured: true,
        error: 'Não encontrei rota para esse endereço agora. Tente escolher uma sugestão da lista.',
      },
      { status: 404, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: 'Não foi possível calcular a rota agora. Tente novamente em instantes.',
      },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
