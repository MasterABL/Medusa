'use client';

import React, { useEffect, useState } from 'react';
import { ContextPanelSection } from '@/components/shell/ContextPanelSection';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { trackMedusaSignal } from '@/lib/learning/medusaLearner';

interface PanelCockpit {
  agenda: {
    nextEvent: { id: string; title: string; timeLabel: string; location: string | null } | null;
    todayEvents: Array<{ id: string; title: string; timeLabel: string }>;
    openTasks: Array<{ id: string; title: string }>;
  };
  energy: {
    waterMl: number;
    waterGoalMl: number;
    hasWatchData: boolean;
    steps: number;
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
};

/**
 * Painel lateral complementar da guia HOJE:
 * 100% alimentado por dados reais (Google Agenda, Google Tasks, Aprendizado Vivo e Sugestão Contextual).
 * Zero fixtures, zero dados falsos!
 */
export function TodayContextPanel() {
  const { setActiveRoute, triggerIslandNotification } = useShell();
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

  const handleQuickWater = async () => {
    playFeedback('action');
    trackMedusaSignal('click', 'hoje', 'panel_water_250');
    const res = await fetch('/api/hoje/water', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ addMl: 250 }),
    }).catch(() => null);
    const json = res && res.ok ? await res.json().catch(() => null) : null;
    if (json?.ok && typeof json.waterMl === 'number') {
      setCockpit((prev) =>
        prev ? { ...prev, energy: { ...prev.energy, waterMl: json.waterMl } } : prev,
      );
      window.dispatchEvent(new CustomEvent('medusa:water-updated', { detail: { waterMl: json.waterMl } }));
      triggerIslandNotification({
        title: '+250 ml registrados',
        desc: `Água hoje: ${(json.waterMl / 1000).toFixed(2).replace('.', ',')} L`,
        state: 'success',
        durationMs: 2500,
      });
    }
  };

  const todayEvents = cockpit?.agenda.todayEvents ?? [];
  const nextEvent = cockpit?.agenda.nextEvent;
  const openTasksCount = cockpit?.agenda.openTasks.length ?? 0;

  return (
    <>
      {/* 1. Cronograma real de hoje (complementa o card compacto do palco) */}
      <ContextPanelSection
        label="Linha do Dia"
        rightSlot={
          <span className="text-[10.5px] text-text-muted">
            {todayEvents.length > 0 ? `${todayEvents.length} hoje` : 'Livre'}
          </span>
        }
      >
        {todayEvents.length > 0 ? (
          <div className="space-y-1.5">
            {todayEvents.slice(0, 5).map((ev) => {
              const isNext = nextEvent?.id === ev.id;
              return (
                <div
                  key={ev.id}
                  className={`px-2.5 py-1.5 rounded-xl text-[12px] flex items-center justify-between gap-2 ${
                    isNext
                      ? 'bg-[#9ACBF5]/18 border border-[#9ACBF5]/45 text-text-primary font-semibold'
                      : 'text-text-secondary'
                  }`}
                >
                  <span className="truncate">{ev.title}</span>
                  <span className="text-[11px] text-text-muted shrink-0 tabular-nums">{ev.timeLabel}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-[12px] text-text-muted">Nenhum compromisso fixo na sua Google Agenda hoje.</p>
        )}
      </ContextPanelSection>

      {/* 2. Sugestão viva (aprende se você aceita ou dispensa!) */}
      {tip && !tipClosed && (
        <ContextPanelSection label="Sugestão pro Momento">
          <div className="p-2.5 rounded-xl bg-[#F2CFA0]/18 border border-[#F2CFA0]/45 space-y-2">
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
                className="px-2.5 py-1 rounded-lg bg-[#94DFC8] text-[#10201B] text-[11px] font-semibold"
              >
                Abrir trajeto
              </button>
              <button
                type="button"
                onClick={() => {
                  trackMedusaSignal('dismiss', 'maps', tip.key);
                  setTipClosed(true);
                }}
                className="px-2 py-1 rounded-lg text-[11px] text-text-muted hover:text-text-primary"
              >
                Dispensar
              </button>
            </div>
          </div>
        </ContextPanelSection>
      )}

      {/* 3. Aprendizado Vivo do Medusa */}
      <ContextPanelSection label="Aprendendo com você">
        <div className="space-y-1.5 text-[11.5px] text-text-secondary">
          <div className="flex items-center justify-between">
            <span>Interações registradas</span>
            <strong className="text-text-primary tabular-nums">{learned?.totalSignals ?? 0}</strong>
          </div>
          {learned?.topDomains && learned.topDomains.length > 0 && (
            <div className="flex items-center justify-between gap-2">
              <span>Mais usado</span>
              <span className="px-2 py-0.5 rounded-md bg-[#C6B7F5]/20 text-text-primary font-medium">
                {DOMAIN_NAMES[learned.topDomains[0].domain] || learned.topDomains[0].domain}
              </span>
            </div>
          )}
          {typeof learned?.peakHourBrt === 'number' && (
            <div className="flex items-center justify-between">
              <span>Horário mais ativo</span>
              <strong className="text-text-primary">{String(learned.peakHourBrt).padStart(2, '0')}h</strong>
            </div>
          )}
        </div>
      </ContextPanelSection>

      {/* 4. Ações Rápidas Complementares */}
      <ContextPanelSection label="Atalhos Rápidos" noBorder>
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => void handleQuickWater()}
            className="w-full px-3 py-2 rounded-xl bg-[#9ACBF5]/15 hover:bg-[#9ACBF5]/25 border border-[#9ACBF5]/35 text-left text-[12px] font-medium text-text-primary flex items-center justify-between"
          >
            <span>Registrar +250 ml água</span>
            <span className="text-[11px] text-text-muted tabular-nums">
              {((cockpit?.energy.waterMl ?? 0) / 1000).toFixed(2).replace('.', ',')}L
            </span>
          </button>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('medusa:open-route', { detail: {} }))}
            className="w-full px-3 py-2 rounded-xl bg-surface-secondary/70 hover:bg-surface-secondary border border-border/60 text-left text-[12px] font-medium text-text-primary flex items-center justify-between"
          >
            <span>Trajeto & Mapa no palco</span>
            <span className="material-symbols-outlined text-[15px] text-text-muted">near_me</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveRoute('hoje')}
            className="w-full px-3 py-2 rounded-xl bg-surface-secondary/70 hover:bg-surface-secondary border border-border/60 text-left text-[12px] font-medium text-text-primary flex items-center justify-between"
          >
            <span>Tarefas abertas (Google)</span>
            <span className="px-2 py-0.5 rounded-full bg-[#94DFC8]/20 text-[#2E7D6A] dark:text-[#94DFC8] text-[11px] font-semibold">
              {openTasksCount}
            </span>
          </button>
        </div>
      </ContextPanelSection>
    </>
  );
}
