'use client';

import {validOrigin} from '@/lib/maps/location';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';
import { useShell } from '@/context/ShellContext';
import { trackMedusaSignal } from '@/lib/learning/medusaLearner';
import { speakAsMascot } from '@/components/conselho/MascotesIA';

const DEFAULT_PLACES = [
  { label: 'TOPPAN', address: 'TOPPAN Jundiaí, Jundiaí - SP', secondaryText: 'Trabalho · Jundiaí' },
  { label: 'Faculdade', address: 'Universidade Cruzeiro do Sul, Jundiaí - SP', secondaryText: 'Faculdade · Jundiaí' },
  {
    label: 'Maxi Shopping',
    address: 'Maxi Shopping Jundiaí, Av. Antônio Frederico Ozanan, 6000, Jundiaí - SP',
    secondaryText: 'Av. Antônio Frederico Ozanan, 6000 · Jundiaí',
  },
];

const JUNDIAI_QUICK_PLACES: Array<{ label: string; address: string; secondaryText: string }> = [
  {
    label: 'Maxi Shopping',
    address: 'Maxi Shopping Jundiaí, Av. Antônio Frederico Ozanan, 6000, Jundiaí - SP',
    secondaryText: 'Av. Antônio Frederico Ozanan, 6000 · Jundiaí',
  },
  {
    label: 'JundiaíShopping',
    address: 'JundiaíShopping, Av. Nove de Julho, 3333, Jundiaí - SP',
    secondaryText: 'Av. Nove de Julho, 3333 · Jundiaí',
  },
  {
    label: 'TOPPAN Jundiaí',
    address: 'TOPPAN Jundiaí, Jundiaí - SP',
    secondaryText: 'Indústria · Jundiaí - SP',
  },
  {
    label: 'Universidade Cruzeiro do Sul',
    address: 'Universidade Cruzeiro do Sul, Jundiaí - SP',
    secondaryText: 'Faculdade · Jundiaí - SP',
  },
  {
    label: 'Terminal Vila Arens',
    address: 'Terminal Vila Arens, Jundiaí - SP',
    secondaryText: 'Terminal urbano · Vila Arens, Jundiaí',
  },
  {
    label: 'Terminal Central',
    address: 'Terminal Central de Jundiaí, Jundiaí - SP',
    secondaryText: 'Terminal urbano · Centro, Jundiaí',
  },
  {
    label: 'Rodoviária de Jundiaí',
    address: 'Terminal Rodoviário de Jundiaí, Av. Nove de Julho, 4000, Jundiaí - SP',
    secondaryText: 'Av. Nove de Julho, 4000 · Jundiaí',
  },
  {
    label: 'Parque da Cidade',
    address: 'Parque da Cidade de Jundiaí, Rod. João Cereser, Jundiaí - SP',
    secondaryText: 'Rod. João Cereser · Jundiaí',
  },
  {
    label: 'Parque Eloy Chaves',
    address: 'Parque Botânico Eloy Chaves, Jundiaí - SP',
    secondaryText: 'Eloy Chaves · Jundiaí',
  },
  {
    label: 'Sabor de Minas',
    address: 'Sabor de Minas, Jundiaí - SP',
    secondaryText: 'Restaurante · Jundiaí - SP',
  },
  {
    label: 'Hospital São Vicente',
    address: 'Hospital de Caridade São Vicente de Paulo, R. São Vicente de Paulo, 223, Jundiaí - SP',
    secondaryText: 'Centro · Jundiaí - SP',
  },
];

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function sanitizeRouteError(raw?: string | null): string {
  if (!raw) return 'Não foi possível calcular esse trajeto agora. Tente ajustar o endereço.';
  if (/\bhttp\b|status\s*\d{3}|fetch|networkerror|json|typeerror|unexpected/i.test(raw)) {
    return 'Não foi possível calcular esse trajeto agora. Tente outro meio de transporte ou ajuste o endereço.';
  }
  return raw;
}

