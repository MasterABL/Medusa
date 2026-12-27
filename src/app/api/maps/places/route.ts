import { NextRequest, NextResponse } from 'next/server';
import { getNowBrtParts } from '@/lib/dateBrt';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };
const JUNDIAI_DEFAULT = { lat: -23.18639, lng: -46.88417 };

interface SavedPlaceRow {
  id: string;
  label: string;
  address: string;
  category: string;
  latitude: number | null;
  longitude: number | null;
  visit_count: number;
  is_favorite: boolean;
  last_visited_at: string;
}

interface PlaceSuggestion {
  label: string;
  secondaryText: string;
  address: string;
  placeId?: string;
  source: 'saved' | 'google_places' | 'photon';
  visitCount?: number;
}

const JUNDIAI_KNOWN_PLACES: Array<{ label: string; secondaryText: string; address: string }> = [
  {
    label: 'Maxi Shopping',
    secondaryText: 'Av. Antônio Frederico Ozanan, 6000 · Jundiaí - SP',
    address: 'Maxi Shopping Jundiaí, Jundiaí - SP',
  },
  {
    label: 'JundiaíShopping',
    secondaryText: 'Av. Nove de Julho, 3333 · Jundiaí - SP',
    address: 'JundiaíShopping, Av. Nove de Julho, 3333, Jundiaí - SP',
  },
  {
    label: 'Terminal Vila Arens',
    secondaryText: 'Transporte público · Jundiaí - SP',
    address: 'Terminal Vila Arens, Jundiaí - SP',
  },
  {
    label: 'Terminal Central',
    secondaryText: 'Transporte público · Centro, Jundiaí - SP',
    address: 'Terminal Central, Jundiaí - SP',
  },
  {
    label: 'Rodoviária de Jundiaí',
    secondaryText: 'Terminal Rodoviário · Jundiaí - SP',
    address: 'Rodoviária de Jundiaí, Jundiaí - SP',
  },
  {
    label: 'Parque da Cidade',
    secondaryText: 'Lazer e caminhada · Jundiaí - SP',
    address: 'Parque da Cidade, Jundiaí - SP',
  },
  {
    label: 'Parque Eloy Chaves',
    secondaryText: 'Parque Botânico · Jundiaí - SP',
    address: 'Parque Botânico Eloy Chaves, Jundiaí - SP',
  },
  {
    label: 'Universidade Cruzeiro do Sul',
    secondaryText: 'Faculdade · Jundiaí - SP',
    address: 'Universidade Cruzeiro do Sul, Jundiaí - SP',
  },
  {
    label: 'TOPPAN Jundiaí',
    secondaryText: 'Trabalho · Jundiaí - SP',
    address: 'TOPPAN, Jundiaí - SP',
  },
  {
    label: 'Sabor de Minas',
    secondaryText: 'Restaurante · Jundiaí - SP',
    address: 'Sabor de Minas, Jundiaí - SP',
  },
  {
    label: 'Hospital São Vicente',
    secondaryText: 'Hospital de Caridade · Centro, Jundiaí - SP',
    address: 'Hospital São Vicente de Paulo, Jundiaí - SP',
  },
];

