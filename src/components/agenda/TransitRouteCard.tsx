'use client';

import React, { useEffect, useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';

// Origem padrão sem expor endereço residencial no bundle cliente (Portão 2)
const HOME_ADDRESS = 'Jundiaí - SP';

const DESTINATIONS = [
  { id: 'inapel', label: 'TOPPAN (Trabalho)', address: 'TOPPAN Jundiaí, Jundiaí - SP', targetTime: '08:00' },
  { id: 'facul', label: 'Cruzeiro do Sul', address: 'Universidade Cruzeiro do Sul, Jundiaí - SP', targetTime: null },
  { id: 'centro', label: 'Centro / Exames', address: 'Centro, Jundiaí - SP', targetTime: null },
] as const;

type TravelMode = 'TRANSIT' | 'DRIVE';

interface CachedRoute {
  key: string;
  durationText: string;
  distanceText: string;
  updatedAt: number;
}

const STORAGE_KEY = 'medusa_transit_cache_v1';

export function TransitRouteCard() {
  const [destId, setDestId] = useState<string>('inapel');
  const [mode, setMode] = useState<TravelMode>('TRANSIT');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CachedRoute | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selected = DESTINATIONS.find((d) => d.id === destId) || DESTINATIONS[0];
  const currentKey = `${mode}:${selected.id}`;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, CachedRoute>;
        const hit = parsed?.[currentKey];
        if (hit && Date.now() - hit.updatedAt < 30 * 60 * 1000) {
          setResult(hit);
          return;
        }
      }
    } catch {}
    setResult(null);
  }, [currentKey]);

  const calculateRoute = async () => {
    setLoading(true);
    setError(null);
    playFeedback('action');
    try {
      const res = await fetch('/api/routes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin: HOME_ADDRESS,
          destination: selected.address,
          travelMode: mode,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setError(data?.error || 'Não foi possível calcular a rota agora.');
      } else {
        const entry: CachedRoute = {
          key: currentKey,
          durationText: String(data.durationText || '—'),
          distanceText: String(data.distanceText || '—'),
          updatedAt: Date.now(),
        };
        setResult(entry);
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          const map = raw ? (JSON.parse(raw) as Record<string, CachedRoute>) : {};
          map[currentKey] = entry;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
        } catch {}
        playFeedback('success');
      }
    } catch {
      setError('Não foi possível calcular a rota agora.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-3.5 rounded-xl bg-surface-secondary/50 border border-border/60 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="material-symbols-outlined text-[16px] text-medusa-primary">directions_bus</span>
          <span className="text-[12px] font-semibold text-text-primary truncate">Trajeto (Casa → Destino)</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setMode('TRANSIT')}
            className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium ${
              mode === 'TRANSIT' ? 'bg-medusa-primary text-[#1C2420]' : 'bg-surface border border-border/60 text-text-muted'
            }`}
          >
            Ônibus
          </button>
          <button
            type="button"
            onClick={() => setMode('DRIVE')}
            className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium ${
              mode === 'DRIVE' ? 'bg-medusa-primary text-[#1C2420]' : 'bg-surface border border-border/60 text-text-muted'
            }`}
          >
            Carro
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1 flex-wrap">
        {DESTINATIONS.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setDestId(d.id)}
            className={`px-2 py-0.5 rounded-full text-[10.5px] border transition-colors ${
              destId === d.id
                ? 'bg-medusa-primary/20 border-medusa-primary text-text-primary font-semibold'
                : 'bg-surface border-border/60 text-text-secondary'
            }`}
          >
            {d.label}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 text-[11.5px]">
          {result ? (
            <div className="space-y-0.5">
              <div className="font-mono font-semibold text-[#2A7A73] dark:text-medusa-primary">
                {result.durationText} · {result.distanceText}
              </div>
              {selected.targetTime && (
                <div className="text-[10.5px] text-text-muted">Meta: chegar {selected.targetTime}</div>
              )}
            </div>
          ) : (
            <span className="text-[11px] text-text-muted">Jundiaí → {selected.label}</span>
          )}
        </div>
        <button
          type="button"
          onClick={calculateRoute}
          disabled={loading}
          className="px-2.5 py-1 rounded-lg bg-medusa-primary text-[#1C2420] text-[11px] font-semibold shrink-0 disabled:opacity-60"
        >
          {loading ? 'Calculando...' : result ? 'Atualizar' : 'Calcular'}
        </button>
      </div>

      {error && <p className="text-[11px] text-rose-500">{error}</p>}
    </div>
  );
}
