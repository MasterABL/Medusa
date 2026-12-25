import { NextRequest, NextResponse } from 'next/server';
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
 * + Memória de lugares visitados/favoritos + Recomendação contextual (clima + dia da semana).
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

  const phoneCoords = await getLatestPhoneCoords();
  const lat = Number.isFinite(latParam) && latParam !== 0 ? latParam : phoneCoords.lat;
  const lng = Number.isFinite(lngParam) && lngParam !== 0 ? lngParam : phoneCoords.lng;

  const savedRows = await sbRest<SavedPlaceRow[]>(
    `medusa_saved_places?owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}&order=is_favorite.desc,visit_count.desc,last_visited_at.desc&limit=15`,
  ).catch(() => []);
  const saved = Array.isArray(savedRows) ? savedRows : [];

  if (mode === 'saved') {
    const tempParam = Number(req.nextUrl.searchParams.get('temp') || 24);
    const nowBrt = new Date(Date.now() - 3 * 3600 * 1000);
    const dow = nowBrt.getUTCDay();
    const hour = nowBrt.getUTCHours();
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
        key: `weekend-hot-${nowBrt.toISOString().slice(0, 10)}`,
        title: `Dia quente (${Math.round(tempParam)}°C) · Que tal uma sorveteria perto de você?`,
        subtitle: icePlaces[0]
          ? `Sugestão próxima: ${icePlaces[0].label} (${icePlaces[0].secondaryText})`
          : 'Encontrei opções refrescantes perto da sua localização atual em Jundiaí.',
        searchQuery: icePlaces[0]?.address || 'Sorveteria perto de mim, Jundiaí - SP',
        placeSuggestion: icePlaces[0] || null,
      };
    } else if (isWeekend && hour >= 8 && hour <= 11) {
      const parkPlaces = await searchGooglePlacesAutocomplete('parque caminhada', lat, lng);
      contextualTip = {
        key: `weekend-morning-${nowBrt.toISOString().slice(0, 10)}`,
        title: 'Manhã de fim de semana · Caminhada ou café perto de você?',
        subtitle: parkPlaces[0]
          ? `Perto de você: ${parkPlaces[0].label}`
          : 'Parque da Cidade ou Parque Eloy Chaves em Jundiaí.',
        searchQuery: parkPlaces[0]?.address || 'Parque da Cidade, Jundiaí - SP',
        placeSuggestion: parkPlaces[0] || null,
      };
    } else if (!isWeekend && hour >= 14 && hour <= 19) {
      contextualTip = {
        key: `weekday-afternoon-${nowBrt.toISOString().slice(0, 10)}`,
        title: 'Pós-expediente · Trajeto rápido salvo',
        subtitle: 'Quer calcular a volta pra Casa ou a ida pro Maxi Shopping / Faculdade?',
        searchQuery: 'Maxi Shopping Jundiaí, Jundiaí - SP',
        placeSuggestion: null,
      };
    }

    return NextResponse.json(
      {
        ok: true,
        coords: { lat, lng, placeLabel: phoneCoords.placeLabel },
        savedPlaces: saved,
        contextualTip,
      },
      { headers: NO_STORE },
    );
  }

  if (q.length < 2) {
    return NextResponse.json({ ok: true, suggestions: [] }, { headers: NO_STORE });
  }

  const qLower = q.toLowerCase();
  const savedMatches: PlaceSuggestion[] = saved
    .filter((p) => p.label.toLowerCase().includes(qLower) || p.address.toLowerCase().includes(qLower))
    .slice(0, 3)
    .map((p) => ({
      label: p.label,
      secondaryText: `Visitado ${p.visit_count}x · ${p.address}`,
      address: p.address,
      source: 'saved',
      visitCount: p.visit_count,
    }));

  // Tenta Google Places API (New) com bias exato na localização atual em Jundiaí!
  let remote = await searchGooglePlacesAutocomplete(q, lat, lng);
  if (remote.length === 0) {
    // Fallback inteligente adicionando "Jundiaí" caso o Photon seja usado
    remote = await searchPhotonBiased(q.toLowerCase().includes('jundia') ? q : `${q} Jundiaí`, lat, lng);
  }

  // Deduplica por endereço
  const seen = new Set(savedMatches.map((x) => x.address.toLowerCase()));
  const merged = [...savedMatches];
  for (const r of remote) {
    if (!seen.has(r.address.toLowerCase())) {
      seen.add(r.address.toLowerCase());
      merged.push(r);
    }
  }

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