type TravelMode = 'TRANSIT' | 'DRIVE' | 'WALK';

interface PlaceSuggestion {
  label: string;
  secondaryText: string;
  address: string;
  source: 'saved' | 'local' | 'google_places' | 'photon';
  visitCount?: number;
}

interface SavedPlace {
  label: string;
  address: string;
  visit_count: number;
  is_favorite: boolean;
}

interface RouteTurnStep {
  instruction: string;
  distanceText: string;
  durationText: string;
  travelMode: string;
  transitLine?: string;
  departureStop?: string;
  arrivalStop?: string;
  numStops?: number;
}

interface RouteMetric {
  durationText: string;
  distanceText: string;
  steps: RouteTurnStep[];
  updatedAt: number;
}

interface ContextualTip {
  key: string;
  title: string;
  subtitle: string;
  searchQuery: string;
}

interface MapaTrajetoHojeCardProps {
  weatherTemp?: number | null;
  initialDestination?: string;
  onClose?: () => void;
  prominent?: boolean;
}

export function MapaTrajetoHojeCard({
  weatherTemp,
  initialDestination,
  onClose,
  prominent = false,
}: MapaTrajetoHojeCardProps) {
  const { setIslandActivity, triggerIslandNotification } = useShell();

  const [origin, setOrigin] = useState('');
  const [originLabel, setOriginLabel] = useState('Escolha a origem');
  const [editingOrigin, setEditingOrigin] = useState(false);

  const [destination, setDestination] = useState(initialDestination || '');
  const [destinationLabel, setDestinationLabel] = useState(
    initialDestination ? initialDestination.split(',')[0] : '',
  );
  const [mode, setMode] = useState<TravelMode>('TRANSIT');
  const [locating, setLocating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [metric, setMetric] = useState<RouteMetric | null>(null);
  const [routeActive, setRouteActive] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [liveGpsWatching, setLiveGpsWatching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const routeRead = useRef<AbortController | null>(null);
  const chosenOrigin = useRef(false);
  // Autocomplete em Jundiaí (funciona tanto no Destino quanto na Origem se aberta!)
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [activeField, setActiveField] = useState<'dest' | 'origin' | null>(null);
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [savedPlaces, setSavedPlaces] = useState<SavedPlace[]>([]);
  const [contextualTip, setContextualTip] = useState<ContextualTip | null>(null);
  const [tipDismissed, setTipDismissed] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const placesAbortRef = useRef<AbortController | null>(null);
  const watchIdRef = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/android/location', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!alive || chosenOrigin.current || !data?.ok) return;
        if (validOrigin(data.location)) {
          setOrigin(`${Number(data.location.latitude).toFixed(6)}, ${Number(data.location.longitude).toFixed(6)}`);
          setOriginLabel(`${data.location.place_label || 'Sua localização'} (GPS)`);
        }
      })
      .catch(() => null);

    return () => {
      alive = false;
      routeRead.current?.abort();
      if (debounceRef.current) clearTimeout(debounceRef.current);
      placesAbortRef.current?.abort();
      if (watchIdRef.current !== null) navigator.geolocation?.clearWatch(watchIdRef.current);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const tempQuery = typeof weatherTemp === 'number' ? `&temp=${Math.round(weatherTemp)}` : '';
    fetch(`/api/maps/places?mode=saved${tempQuery}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!alive || !data?.ok) return;
        if (Array.isArray(data.savedPlaces)) setSavedPlaces(data.savedPlaces);
        setContextualTip(data.contextualTip ?? null);
      })
      .catch(() => null);

    return () => { alive = false; };
  }, [weatherTemp]);

  const buildLocalPlaceMatches = useCallback(
    (query: string): PlaceSuggestion[] => {
      const needle = normalizeSearch(query);
      if (!needle) return [];

      const candidates: PlaceSuggestion[] = [
        ...savedPlaces.map((p) => ({
          label: p.label,
          secondaryText: p.address,
          address: p.address,
          source: 'saved' as const,
          visitCount: p.visit_count,
        })),
        ...DEFAULT_PLACES.map((p) => ({
          label: p.label,
          secondaryText: p.secondaryText,
          address: p.address,
          source: 'local' as const,
        })),
        ...JUNDIAI_QUICK_PLACES.map((p) => ({
          label: p.label,
          secondaryText: p.secondaryText,
          address: p.address,
          source: 'local' as const,
        })),
      ];

      const seen = new Set<string>();
      const matched: Array<{ item: PlaceSuggestion; score: number }> = [];

      for (const item of candidates) {
        const key = normalizeSearch(item.label);
        const addrKey = normalizeSearch(item.address);
        if (seen.has(key) || seen.has(addrKey)) continue;

        const labelNorm = key;
        const secNorm = normalizeSearch(item.secondaryText);
        if (labelNorm.includes(needle) || addrKey.includes(needle) || secNorm.includes(needle)) {
          seen.add(key);
          seen.add(addrKey);
          const startsBonus = labelNorm.startsWith(needle) ? 20 : 0;
          const savedBonus = item.source === 'saved' ? 30 : 0;
          matched.push({ item, score: savedBonus + startsBonus });
        }
      }

      return matched
        .sort((a, b) => b.score - a.score)
        .map((m) => m.item)
        .slice(0, 6);
    },
    [savedPlaces],
  );

  const queryPlaces = (raw: string, field: 'dest' | 'origin') => {
    routeRead.current?.abort();
    routeRead.current = null;
    setLoading(false);
    setMetric(null);
    if (field === 'dest') {
      setDestination(raw);
      setDestinationLabel(raw.split(',')[0]);
    } else {
      chosenOrigin.current = true;
      setOrigin(raw);
      setOriginLabel(raw.split(',')[0] || 'Origem');
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    placesAbortRef.current?.abort();

    const trimmed = raw.trim();
    if (trimmed.length < 1) {
      setSuggestions([]);
      setActiveField(null);
      setSearchingPlaces(false);
      return;
    }

    // 1) Autocomplete INSTANTÂNEO (0ms, síncrono) já na 1ª letra
    const localMatches = buildLocalPlaceMatches(trimmed);
    setSuggestions(localMatches);
    setActiveField(field);

    // 2) Busca remota em paralelo (110ms) com AbortController — mescla sem apagar matches locais
    const controller = new AbortController();
    placesAbortRef.current = controller;
    debounceRef.current = setTimeout(async () => {
      setSearchingPlaces(true);
      try {
        const res = await fetch(`/api/maps/places?q=${encodeURIComponent(trimmed)}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        const data = await res.json();
        if (controller.signal.aborted) return;
        if (res.ok && data.ok && Array.isArray(data.suggestions)) {
          const remote: PlaceSuggestion[] = data.suggestions;
          const merged: PlaceSuggestion[] = [...localMatches];
          const existingKeys = new Set(
            localMatches.flatMap((m) => [normalizeSearch(m.label), normalizeSearch(m.address)]),
          );
          for (const r of remote) {
            const lk = normalizeSearch(r.label);
            const ak = normalizeSearch(r.address);
            if (!existingKeys.has(lk) && !existingKeys.has(ak)) {
              existingKeys.add(lk);
              existingKeys.add(ak);
              merged.push(r);
            }
          }
          setSuggestions(merged.slice(0, 7));
        }
      } catch {
        // Mantém matches locais instantâneos intactos em caso de abort/rede
      } finally {
        if (!controller.signal.aborted) setSearchingPlaces(false);
      }
    }, 110);
  };

  const speakStep = useCallback((step: RouteTurnStep, stepNumber: number, total: number) => {
    const clean = step.instruction.replace(/<[^>]+>/g, '');
    const extra = step.distanceText ? `, por ${step.distanceText}` : '';
    speakAsMascot(
      'gemini',
      `Passo ${stepNumber} de ${total}: ${clean}${extra}.`,
      undefined,
      'maps-step-voice',
    );
  }, []);

  const calculateRoute = useCallback(
    async (
      overrideDest?: string,
      overrideLabel?: string,
      autoStartLive = false,
      overrideMode?: TravelMode,
    ) => {
      const targetDest = (overrideDest ?? destination).trim();
      const targetLabel = (overrideLabel ?? destinationLabel) || targetDest.split(',')[0];
      const activeMode = overrideMode ?? mode;
      if (!origin.trim() || !targetDest) {
        if (!origin.trim()) setEditingOrigin(true);
        setError(!origin.trim() ? 'Escolha uma origem ou atualize o GPS.' : 'Digite o destino.');
        return;
      }

      routeRead.current?.abort();
      const controller = new AbortController();
      routeRead.current = controller;
      const deadline = setTimeout(() => controller.abort(),15000);
      setMetric(null);
      setLoading(true);
      setError(null);
      setActiveField(null);
      playFeedback('action');

      try {
        const res = await fetch('/api/routes', {
          signal:controller.signal,
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            origin: origin.trim(),
            destination: targetDest,
            travelMode: activeMode,
            includeSteps: true,
          }),
        });
        const data = await res.json();
        if (controller.signal.aborted) return;
        if (!res.ok || !data?.ok) {
          setError(sanitizeRouteError(data?.error));
          return;
        }

        const steps: RouteTurnStep[] = Array.isArray(data.steps) ? data.steps : [];
        const entry: RouteMetric = {
          durationText: String(data.durationText || '—'),
          distanceText: String(data.distanceText || '—'),
          steps,
          updatedAt: Date.now(),
        };
        setMetric(entry);
        setActiveStepIdx(0);
        playFeedback('success');

        if (autoStartLive) {
          setRouteActive(true);
          const modeLabel = activeMode === 'TRANSIT' ? 'ônibus' : activeMode === 'WALK' ? 'a pé' : 'carro';
          const firstInstr = steps[0]?.instruction || `Siga rumo a ${targetLabel}`;
          setIslandActivity({
            title: `Em rota · ${targetLabel}`,
            desc: `${entry.durationText} · ${firstInstr.slice(0, 48)}`,
            badge: 'AO VIVO',
            state: 'active',
          });
          triggerIslandNotification({
            title: `Trajeto ao vivo · ${targetLabel}`,
            desc: `${entry.durationText} (${modeLabel}) · ${entry.distanceText}`,
            badge: 'MAPS',
            state: 'success',
            durationMs: 4500,
          });
          speakAsMascot(
            'gemini',
            `Trajeto iniciado para ${targetLabel}. Tempo estimado de ${entry.durationText} de ${modeLabel}. Primeiro passo: ${firstInstr}. Bom caminho, Abimael!`,
            undefined,
            'maps-route-voice',
          );
          trackMedusaSignal('route_start', 'maps', 'route');

          // Liga acompanhamento de GPS ao vivo no dispositivo
          if (typeof navigator !== 'undefined' && navigator.geolocation) {
            if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
            chosenOrigin.current = true;
            setLiveGpsWatching(true);
            watchIdRef.current = navigator.geolocation.watchPosition(
              (pos) => {
                setOrigin(`${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`);
                setOriginLabel('GPS ao vivo');
              },
              () => setLiveGpsWatching(false),
              { enableHighAccuracy: true, maximumAge: 10000 },
            );
          }
        }
      } catch {
        if (routeRead.current === controller) setError('Trajeto indisponível. Confira a conexão e tente de novo.');
      } finally {
        clearTimeout(deadline);
        if (routeRead.current === controller) {
          routeRead.current = null;
          setLoading(false);
        }
      }
    },
    [destination, destinationLabel, mode, origin, setIslandActivity, triggerIslandNotification],
  );

  useEffect(() => {
    if (origin && !chosenOrigin.current && initialDestination && initialDestination.trim().length > 2) {
      void calculateRoute(initialDestination, initialDestination.split(',')[0], false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDestination, Boolean(origin)]);

  const handleAdvanceStep = () => {
    if (!metric || metric.steps.length === 0) return;
    const next = Math.min(metric.steps.length - 1, activeStepIdx + 1);
    setActiveStepIdx(next);
    playFeedback('press');
    const st = metric.steps[next];
    setIslandActivity({
      title: `Passo ${next + 1}/${metric.steps.length} · ${destinationLabel || 'Destino'}`,
      desc: st.instruction.slice(0, 56),
      badge: 'AO VIVO',
      state: 'active',
    });
    speakStep(st, next + 1, metric.steps.length);
  };

  const handleStopRoute = () => {
    setRouteActive(false);
    setLiveGpsWatching(false);
    setIslandActivity(null);
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    playFeedback('press');
  };

  const applyCurrentGpsLocation = async () => {
    chosenOrigin.current = true;
    setLocating(true);
    setError(null);
    playFeedback('action');
    try {
      const res = await fetch('/api/android/location', { cache: 'no-store' });
      const data = res.ok ? await res.json() : null;
      if (data?.ok && validOrigin(data.location)) {
        setOrigin(`${Number(data.location.latitude).toFixed(6)}, ${Number(data.location.longitude).toFixed(6)}`);
        setOriginLabel(`${data.location.place_label || 'GPS do celular'} (GPS)`);
        setEditingOrigin(false);
        setLocating(false);
        playFeedback('success');
        return;
      }
    } catch {}
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setOrigin(`${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`);
          setOriginLabel('Localização atual (GPS)');
          setEditingOrigin(false);
          setLocating(false);
          playFeedback('success');
        },
        () => {
          setError('Permita acesso ao GPS no celular ou navegador.');
          setLocating(false);
        },
        { enableHighAccuracy: true, timeout: 8000 },
      );
    } else {
      setError('GPS indisponível. Escolha a origem manualmente.');
      setLocating(false);
    }
  };

  const quickChips =
    savedPlaces.length > 0
      ? savedPlaces.slice(0, 6).map((p) => ({ label: p.label, address: p.address, visits: p.visit_count }))
      : DEFAULT_PLACES.map((p) => ({ label: p.label, address: p.address, visits: 0 }));

  const [saving,setSaving] = useState(false);
  const [visited,setVisited] = useState<string | null>(null);
  const activeDest = destination.trim();
  async function confirmVisit() {
    if (!activeDest || saving || visited === activeDest) return;
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/maps/places', {
        method:'POST', headers:{'Content-Type':'application/json'}, signal:AbortSignal.timeout(12000),
        body: JSON.stringify({address:activeDest,label:destinationLabel || activeDest.split(',')[0]}),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error();
      setVisited(activeDest);
      setSavedPlaces(prev => [{address:activeDest,label:result.label,visit_count:result.visitCount,
        is_favorite:prev.find(item=>item.address===activeDest)?.is_favorite ?? false},
        ...prev.filter(item=>item.address!==activeDest)]);
    } catch { setError('Visita sem confirmação. Consulte os lugares salvos.'); }
    finally { setSaving(false); }
  }
  const dirflg = mode === 'TRANSIT' ? 'r' : mode === 'WALK' ? 'w' : 'd';
  const embedSrc = `https://maps.google.com/maps?saddr=${encodeURIComponent(origin)}&daddr=${encodeURIComponent(activeDest)}&dirflg=${dirflg}&output=embed`;
  const externalMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(activeDest)}&travelmode=${mode === 'TRANSIT' ? 'transit' : mode === 'WALK' ? 'walking' : 'driving'}&dir_action=navigate`;

  return (
    <section
      aria-label="Trajeto Inteligente"
      className={`orbita-trip-card orbita-reveal min-w-0 rounded-2xl p-3 border flex flex-col gap-2.5 ${
        prominent ? 'bg-surface border-[#9ACBF5]/55 ring-1 ring-[#9ACBF5]/20' : 'bg-surface border-border/70'
      }`}
    >
      {/* Topo compacto */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="w-7 h-7 rounded-xl bg-[#9ACBF5]/22 text-[#3B74A6] dark:text-[#9ACBF5] flex items-center justify-center">
            <span className="material-symbols-outlined text-[17px]">near_me</span>
          </span>
          <h2 className="text-[14px] font-bold text-text-primary">Trajeto</h2>
          {routeActive && (
            <span className="px-2 py-0.5 rounded-full bg-[#94DFC8] text-[#10201B] text-[10.5px] font-bold">
              AO VIVO{liveGpsWatching ? ' · GPS' : ''}
            </span>
          )}
          {metric && (
            <span className="px-2.5 py-0.5 rounded-full bg-[#9ACBF5]/22 text-[#2A5E8A] dark:text-[#9ACBF5] text-[11.5px] font-semibold">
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
              disabled={loading}
              aria-pressed={mode === m.id}
              type="button"
              onClick={() => {
                if (m.id === mode) return;
                setMode(m.id);
                if (destination.trim() && metric) {
                  void calculateRoute(destination, destinationLabel, routeActive, m.id);
                }
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                mode === m.id
                  ? 'bg-[#94DFC8] text-[#10201B] font-semibold'
                  : 'bg-surface-secondary border border-border/60 text-text-secondary hover:text-text-primary'
              }`}
            >
              {m.label}
            </button>
          ))}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              title="Recolher"
              className="p-1 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-secondary"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          )}
        </div>
      </div>

      {/* Origem clara em pílula (nunca confunde com o campo de destino!) */}
      <div className="flex items-center justify-between gap-2 flex-wrap text-[11.5px]">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-text-muted">Saindo de:</span>
          <span className="px-2 py-0.5 rounded-lg bg-[#94DFC8]/18 text-[#246657] dark:text-[#94DFC8] font-medium">
            {originLabel}
          </span>
          <button
            type="button"
            onClick={() => void applyCurrentGpsLocation()}
            disabled={locating}
            className="text-[#3B74A6] dark:text-[#9ACBF5] hover:underline font-medium"
          >
            {locating ? 'Atualizando GPS...' : 'Atualizar GPS'}
          </button>
          <span className="text-text-muted">·</span>
          <button
            type="button"
            onClick={() => setEditingOrigin((v) => !v)}
            className="text-text-secondary hover:text-text-primary underline"
          >
            {editingOrigin ? 'Fechar origem' : 'Mudar origem'}
          </button>
        </div>

        {activeDest && <a
          href={externalMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[11.5px] text-[#3B74A6] dark:text-[#9ACBF5] hover:underline font-semibold"
        >
          Abrir GPS 3D no Google Maps ↗
        </a>}
      </div>

      {/* Campo de origem opcional (com autocomplete!) */}
      {editingOrigin && (
        <div className="relative">
          <input
            type="text"
            value={origin}
            onChange={(e) => queryPlaces(e.target.value, 'origin')}
            placeholder="Digite outro endereço de partida..."
            className="w-full px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] text-text-primary outline-none focus:border-[#9ACBF5]"
          />
          {activeField === 'origin' && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1 z-40 rounded-xl bg-surface border border-border shadow-xl overflow-hidden">
              {suggestions.map((s, idx) => (
                <button
                  key={`orig-${s.address}-${idx}`}
                  type="button"
                  onClick={() => {
                    chosenOrigin.current = true;
                    setOrigin(s.address);
                    setOriginLabel(s.label);
                    setActiveField(null);
                    setEditingOrigin(false);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-surface-secondary/80 border-b border-border/40 last:border-b-0"
                >
                  <div className="text-[12px] font-semibold text-text-primary">{s.label}</div>
                  <div className="text-[10.5px] text-text-muted truncate">{s.secondaryText}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ÚNICA BARRA PRINCIPAL DE DESTINO + AUTOCOMPLETE EM JUNDIAÍ + INICIAR AO VIVO */}
      <div className="flex items-start gap-2 flex-wrap sm:flex-nowrap">
        <div className="relative flex-1 min-w-[min(100%,220px)]">
          <input
            type="text"
            value={destination}
            onChange={(e) => queryPlaces(e.target.value, 'dest')}
            onFocus={() => suggestions.length > 0 && setActiveField('dest')}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void calculateRoute(undefined, undefined, false);
              }
            }}
            placeholder='Para onde você vai? Digite "maxi", "sabor", "sorveteria"...'
            className="w-full px-3.5 py-2 rounded-xl bg-surface-secondary border border-border/80 text-[13px] text-text-primary outline-none focus:border-[#94DFC8]"
          />
          {searchingPlaces && (
            <span className="absolute right-3 top-2.5 text-[11px] text-text-muted">buscando em Jundiaí...</span>
          )}
          {activeField === 'dest' && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1 z-40 rounded-xl bg-surface border border-border shadow-2xl overflow-hidden">
              {suggestions.map((s, idx) => (
                <button
                  key={`dest-${s.address}-${idx}`}
                  type="button"
                  onClick={() => {
                    setDestination(s.address);
                    setDestinationLabel(s.label);
                    setActiveField(null);
                    void calculateRoute(s.address, s.label, false);
                  }}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-surface-secondary/80 border-b border-border/40 last:border-b-0 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-semibold text-text-primary truncate">{s.label}</div>
                    <div className="text-[11px] text-text-muted truncate">{s.secondaryText}</div>
                  </div>
                  {s.source === 'saved' && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#94DFC8]/22 text-[#246657] dark:text-[#94DFC8] shrink-0">
                      Salvo
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={loading || !destination.trim()}
          onClick={() => void calculateRoute(undefined, undefined, false)}
          className="px-3 py-2 rounded-xl bg-surface-secondary border border-border/70 hover:border-[#94DFC8] text-[12px] font-semibold text-text-primary disabled:opacity-45 shrink-0"
        >
          {loading ? '...' : 'Ver rota'}
        </button>

        {!routeActive ? (
          <button
            type="button"
            disabled={loading || !destination.trim()}
            onClick={() => void calculateRoute(undefined, undefined, true)}
            className="btn-interactive px-3.5 py-2 rounded-xl bg-[#94DFC8] text-[#10201B] text-[12px] font-bold flex items-center gap-1.5 disabled:opacity-45 shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]">navigation</span>
            <span>Iniciar com voz</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStopRoute}
            className="btn-interactive px-3.5 py-2 rounded-xl bg-[#F0A8B0] text-[#1C1416] text-[12px] font-bold shrink-0"
          >
            Encerrar
          </button>
        )}
      </div>

      {mode === 'TRANSIT' && metric && <p className="text-xs text-text-secondary">
        Se houver tempo no terminal, aproveite para revisar antes do embarque. No ônibus, só música.
      </p>}
      {/* Sugestão contextual (clima + dia da semana) */}
      {contextualTip && !tipDismissed && (
        <div className="px-3 py-2 rounded-xl bg-[#F2CFA0]/20 border border-[#C9964F]/45 flex items-center justify-between gap-2 flex-wrap">
          <div className="min-w-0">
            <div className="text-[12px] font-semibold text-text-primary">{contextualTip.title}</div>
            <div className="text-[11px] text-text-secondary truncate">{contextualTip.subtitle}</div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                const rawQuery = contextualTip.searchQuery.trim();
                const resolvedDest = /jundia[ií]/i.test(rawQuery) ? rawQuery : `${rawQuery}, Jundiaí - SP`;
                const resolvedLabel = rawQuery.split(',')[0].trim();
                setDestination(resolvedDest);
                setDestinationLabel(resolvedLabel);
                trackMedusaSignal('accept', 'maps', 'tip');
                void calculateRoute(resolvedDest, resolvedLabel, true);
              }}
              className="px-2.5 py-1 rounded-lg bg-[#94DFC8] text-[#10201B] text-[11px] font-semibold"
            >
              Iniciar pra lá
            </button>
            <button
              type="button"
              onClick={() => {
                setTipDismissed(true);
                trackMedusaSignal('dismiss', 'maps', 'tip');
              }}
              className="px-2 py-1 text-[11px] text-text-muted hover:text-text-primary"
            >
              Dispensar
            </button>
          </div>
        </div>
      )}

      {metric && activeDest && <button type="button" disabled={saving || visited===activeDest}
        className="self-start py-2 text-sm underline" onClick={confirmVisit}>
        {saving ? 'Salvando…' : visited===activeDest ? 'Visita registrada' : 'Estive aqui · registrar visita'}
      </button>}
      {/* Lugares salvos */}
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
            className="px-2.5 py-1 rounded-full bg-surface-secondary/75 border border-border/60 hover:border-[#94DFC8] text-[11.5px] text-text-secondary hover:text-text-primary"
          >
            {p.label}
            {p.visits > 1 ? ` · ${p.visits}x` : ''}
          </button>
        ))}
      </div>

      {error && <p role="status" className="orbita-trip-error text-xs font-medium">{error}</p>}

      {/* MAPA + GUIA PASSO A PASSO AO VIVO LADO A LADO */}
      <div className={`grid gap-3 ${metric && metric.steps.length > 0 ? 'grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]' : 'grid-cols-1'}`}>
        {metric && <div className="w-full h-[250px] sm:h-[290px] rounded-xl overflow-hidden border border-border/70 bg-surface-secondary">
          <iframe
            src={embedSrc}
            title="Mapa do trajeto"
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full h-full border-0"
          />
        </div>}

        {metric && metric.steps.length > 0 && (
          <div className="rounded-xl border border-border/70 bg-surface-secondary/40 p-3 flex flex-col justify-between gap-2 max-h-[290px]">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-border/50">
              <span className="text-[12px] font-bold text-text-primary">
                Passo a passo ({activeStepIdx + 1}/{metric.steps.length})
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => speakStep(metric.steps[activeStepIdx], activeStepIdx + 1, metric.steps.length)}
                  className="px-2 py-0.5 rounded-lg bg-[#C6B7F5]/25 text-text-primary text-[11px] font-medium flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[14px]">volume_up</span>
                  <span>Ouvir</span>
                </button>
                <button
                  type="button"
                  onClick={handleAdvanceStep}
                  disabled={activeStepIdx >= metric.steps.length - 1}
                  className="px-2 py-0.5 rounded-lg bg-[#94DFC8] text-[#10201B] text-[11px] font-semibold disabled:opacity-45"
                >
                  Próximo →
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
              {metric.steps.map((st, idx) => {
                const isCur = idx === activeStepIdx;
                return (
                  <button
                    key={`${idx}-${st.instruction.slice(0, 20)}`}
                    type="button"
                    onClick={() => {
                      setActiveStepIdx(idx);
                      if (routeActive) speakStep(st, idx + 1, metric.steps.length);
                    }}
                    className={`w-full text-left p-2 rounded-xl border transition-all ${
                      isCur
                        ? 'bg-[#94DFC8]/18 border-[#5EB89C]/60 text-text-primary'
                        : 'bg-surface/70 border-border/40 text-text-secondary hover:border-border'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[12px] font-medium leading-snug">
                        {st.transitLine ? `[Linha ${st.transitLine}] ` : ''}
                        {st.instruction}
                      </span>
                      {st.durationText && (
                        <span className="text-[10.5px] text-text-muted shrink-0">{st.durationText}</span>
                      )}
                    </div>
                    {(st.departureStop || st.arrivalStop) && (
                      <div className="text-[10.5px] text-text-muted mt-0.5">
                        {st.departureStop ? `Embarque: ${st.departureStop}` : ''}
                        {st.arrivalStop ? ` → Descer: ${st.arrivalStop}` : ''}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
