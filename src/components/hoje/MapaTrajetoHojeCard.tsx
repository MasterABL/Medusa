'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';
import { useShell } from '@/context/ShellContext';
import { trackMedusaSignal } from '@/lib/learning/medusaLearner';
import { speakAsMascot } from '@/components/conselho/MascotesIA';

const HOME_ADDRESS = 'Rua Pastor Luís Gonçalves Albano, Parque Residencial Jundiaí, Jundiaí - SP';

const DEFAULT_PLACES = [
  { label: 'Casa', address: HOME_ADDRESS },
  { label: 'TOPPAN', address: 'Inapel Jundiaí, Jundiaí - SP' },
  { label: 'Faculdade', address: 'Universidade Cruzeiro do Sul, Jundiaí - SP' },
  { label: 'Maxi Shopping', address: 'Maxi Shopping Jundiaí, Av. Antônio Frederico Ozanan, 6000, Jundiaí - SP' },
];

type TravelMode = 'TRANSIT' | 'DRIVE' | 'WALK';

interface PlaceSuggestion {
  label: string;
  secondaryText: string;
  address: string;
  source: 'saved' | 'google_places' | 'photon';
  visitCount?: number;
}

interface SavedPlace {
  id: string;
  label: string;
  address: string;
  visit_count: number;
  is_favorite: boolean;
}

interface ContextualTip {
  key: string;
  title: string;
  subtitle: string;
  searchQuery: string;
}

interface RouteMetric {
  durationText: string;
  distanceText: string;
  updatedAt: number;
}

interface MapaTrajetoHojeCardProps {
  weatherTemp?: number | null;
  onClose?: () => void;
  prominent?: boolean;
}

