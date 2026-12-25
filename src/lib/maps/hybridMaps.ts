/**
 * Arquitetura Híbrida de Mapas & Rotas para Jundiaí/SP (Frente 4):
 * - Transporte público (ônibus Jundiaí): Google Maps Routes API (único com horários GTFS reais)
 * - Carro / A pé / Bicicleta: OSRM / OpenRouteService gratuito (economiza cota do Google Maps)
 * - Autocomplete de lugares: Photon Komoot (OSM gratuito ilimitado com viés geográfico em Jundiaí)
 * - Tiles vetoriais de mapa: OpenFreeMap (100% grátis, sem chave)
 */

export const JUNDIAI_CENTER = { lat: -23.1864, lon: -46.8842 };

export const OPENFREEMAP_STYLES = {
  light: 'https://tiles.openfreemap.org/styles/positron',
  liberty: 'https://tiles.openfreemap.org/styles/liberty',
  dark: 'https://tiles.openfreemap.org/styles/dark',
};

export interface PlaceSuggestion {
  label: string;
  city?: string;
  lat: number;
  lon: number;
  source: 'photon';
}

export async function autocompletePlacesPhoton(query: string): Promise<PlaceSuggestion[]> {
  const q = String(query || '').trim().slice(0, 120);
  if (q.length < 3) return [];

  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=${JUNDIAI_CENTER.lat}&lon=${JUNDIAI_CENTER.lon}&limit=6&lang=default`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      features?: Array<{
        geometry?: { coordinates?: [number, number] };
        properties?: { name?: string; street?: string; housenumber?: string; city?: string; district?: string; state?: string };
      }>;
    };
    return (data.features || [])
      .map((f) => {
        const coords = f.geometry?.coordinates;
        const p = f.properties || {};
        if (!coords || coords.length < 2) return null;
        const streetPart = [p.street, p.housenumber].filter(Boolean).join(', ');
        const main = p.name && streetPart && p.name !== p.street ? `${p.name} · ${streetPart}` : p.name || streetPart || p.district || '';
        const loc = [p.city || p.district, p.state].filter(Boolean).join(' - ');
        const label = [main, loc].filter(Boolean).join(', ');
        if (!label) return null;
        return {
          label,
          city: p.city || p.district,
          lon: coords[0],
          lat: coords[1],
          source: 'photon' as const,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  } catch {
    return [];
  }
}

export async function computeFreeOsmRoute(
  originText: string,
  destinationText: string,
  mode: 'DRIVE' | 'WALK',
): Promise<{
  ok: true;
  provider: 'osrm-free';
  durationText: string;
  distanceText: string;
  distanceMeters: number;
} | null> {
  try {
    const [origList, destList] = await Promise.all([
      autocompletePlacesPhoton(originText),
      autocompletePlacesPhoton(destinationText),
    ]);
    const o = origList[0];
    const d = destList[0];
    if (!o || !d) return null;

    const profile = mode === 'WALK' ? 'foot' : 'driving';
    const url = `https://router.project-osrm.org/route/v1/${profile}/${o.lon},${o.lat};${d.lon},${d.lat}?overview=false`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      routes?: Array<{ duration?: number; distance?: number }>;
    };
    const r = data.routes?.[0];
    if (!r || !Number.isFinite(r.duration) || !Number.isFinite(r.distance)) return null;

    const mins = Math.max(1, Math.round((r.duration || 0) / 60));
    const km = Math.round(((r.distance || 0) / 1000) * 10) / 10;
    return {
      ok: true,
      provider: 'osrm-free',
      durationText: mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${mins} min`,
      distanceText: km >= 1 ? `${String(km).replace('.', ',')} km` : `${Math.round(r.distance || 0)} m`,
      distanceMeters: Math.round(r.distance || 0),
    };
  } catch {
    return null;
  }
}