function normalizeSearch(s: string): string {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

async function getLatestPhoneCoords(): Promise<{ lat: number; lng: number; placeLabel: string | null }> {
  const rows = await sbRest<Array<{ latitude: number; longitude: number; place_label: string | null }>>(
    `android_device_locations?owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}&order=recorded_at.desc&select=latitude,longitude,place_label&limit=1`,
  ).catch(() => []);
  const first = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
  if (first && Number.isFinite(first.latitude) && Number.isFinite(first.longitude)) {
    return { lat: first.latitude, lng: first.longitude, placeLabel: first.place_label };
  }
  return { ...JUNDIAI_DEFAULT, placeLabel: 'Jundiaí' };
}

async function searchGooglePlacesAutocomplete(
  input: string,
  lat: number,
  lng: number,
): Promise<PlaceSuggestion[]> {
  const apiKey = (process.env.GOOGLE_MAPS_API_KEY || '').trim();
  if (!apiKey) return [];

  try {
    const res = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask':
          'suggestions.placePrediction.placeId,suggestions.placePrediction.text,suggestions.placePrediction.structuredFormat',
      },
      body: JSON.stringify({
        input,
        languageCode: 'pt-BR',
        regionCode: 'BR',
        locationBias: {
          circle: {
            center: { latitude: lat, longitude: lng },
            radius: 25000.0,
          },
        },
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) return [];
    const data = (await res.json()) as {
      suggestions?: Array<{
        placePrediction?: {
          placeId?: string;
          text?: { text?: string };
          structuredFormat?: {
            mainText?: { text?: string };
            secondaryText?: { text?: string };
          };
        };
      }>;
    };

    const out: PlaceSuggestion[] = [];
    for (const s of data.suggestions || []) {
      const p = s.placePrediction;
      const fullText = p?.text?.text?.trim();
      if (!fullText) continue;
      out.push({
        label: p?.structuredFormat?.mainText?.text?.trim() || fullText,
        secondaryText: p?.structuredFormat?.secondaryText?.text?.trim() || 'Jundiaí · SP',
        address: fullText,
        placeId: p?.placeId,
        source: 'google_places',
      });
    }
    return out.slice(0, 6);
  } catch {
    return [];
  }
}

async function searchPhotonBiased(input: string, lat: number, lng: number): Promise<PlaceSuggestion[]> {
  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(input)}&lat=${lat}&lon=${lng}&limit=5&lang=default`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      features?: Array<{
        properties?: { name?: string; street?: string; city?: string; state?: string };
      }>;
    };
    const out: PlaceSuggestion[] = [];
    for (const f of data.features || []) {
      const p = f.properties || {};
      const main = p.name || p.street || '';
      if (!main) continue;
      const secondary = [p.street !== main ? p.street : '', p.city || 'Jundiaí', p.state || 'SP']
        .filter(Boolean)
        .join(', ');
      out.push({
        label: main,
        secondaryText: secondary,
        address: secondary ? `${main}, ${secondary}` : `${main}, Jundiaí - SP`,
        source: 'photon',
      });
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Busca inteligente de lugares (Google Places API New com bias no GPS real do celular em Jundiaí!)
 * + Memória de lugares visitados/favoritos + Pontos conhecidos de Jundiaí desde a 1ª letra.
 */
export async function GET(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  const mode = req.nextUrl.searchParams.get('mode') || 'autocomplete';
  const q = (req.nextUrl.searchParams.get('q') || '').trim();
  const latParam = Number(req.nextUrl.searchParams.get('lat'));
  const lngParam = Number(req.nextUrl.searchParams.get('lng'));

  const hasValidQueryCoords =
    Number.isFinite(latParam) &&
    Number.isFinite(lngParam) &&
    latParam !== 0 &&
    lngParam !== 0 &&
    Math.abs(latParam) <= 90 &&
    Math.abs(lngParam) <= 180;

  let lat = latParam;
  let lng = lngParam;
  let placeLabel: string | null = 'Jundiaí';

  // Economiza ~200ms por tecla: só consulta Supabase se lat/lng não vierem válidos na query string
  if (!hasValidQueryCoords) {
    const phoneCoords = await getLatestPhoneCoords();
    lat = phoneCoords.lat;
    lng = phoneCoords.lng;
    placeLabel = phoneCoords.placeLabel;
  }

  const savedRows = await sbRest<SavedPlaceRow[]>(
    `medusa_saved_places?owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}&order=is_favorite.desc,visit_count.desc,last_visited_at.desc&limit=15`,
  ).catch(() => []);
  const saved = Array.isArray(savedRows) ? savedRows : [];

  if (mode === 'saved') {
    const tempParam = Number(req.nextUrl.searchParams.get('temp') || 24);
    const brt = getNowBrtParts();
    const dow = brt.dayOfWeek;
    const hour = brt.hour;
    const isWeekend = dow === 0 || dow === 6;

    let contextualTip: {
      key: string;
      title: string;
      subtitle: string;
      searchQuery: string;
      placeSuggestion: PlaceSuggestion | null;
    } | null = null;

    if (isWeekend && tempParam >= 26 && hour >= 12 && hour <= 20) {
      const icePlaces = await searchGooglePlacesAutocomplete('sorveteria', lat, lng);
      contextualTip = {
        key: `weekend-hot-${brt.todayIso}`,
        title: `Dia quente (${Math.round(tempParam)}°C) · Que tal um passeio refrescante?`,
        subtitle: icePlaces[0]
          ? `Sugestão próxima: ${icePlaces[0].label} (${icePlaces[0].secondaryText})`
          : 'Maxi Shopping Jundiaí ou Parque da Cidade para refrescar.',
        searchQuery: icePlaces[0]?.address || 'Maxi Shopping Jundiaí, Jundiaí - SP',
        placeSuggestion: icePlaces[0] || null,
      };
    } else if (isWeekend && hour >= 8 && hour <= 11) {
      const parkPlaces = await searchGooglePlacesAutocomplete('parque caminhada', lat, lng);
      contextualTip = {
        key: `weekend-morning-${brt.todayIso}`,
        title: 'Manhã de fim de semana · Caminhada ou café perto de você?',
        subtitle: parkPlaces[0]
          ? `Perto de você: ${parkPlaces[0].label}`
          : 'Parque da Cidade ou Parque Eloy Chaves em Jundiaí.',
        searchQuery: parkPlaces[0]?.address || 'Parque da Cidade, Jundiaí - SP',
        placeSuggestion: parkPlaces[0] || null,
      };
    } else if (!isWeekend && hour >= 14 && hour <= 19) {
      contextualTip = {
        key: `weekday-afternoon-${brt.todayIso}`,
        title: 'Pós-expediente · Trajeto rápido salvo',
        subtitle: 'Quer calcular a ida pro Maxi Shopping ou Faculdade?',
        searchQuery: 'Maxi Shopping Jundiaí, Jundiaí - SP',
        placeSuggestion: null,
      };
    }

    return NextResponse.json(
      {
        ok: true,
        coords: { lat, lng, placeLabel },
        savedPlaces: saved,
        contextualTip,
      },
      { headers: NO_STORE },
    );
  }

  if (q.length < 1) {
    return NextResponse.json({ ok: true, suggestions: [] }, { headers: NO_STORE });
  }

  const qNorm = normalizeSearch(q);
  const savedMatches: PlaceSuggestion[] = saved
    .filter((p) => normalizeSearch(p.label).includes(qNorm) || normalizeSearch(p.address).includes(qNorm))
    .slice(0, 4)
    .map((p) => ({
      label: p.label,
      secondaryText: `Visitado ${p.visit_count}x · ${p.address}`,
      address: p.address,
      source: 'saved',
      visitCount: p.visit_count,
    }));

  const knownMatches: PlaceSuggestion[] = JUNDIAI_KNOWN_PLACES.filter(
    (p) => normalizeSearch(p.label).includes(qNorm) || normalizeSearch(p.address).includes(qNorm),
  )
    .sort((a, b) => {
      const aStarts = normalizeSearch(a.label).startsWith(qNorm) ? 0 : 1;
      const bStarts = normalizeSearch(b.label).startsWith(qNorm) ? 0 : 1;
      return aStarts - bStarts;
    })
    .map((p) => ({
      label: p.label,
      secondaryText: p.secondaryText,
      address: p.address,
      source: 'saved' as const,
    }));

  const seen = new Set<string>();
  const merged: PlaceSuggestion[] = [];
  const pushUnique = (item: PlaceSuggestion) => {
    const key = normalizeSearch(item.address);
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(item);
    }
  };

  savedMatches.forEach(pushUnique);
  knownMatches.forEach(pushUnique);

  // 1 caractere: resposta instantânea com salvos + pontos conhecidos de Jundiaí (sem latência externa)
  if (q.length === 1) {
    return NextResponse.json(
      { ok: true, suggestions: merged.slice(0, 6), biasCoords: { lat, lng } },
      { headers: { 'Cache-Control': 'private, max-age=120' } },
    );
  }

  // >= 2 caracteres: mescla locais + Google Places / Photon
  let remote = await searchGooglePlacesAutocomplete(q, lat, lng);
  if (remote.length === 0) {
    remote = await searchPhotonBiased(qNorm.includes('jundia') ? q : `${q} Jundiaí`, lat, lng);
  }
  remote.forEach(pushUnique);

  return NextResponse.json(
    { ok: true, suggestions: merged.slice(0, 6), biasCoords: { lat, lng } },
    { headers: { 'Cache-Control': 'private, max-age=120' } },
  );
}

export async function POST(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  try {
    const body = (await req.json()) as {
      label?: string;
      address?: string;
      category?: string;
      isFavorite?: boolean;
    };
    const address = String(body.address || '').trim().slice(0, 240);
    if (!address) {
      return NextResponse.json({ ok: false, error: 'Endereço obrigatório.' }, { status: 400, headers: NO_STORE });
    }
    const label = String(body.label || address.split(',')[0]).trim().slice(0, 80);
    const category = String(body.category || 'geral').trim().slice(0, 40);

    const existing = await sbRest<SavedPlaceRow[]>(
      `medusa_saved_places?owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}&address=eq.${encodeURIComponent(address)}&limit=1`,
    ).catch(() => []);

    const prev = Array.isArray(existing) && existing.length > 0 ? existing[0] : null;
    const nextCount = prev ? (prev.visit_count || 1) + 1 : 1;
    const nextFav = typeof body.isFavorite === 'boolean' ? body.isFavorite : prev ? prev.is_favorite : false;

    await sbRest('medusa_saved_places?on_conflict=owner_key,address', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        owner_key: FINANCE_OWNER_KEY,
        label,
        address,
        category,
        visit_count: nextCount,
        is_favorite: nextFav,
        last_visited_at: new Date().toISOString(),
      },
    });

    return NextResponse.json({ ok: true, label, address, visitCount: nextCount }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao salvar lugar' },
      { status: 500, headers: NO_STORE },
    );
  }
}