export function MapaTrajetoHojeCard({ weatherTemp, onClose, prominent = false }: MapaTrajetoHojeCardProps) {
  const { setIslandActivity, triggerIslandNotification } = useShell();

  const [origin, setOrigin] = useState(HOME_ADDRESS);
  const [destination, setDestination] = useState('');
  const [destinationLabel, setDestinationLabel] = useState('');
  const [mode, setMode] = useState<TravelMode>('TRANSIT');
  const [locating, setLocating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [metric, setMetric] = useState<RouteMetric | null>(null);
  const [routeActive, setRouteActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(true);

  const [phoneLoc, setPhoneLoc] = useState<{
    latitude: number;
    longitude: number;
    place_label?: string | null;
  } | null>(null);

  // Autocomplete inteligente (Google Places com bias no GPS em Jundiaí + lugares salvos!)
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [savedPlaces, setSavedPlaces] = useState<SavedPlace[]>([]);
  const [contextualTip, setContextualTip] = useState<ContextualTip | null>(null);
  const [tipDismissed, setTipDismissed] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/android/location', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!alive || !data?.ok || !data.location) return;
        setPhoneLoc(data.location);
        if (Number.isFinite(data.location.latitude) && Number.isFinite(data.location.longitude)) {
          setOrigin(`${Number(data.location.latitude).toFixed(6)}, ${Number(data.location.longitude).toFixed(6)}`);
        }
      })
      .catch(() => null);

    const tempQuery = typeof weatherTemp === 'number' ? `&temp=${Math.round(weatherTemp)}` : '';
    fetch(`/api/maps/places?mode=saved${tempQuery}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!alive || !data?.ok) return;
        if (Array.isArray(data.savedPlaces)) setSavedPlaces(data.savedPlaces);
        if (data.contextualTip) setContextualTip(data.contextualTip);
      })
      .catch(() => null);

    return () => {
      alive = false;
    };
  }, [weatherTemp]);

  const handleDestinationChange = (val: string) => {
    setDestination(val);
    setDestinationLabel(val.split(',')[0]);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    const trimmed = val.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setSearchingPlaces(true);
      try {
        const latQ = phoneLoc?.latitude ? `&lat=${phoneLoc.latitude}&lng=${phoneLoc.longitude}` : '';
        const res = await fetch(`/api/maps/places?q=${encodeURIComponent(trimmed)}${latQ}`, { cache: 'no-store' });
        const data = await res.json();
        if (res.ok && data.ok && Array.isArray(data.suggestions)) {
          setSuggestions(data.suggestions);
          setShowSuggestions(data.suggestions.length > 0);
        }
      } catch {
        setSuggestions([]);
      } finally {
        setSearchingPlaces(false);
      }
    }, 240);
  };

  const calculateRoute = useCallback(
    async (overrideDest?: string, overrideLabel?: string, autoSpeakAndStart = false) => {
      const targetDest = (overrideDest ?? destination).trim();
      const targetLabel = (overrideLabel ?? destinationLabel) || targetDest.split(',')[0];
      if (!origin.trim() || !targetDest) return;

      setLoading(true);
      setError(null);
      setShowSuggestions(false);
      playFeedback('action');

      try {
        const res = await fetch('/api/routes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            origin: origin.trim(),
            destination: targetDest,
            travelMode: mode,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data?.ok) {
          setError(data?.error || 'Não foi possível calcular o trajeto agora.');
          return;
        }

        const entry: RouteMetric = {
          durationText: String(data.durationText || '—'),
          distanceText: String(data.distanceText || '—'),
          updatedAt: Date.now(),
        };
        setMetric(entry);
        playFeedback('success');

        // Salva automaticamente o lugar visitado na memória do Medusa!
        void fetch('/api/maps/places', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ label: targetLabel, address: targetDest }),
        }).catch(() => null);
        trackMedusaSignal('place_visit', 'maps', targetLabel, { metadata: { address: targetDest, mode } });

        if (autoSpeakAndStart) {
          setRouteActive(true);
          const modeLabel = mode === 'TRANSIT' ? 'ônibus' : mode === 'WALK' ? 'a pé' : 'carro';
          setIslandActivity({
            title: `Trajeto · ${targetLabel}`,
            desc: `${entry.durationText} (${modeLabel}) · ${entry.distanceText}`,
            badge: 'NO CAMINHO',
            state: 'active',
          });
          triggerIslandNotification({
            title: `Trajeto iniciado · ${targetLabel}`,
            desc: `Tempo estimado: ${entry.durationText} (${modeLabel}).`,
            badge: 'MAPS',
            state: 'success',
            durationMs: 4500,
          });
          speakAsMascot(
            'gemini',
            `Trajeto iniciado para ${targetLabel}. Tempo estimado de ${entry.durationText} de ${modeLabel}, com ${entry.distanceText}. Bom caminho, Abimael!`,
            undefined,
            'maps-route-voice',
          );
          trackMedusaSignal('route_start', 'maps', targetLabel, { metadata: { mode, duration: entry.durationText } });
        }
      } catch {
        setError('Erro de conexão ao calcular a rota.');
      } finally {
        setLoading(false);
      }
    },
    [destination, destinationLabel, mode, origin, setIslandActivity, triggerIslandNotification],
  );

  const handleStopRoute = () => {
    setRouteActive(false);
    setIslandActivity(null);
    playFeedback('press');
  };

  const useCurrentLocation = async () => {
    setLocating(true);
    setError(null);
    playFeedback('action');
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
    } catch {}

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setOrigin(`${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`);
          setLocating(false);
          playFeedback('success');
        },
        () => {
          setError('Ative a localização no celular ou no navegador.');
          setLocating(false);
        },
        { enableHighAccuracy: true, timeout: 8000 },
      );
    } else {
      setLocating(false);
    }
  };

  const quickChips = savedPlaces.length > 0
    ? savedPlaces.slice(0, 5).map((p) => ({ label: p.label, address: p.address, visits: p.visit_count }))
    : DEFAULT_PLACES.map((p) => ({ label: p.label, address: p.address, visits: 0 }));

  const activeDest = destination.trim() || 'Maxi Shopping Jundiaí, Jundiaí - SP';
  const dirflg = mode === 'TRANSIT' ? 'r' : mode === 'WALK' ? 'w' : 'd';
  const embedSrc = `https://maps.google.com/maps?saddr=${encodeURIComponent(origin)}&daddr=${encodeURIComponent(activeDest)}&dirflg=${dirflg}&output=embed`;
  const externalMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(activeDest)}&travelmode=${mode === 'TRANSIT' ? 'transit' : mode === 'WALK' ? 'walking' : 'driving'}`;

  return (
    <section
      aria-label="Trajeto Inteligente"
      className={`rounded-2xl p-4 border shadow-calm flex flex-col gap-3 transition-all ${
        prominent
          ? 'bg-surface border-[#9ACBF5]/55 ring-1 ring-[#9ACBF5]/20'
          : 'bg-surface border-border/70'
      }`}
    >
      {/* Cabeçalho compacto */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="w-7 h-7 rounded-xl bg-[#9ACBF5]/20 text-[#3B74A6] dark:text-[#9ACBF5] flex items-center justify-center">
            <span className="material-symbols-outlined text-[17px]">near_me</span>
          </span>
          <h2 className="text-[14px] font-bold text-text-primary">Trajeto Inteligente</h2>
          {phoneLoc && (
            <span className="px-2 py-0.5 rounded-full bg-[#94DFC8]/20 text-[#2E7D6A] dark:text-[#94DFC8] text-[11px] font-medium">
              GPS: {phoneLoc.place_label || 'Jundiaí'}
            </span>
          )}
          {metric && (
            <span className="px-2.5 py-0.5 rounded-full bg-[#9ACBF5]/20 text-[#3B74A6] dark:text-[#9ACBF5] text-[11.5px] font-semibold">
              {metric.durationText} · {metric.distanceText}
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
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                mode === m.id
                  ? 'bg-[#94DFC8] text-[#10201B] font-semibold'
                  : 'bg-surface-secondary border border-border/60 text-text-secondary hover:text-text-primary'
              }`}
            >
              {m.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowMap((v) => !v)}
            className="px-2 py-1 rounded-lg bg-surface-secondary border border-border/60 text-[11px] text-text-secondary"
          >
            {showMap ? 'Ocultar' : 'Mapa'}
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              title="Recolher trajeto"
              className="p-1 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-secondary"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          )}
        </div>
      </div>

      {/* Sugestão contextual inteligente (clima + dia da semana + GPS) */}
      {contextualTip && !tipDismissed && (
        <div className="px-3 py-2 rounded-xl bg-[#F2CFA0]/18 dark:bg-[#F2CFA0]/12 border border-[#F2CFA0]/50 flex items-center justify-between gap-2 flex-wrap">
          <div className="min-w-0">
            <div className="text-[12px] font-semibold text-text-primary">{contextualTip.title}</div>
            <div className="text-[11px] text-text-secondary truncate">{contextualTip.subtitle}</div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setDestination(contextualTip.searchQuery);
                setDestinationLabel(contextualTip.searchQuery.split(',')[0]);
                trackMedusaSignal('accept', 'maps', contextualTip.key);
                void calculateRoute(contextualTip.searchQuery, contextualTip.searchQuery.split(',')[0], true);
              }}
              className="px-2.5 py-1 rounded-lg bg-[#94DFC8] text-[#10201B] text-[11px] font-semibold"
            >
              Ir pra lá
            </button>
            <button
              type="button"
              onClick={() => {
                setTipDismissed(true);
                trackMedusaSignal('dismiss', 'maps', contextualTip.key);
              }}
              className="px-2 py-1 rounded-lg text-[11px] text-text-muted hover:text-text-primary"
            >
              Agora não
            </button>
          </div>
        </div>
      )}

      {/* Inputs com Autocomplete inteligente em Jundiaí */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_1.3fr_auto] gap-2 items-start">
        <div className="flex items-center gap-1">
          <input
            type="text"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            placeholder="Origem (GPS atual)"
            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] text-text-primary outline-none focus:border-[#9ACBF5]"
          />
          <button
            type="button"
            onClick={useCurrentLocation}
            disabled={locating}
            title="Usar minha localização exata"
            className="p-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[#2E7D6A] dark:text-[#94DFC8] hover:border-[#94DFC8] shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]">my_location</span>
          </button>
        </div>

        <div className="relative">
          <input
            type="text"
            value={destination}
            onChange={(e) => handleDestinationChange(e.target.value)}
            onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void calculateRoute();
              }
            }}
            placeholder='Para onde vai? Ex.: "maxi", "sorveteria", "faculdade"...'
            className="w-full px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] text-text-primary outline-none focus:border-[#94DFC8]"
          />
          {searchingPlaces && (
            <span className="absolute right-2.5 top-2 text-[10.5px] text-text-muted">buscando...</span>
          )}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1 z-30 rounded-xl bg-surface border border-border shadow-xl overflow-hidden">
              {suggestions.map((s, idx) => (
                <button
                  key={`${s.address}-${idx}`}
                  type="button"
                  onClick={() => {
                    setDestination(s.address);
                    setDestinationLabel(s.label);
                    setShowSuggestions(false);
                    void calculateRoute(s.address, s.label, false);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-surface-secondary/80 border-b border-border/40 last:border-b-0 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold text-text-primary truncate">{s.label}</div>
                    <div className="text-[10.5px] text-text-muted truncate">{s.secondaryText}</div>
                  </div>
                  {s.source === 'saved' && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#94DFC8]/20 text-[#2E7D6A] dark:text-[#94DFC8] shrink-0">
                      Salvo
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {!routeActive ? (
            <button
              type="button"
              disabled={loading || !destination.trim()}
              onClick={() => void calculateRoute(undefined, undefined, true)}
              className="btn-interactive px-3 py-1.5 rounded-xl bg-[#94DFC8] text-[#10201B] text-[12px] font-semibold flex items-center gap-1 disabled:opacity-50 shrink-0"
            >
              <span className="material-symbols-outlined text-[15px]">record_voice_over</span>
              <span>{loading ? '...' : 'Iniciar com voz'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopRoute}
              className="btn-interactive px-3 py-1.5 rounded-xl bg-[#F0A8B0] text-[#1C1416] text-[12px] font-semibold shrink-0"
            >
              Encerrar
            </button>
          )}
        </div>
      </div>

      {/* Lugares salvos / frequentes */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          {quickChips.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setDestination(p.address);
                setDestinationLabel(p.label);
                void calculateRoute(p.address, p.label, false);
              }}
              className="px-2.5 py-0.5 rounded-full bg-surface-secondary/75 border border-border/60 hover:border-[#94DFC8] text-[11px] text-text-secondary hover:text-text-primary"
            >
              {p.label}
              {p.visits > 1 ? ` (${p.visits}x)` : ''}
            </button>
          ))}
        </div>
        <a
          href={externalMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[11px] text-[#3B74A6] dark:text-[#9ACBF5] hover:underline font-medium"
        >
          Abrir no Google Maps ↗
        </a>
      </div>

      {error && <p className="text-[11.5px] text-[#B95C68] dark:text-[#F0A8B0]">{error}</p>}

      {showMap && (
        <div className="w-full h-[220px] sm:h-[250px] rounded-xl overflow-hidden border border-border/70 bg-surface-secondary">
          <iframe
            src={embedSrc}
            title="Mapa do trajeto"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="w-full h-full border-0"
          />
        </div>
      )}
    </section>
  );
}
