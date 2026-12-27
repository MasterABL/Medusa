'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ContextPanelSection } from '@/components/shell/ContextPanelSection';
import { useShell } from '@/context/ShellContext';
import { trackMedusaSignal } from '@/lib/learning/medusaLearner';

interface PanelCockpit {
  agenda: {
    nextEvent: { id: string; title: string; timeLabel: string; location: string | null } | null;
    todayEvents: Array<{ id: string; title: string; timeLabel: string }>;
  };
  phone: {
    connected: boolean;
    placeLabel: string | null;
    batteryPct: number | null;
  };
}

interface LearnedProfile {
  totalSignals: number;
  topDomains: Array<{ domain: string; count: number }>;
  peakHourBrt: number | null;
}

interface ContextualTip {
  key: string;
  title: string;
  subtitle: string;
  searchQuery: string;
}

const DOMAIN_NAMES: Record<string, string> = {
  hoje: 'Hoje',
  financas: 'Finanças',
  educacao: 'Educação',
  maps: 'Trajetos',
  agenda: 'Agenda',
  conselho: 'Conselho',
  corpo: 'Corpo',
  email: 'E-mail',
};

/**
 * Painel lateral complementar da guia HOJE:
 * Compacto e sem repetir o que já ocupa destaque no palco central (água, tarefas e atalho de mapa).
 * Foco em: Linha do Dia enxuta dos próximos horários + Sugestão Contextual do momento + Padrão aprendido dos hábitos.
 */
