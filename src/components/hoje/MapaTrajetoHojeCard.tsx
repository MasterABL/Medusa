'use client';

import React, { useEffect, useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';
import { useReactiveHighlight } from '@/lib/aiPanelBus';

const HOME_ADDRESS = 'Rua Pastor Luís Gonçalves Albano, Parque Residencial Jundiaí, Jundiaí - SP';

const QUICK_PLACES = [
  { label: 'Casa', address: HOME_ADDRESS },
  { label: 'Inapel (Trabalho)', address: 'Inapel Jundiaí, Jundiaí - SP' },
  { label: 'Cruzeiro do Sul', address: 'Universidade Cruzeiro do Sul, Jundiaí - SP' },
  { label: 'Centro / Exames', address: 'Centro, Jundiaí - SP' },
] as const;

type TravelMode = 'TRANSIT' | 'DRIVE' | 'WALK';

interface RouteMetric {
  durationText: string;
  distanceText: string;
  updatedAt: number;
}

const STORAGE_KEY = 'medusa_hoje_map_cache_v1';

export function MapaTrajetoHojeCard() {
  const highlight = useReactiveHighlight('hoje-maps');

  const [origin, setOrigin] = useState(HOME_ADDRESS);
  const [destination, setDestination] = useState('Inapel Jundiaí, Jundiaí - SP');
  const [mode, setMode] = useState<TravelMode>('TRANSIT');
  const [locating, setLocating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [metric, setMetric] = useState<RouteMetric | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(true);
  const [phoneLoc, setPhoneLoc] = useState<{
    latitude: number;
    longitude: number;
    place_label?: string | null;
    updated_at?: string;
  } | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/android/location', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!alive || !data?.ok || !data.location) return;
        setPhoneLoc(data.location);
      })
      .catch(() => null);
    return () => {
      alive = false;
    };
  }, []);

  const cacheKey = `${mode}:${origin.trim().toLowerCase()}->${destination.trim().toLowerCase()}`;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, RouteMetric>;
        const hit = parsed?.[cacheKey];
        if (hit && Date.now() - hit.updatedAt < 30 * 60 * 1000) {
          setMetric(hit);
          return;
        }
      }
    } catch {}
    setMetric(null);
  }, [cacheKey]);

  const useCurrentLocation = async () => {
    setLocating(true);
    setError(null);
    playFeedback('action');

    // 1. Tenta primeiro o GPS exato do celular Xiaomi (muito mais preciso do que navegador de desktop!)
    try {
      const res = await fetch('/api/android/location', { cache: 'no-store' });
      const data = res.ok ? await res.json() : null;
      if (data?.ok && data.location && Number.isFinite(data.location.latitude)) {
        const coords = `${Number(data.location.latitude).toFixed(6)}, ${Number(data.location.longitude).toFixed(6)}`;
        setPhoneLoc(data.location);
        setOrigin(coords);
        setLocating(false);
        playFeedback('success');
        return;
      }
    } catch {
      // Fallback para GPS do navegador
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setError('Ative a localização no app Medusa do celular ou no navegador.');
      setLocating(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
        setOrigin(coords);
        setLocating(false);
        playFeedback('success');
      },
      () => {
        setError('Permita acesso à localização no celular ou navegador para usar seu GPS exato.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const calculateRoute = async () => {
    if (!origin.trim() || !destination.trim()) return;
    setLoading(true);
    setError(null);
    playFeedback('action');
    try {
      const res = await fetch('/api/routes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin: origin.trim(),
          destination: destination.trim(),
          travelMode: mode,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setError(data?.error || 'Não foi possível calcular o tempo agora.');
      } else {
        const entry: RouteMetric = {
          durationText: String(data.durationText || '—'),
          distanceText: String(data.distanceText || '—'),
          updatedAt: Date.now(),
        };
        setMetric(entry);
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          const map = raw ? (JSON.parse(raw) as Record<string, RouteMetric>) : {};
          map[cacheKey] = entry;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
        } catch {}
        playFeedback('success');
      }
    } catch {
      setError('Erro ao consultar /api/routes.');
    } finally {
      setLoading(false);
    }
  };

  const parseMinutes = (txt: string): number | null => {
    const hMatch = txt.match(/(\d+)\s*h/i);
    const mMatch = txt.match(/(\d+)\s*min/i);
    if (!hMatch && !mMatch) return null;
    return (hMatch ? Number(hMatch[1]) * 60 : 0) + (mMatch ? Number(mMatch[1]) : 0);
  };

  const suggestedDeparture = (() => {
    if (!metric || !destination.toLowerCase().includes('inapel')) return null;
    const mins = parseMinutes(metric.durationText);
    if (!mins) return null;
    const departMin = Math.max(300, 8 * 60 - mins - 10); // 10 min margem de segurança
    const hh = String(Math.floor(departMin / 60)).padStart(2, '0');
    const mm = String(departMin % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  })();

  const dirflg = mode === 'TRANSIT' ? 'r' : mode === 'WALK' ? 'w' : 'd';
  const embedSrc = `https://maps.google.com/maps?saddr=${encodeURIComponent(origin)}&daddr=${encodeURIComponent(destination)}&dirflg=${dirflg}&output=embed`;
  const externalMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&travelmode=${mode === 'TRANSIT' ? 'transit' : mode === 'WALK' ? 'walking' : 'driving'}`;

  return (
    <section
      aria-label="Mapa e trajeto"
      className={`bg-surface rounded-2xl p-5 border shadow-calm flex flex-col gap-4 ${
        highlight ? (highlight.tone === 'urgent' ? 'medusa-breathe-urgent' : 'medusa-breathe-focus') : 'border-border/70'
      }`}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px] text-medusa-primary">map</span>
          <h2 className="text-[15px] font-semibold text-text-primary">Trajeto & Mapa</h2>
          {phoneLoc && (
            <span className="px-2 py-0.5 rounded-full bg-[#9ACBF5]/20 text-[#3B74A6] dark:text-[#9ACBF5] text-[11px] font-medium">
              Celular: {phoneLoc.place_label || 'GPS ativo'}
            </span>
          )}
          {metric && (
            <span className="px-2.5 py-0.5 rounded-full bg-medusa-primary/15 text-[#2A7A73] dark:text-medusa-primary text-[12px] font-mono font-semibold">
              {metric.durationText} · {metric.distanceText}
            </span>
          )}
          {suggestedDeparture && (
            <span className="px-2.5 py-0.5 rounded-full bg-medusa-accent/20 text-text-primary text-[11.5px] font-mono font-semibold">
              Sair até {suggestedDeparture} (chegar 08:00)
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { id: 'TRANSIT', label: 'Ônibus' },
              { id: 'DRIVE', label: 'Carro' },
              { id: 'WALK', label: 'A pé' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`px-2.5 py-1 rounded-xl text-[11.5px] font-medium transition-colors ${
                mode === m.id
                  ? 'bg-medusa-primary text-[#1C2420] font-semibold'
                  : 'bg-surface-secondary border border-border/60 text-text-secondary hover:text-text-primary'
              }`}
            >
              {m.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowMap((v) => !v)}
            className="px-2.5 py-1 rounded-xl bg-surface-secondary border border-border/60 text-[11.5px] text-text-secondary hover:text-text-primary"
          >
            {showMap ? 'Ocultar mapa' : 'Ver mapa'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-2 items-center">
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            placeholder="Origem"
            className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-surface-secondary border border-border/70 text-[12px] text-text-primary outline-none focus:border-medusa-primary"
          />
          <button
            type="button"
            onClick={useCurrentLocation}
            disabled={locating}
            title="Usar minha localização atual (GPS)"
            className="px-2.5 py-2 rounded-xl bg-surface-secondary border border-border/70 text-text-primary hover:border-medusa-primary text-[11.5px] font-medium flex items-center gap-1 shrink-0"
          >
            <span className="material-symbols-outlined text-[16px] text-medusa-primary">my_location</span>
            <span className="hidden sm:inline">{locating ? 'GPS...' : 'GPS'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            const tmp = origin;
            setOrigin(destination);
            setDestination(tmp);
          }}
          title="Inverter origem e destino"
          className="p-2 rounded-xl bg-surface-secondary border border-border/60 text-text-secondary hover:text-text-primary justify-self-center"
        >
          <span className="material-symbols-outlined text-[16px]">swap_horiz</span>
        </button>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="Destino"
            className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-surface-secondary border border-border/70 text-[12px] text-text-primary outline-none focus:border-medusa-primary"
          />
          <button
            type="button"
            onClick={calculateRoute}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold shrink-0 disabled:opacity-60"
          >
            {loading ? '...' : 'Calcular'}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          {QUICK_PLACES.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setDestination(p.address)}
              className="px-2.5 py-1 rounded-full bg-surface-secondary/70 border border-border/60 hover:border-medusa-primary/60 text-[11px] text-text-secondary"
            >
              → {p.label}
            </button>
          ))}
        </div>
        <a
          href={externalMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[11.5px] text-medusa-primary hover:underline font-medium"
        >
          Abrir no Google Maps ↗
        </a>
      </div>

      {error && <p className="text-[11.5px] text-rose-500">{error}</p>}

      {showMap && (
        <div className="w-full h-[250px] sm:h-[290px] rounded-xl overflow-hidden border border-border/70 bg-surface-secondary">
          <iframe
            src={embedSrc}
            title="Mapa visual do trajeto"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="w-full h-full border-0"
          />
        </div>
      )}
    </section>
  );
}