export function TodayContextPanel() {
  const { setActiveRoute } = useShell();
  const [cockpit, setCockpit] = useState<PanelCockpit | null>(null);
  const [learned, setLearned] = useState<LearnedProfile | null>(null);
  const [tip, setTip] = useState<ContextualTip | null>(null);
  const [tipClosed, setTipClosed] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([
      fetch('/api/hoje/cockpit', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/api/learning/signal', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/api/maps/places?mode=saved', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([c, l, m]) => {
      if (!alive) return;
      if (c?.ok) setCockpit(c);
      if (l?.ok) setLearned(l);
      if (m?.ok && m.contextualTip) setTip(m.contextualTip);
    });
    return () => {
      alive = false;
    };
  }, []);

  const todayEvents = cockpit?.agenda.todayEvents ?? [];
  const nextEvent = cockpit?.agenda.nextEvent ?? null;

  // Linha do Dia enxuta: prioriza a partir do próximo horário e agrupa micro-recorrências idênticas
  const compactSlots = useMemo(() => {
    if (todayEvents.length === 0) return [];
    const nextIdx = nextEvent ? todayEvents.findIndex((e) => e.id === nextEvent.id) : -1;
    const sliceFrom = nextIdx >= 0 ? todayEvents.slice(nextIdx) : todayEvents;

    const grouped: Array<{ id: string; title: string; timeLabel: string; count: number; isNext: boolean }> = [];
    const seen = new Map<string, number>();

    for (const ev of sliceFrom) {
      const key = ev.title.trim().toLowerCase();
      const idx = seen.get(key);
      if (idx !== undefined) {
        grouped[idx].count += 1;
      } else {
        seen.set(key, grouped.length);
        grouped.push({
          id: ev.id,
          title: ev.title,
          timeLabel: ev.timeLabel,
          count: 1,
          isNext: nextEvent?.id === ev.id,
        });
      }
    }
    return grouped.slice(0, 4);
  }, [todayEvents, nextEvent]);

  return (
    <div className="flex flex-col gap-4">
      {/* 1. Linha do Dia enxuta dos próximos horários */}
      <ContextPanelSection
        label="Próximos horários"
        rightSlot={
          <button
            type="button"
            onClick={() => setActiveRoute('agenda')}
            className="text-[10.5px] font-medium text-[#3B74A6] dark:text-[#9ACBF5] hover:underline"
          >
            Ver Agenda →
          </button>
        }
      >
        {compactSlots.length > 0 ? (
          <div className="space-y-1.5">
            {compactSlots.map((ev) => (
              <div
                key={ev.id}
                className={`px-2.5 py-1.5 rounded-xl text-[12px] flex items-center justify-between gap-2 ${
                  ev.isNext
                    ? 'bg-[#9ACBF5]/20 dark:bg-[#9ACBF5]/15 border border-[#3B74A6]/35 dark:border-[#9ACBF5]/45 text-text-primary font-semibold'
                    : 'bg-surface-secondary/45 text-text-secondary'
                }`}
              >
                <span className="truncate">
                  {ev.title}
                  {ev.count > 1 ? ` (${ev.count}×)` : ''}
                </span>
                <span
                  className={`text-[11px] shrink-0 tabular-nums ${
                    ev.isNext ? 'text-[#3B74A6] dark:text-[#9ACBF5] font-semibold' : 'text-text-muted'
                  }`}
                >
                  {ev.timeLabel}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[12px] text-text-muted">Horários livres no restante de hoje.</p>
        )}
      </ContextPanelSection>

      {/* 2. Sugestão contextual do momento */}
      {tip && !tipClosed && (
        <ContextPanelSection label="Sugestão do momento">
          <div className="p-2.5 rounded-xl bg-[#F2CFA0]/20 dark:bg-[#F2CFA0]/14 border border-[#9E6F32]/30 dark:border-[#F2CFA0]/40 space-y-2">
            <div className="text-[12px] font-semibold text-text-primary leading-snug">{tip.title}</div>
            <p className="text-[11px] text-text-secondary leading-snug">{tip.subtitle}</p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  trackMedusaSignal('accept', 'maps', tip.key);
                  window.dispatchEvent(new CustomEvent('medusa:open-route', { detail: { destination: tip.searchQuery } }));
                  setTipClosed(true);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#94DFC8] text-[#14221E] text-[11px] font-semibold"
              >
                Ver rota
              </button>
              <button
                type="button"
                onClick={() => {
                  trackMedusaSignal('dismiss', 'maps', tip.key);
                  setTipClosed(true);
                }}
                className="px-2 py-1 rounded-lg text-[11px] text-text-muted hover:text-text-primary"
              >
                Agora não
              </button>
            </div>
          </div>
        </ContextPanelSection>
      )}

      {/* 3. Padrão aprendido dos seus hábitos */}
      <ContextPanelSection label="Seus hábitos" noBorder>
        <div className="space-y-2 text-[11.5px] text-text-secondary">
          {learned?.topDomains && learned.topDomains.length > 0 ? (
            <div className="flex items-center justify-between gap-2">
              <span>Foco frequente</span>
              <span className="px-2 py-0.5 rounded-md bg-[#C6B7F5]/22 dark:bg-[#C6B7F5]/16 text-[#8B7AC9] dark:text-[#C6B7F5] font-semibold">
                {DOMAIN_NAMES[learned.topDomains[0].domain] || learned.topDomains[0].domain}
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span>Foco frequente</span>
              <span className="text-text-muted">Aprendendo sua rotina</span>
            </div>
          )}

          {typeof learned?.peakHourBrt === 'number' && (
            <div className="flex items-center justify-between">
              <span>Horário mais ativo</span>
              <strong className="text-text-primary tabular-nums">
                {String(learned.peakHourBrt).padStart(2, '0')}h
              </strong>
            </div>
          )}

          {cockpit?.phone.connected && (
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/50">
              <span>Celular</span>
              <span className="text-text-primary font-medium truncate">
                {cockpit.phone.placeLabel || 'Conectado'}
                {typeof cockpit.phone.batteryPct === 'number' ? ` · ${cockpit.phone.batteryPct}%` : ''}
              </span>
            </div>
          )}
        </div>
      </ContextPanelSection>
    </div>
  );
}
