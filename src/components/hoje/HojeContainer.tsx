'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { IaHubV2LivePanel } from '@/components/conselho/IaHubV2LivePanel';
import { MapaTrajetoHojeCard } from './MapaTrajetoHojeCard';
import { trackMedusaSignal, useDomainDwell } from '@/lib/learning/medusaLearner';

type HojeTab = 'visao' | 'conselho' | 'tarefas';

interface CockpitData {
  ok: boolean;
  now: {
    greeting: string;
    dayContextLabel: string;
    todayIso: string;
    brtHour: number;
    isFridayCiee: boolean;
  };
  agenda: {
    nextEvent: { id: string; title: string; timeLabel: string; location: string | null; allDay: boolean } | null;
    todayEvents: Array<{ id: string; title: string; timeLabel: string; location: string | null; allDay: boolean }>;
    openTasks: Array<{ id: string; title: string; notes?: string | null; due_iso: string | null; status: string }>;
  };
  money: {
    freeCash: number | null;
    urgentInvoices: Array<{ id: string; cardName: string; amount: number; dueDate: string; daysLeft: number }>;
    recentPhoneExpenses: Array<{
      id: string;
      bank_name: string;
      merchant: string;
      amount: number;
      remaining_free_cash: number | null;
      status: string;
      detected_at: string;
    }>;
    referenceMonth: string;
  };
  energy: {
    hasWatchData: boolean;
    steps: number;
    sleepMinutes: number;
    activeCalories: number;
    avgHeartRate: number | null;
    watchUpdatedAt: string | null;
    waterMl: number;
    waterGoalMl: number;
  };
  phone: {
    connected: boolean;
    placeLabel: string | null;
    batteryPct: number | null;
    isCharging: boolean;
    lastSeenAt: string | null;
  };
  attention: {
    studyMission: { title: string; durationLabel: string; subtitle: string };
    focus: { active: boolean; state: 'idle' | 'pending' | 'applied'; reason: string | null; ackedAt: string | null };
    screenTime: {
      hasData: boolean;
      tiktokMinutes: number;
      instagramMinutes: number;
      youtubeMinutes: number;
      limitMinutes: number;
      shieldActive: boolean;
      updatedAt: string | null;
    };
  };
  insights: Array<{
    id: string;
    tone: 'mint' | 'peach' | 'blush' | 'lavender' | 'sky';
    urgent?: boolean;
    title: string;
    detail: string;
  }>;
}

function formatBrl(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatSleep(minutes: number): string {
  if (!minutes || minutes <= 0) return '—';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h${String(m).padStart(2, '0')}`;
}

function formatRelativeTime(iso: string | null): string {
  if (!iso) return 'Aguardando';
  const diffMin = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (diffMin < 1) return 'Agora';
  if (diffMin < 60) return `Há ${diffMin}m`;
  const h = Math.floor(diffMin / 60);
  return h < 24 ? `Há ${h}h` : 'Ontem';
}

export function HojeContainer() {
  const { setActiveRoute, triggerIslandNotification, toggleQuiet, setIslandActivity } = useShell();
  useDomainDwell('hoje', 'visao_hoje');

  const [tab, setTab] = useState<HojeTab>('visao');
  const [mapStageOpen, setMapStageOpen] = useState(false);
  const [data, setData] = useState<CockpitData | null>(null);
  const [loading, setLoading] = useState(true);
  const [weatherTemp, setWeatherTemp] = useState<number | null>(null);
  const [weatherLabel, setWeatherLabel] = useState<string | null>(null);
  const [hideMoney, setHideMoney] = useState(false);
  const [dismissedInsights, setDismissedInsights] = useState<Set<string>>(new Set());

  // Pré-carregamento silencioso da voz natural Gemini para tocar em 0.1s ao clicar!
  const [playingBriefing, setPlayingBriefing] = useState(false);
  const [briefingReady, setBriefingReady] = useState(false);
  const preloadedAudioUrlRef = useRef<string | null>(null);
  const briefingAudioRef = useRef<HTMLAudioElement | null>(null);

  const [togglingFocus, setTogglingFocus] = useState(false);
  const [addingWater, setAddingWater] = useState(false);
  const [undoBusyId, setUndoBusyId] = useState<string | null>(null);
  const [legacyLocalTasks, setLegacyLocalTasks] = useState<string[]>([]);

  const loadCockpit = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/hoje/cockpit', { cache: 'no-store' });
      const json = (await res.json()) as CockpitData;
      if (res.ok && json.ok) setData(json);
    } catch {
      // mantém estado atual
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCockpit(false);
    const timer = setInterval(() => void loadCockpit(true), 25_000);
    return () => clearInterval(timer);
  }, [loadCockpit]);

  // Escuta evento do Painel Lateral para abrir Trajeto direto no palco principal!
  useEffect(() => {
    const onOpenRoute = () => {
      setTab('visao');
      setMapStageOpen(true);
    };
    window.addEventListener('medusa:open-route', onOpenRoute);
    return () => window.removeEventListener('medusa:open-route', onOpenRoute);
  }, []);

  // Pré-carrega o áudio do resumo em segundo plano 1.2s após entrar na guia HOJE
  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      try {
        const res = await fetch('/api/android/briefing?format=audio', { cache: 'no-store' });
        if (!alive || !res.ok) return;
        const blob = await res.blob();
        if (!alive || blob.size < 500) return;
        const url = URL.createObjectURL(blob);
        preloadedAudioUrlRef.current = url;
        setBriefingReady(true);
      } catch {}
    }, 1200);
    return () => {
      alive = false;
      clearTimeout(t);
      if (preloadedAudioUrlRef.current) {
        URL.revokeObjectURL(preloadedAudioUrlRef.current);
        preloadedAudioUrlRef.current = null;
      }
      try {
        briefingAudioRef.current?.pause();
      } catch {}
    };
  }, []);

  useEffect(() => {
    fetch('/api/clima')
      .then((r) => r.json())
      .then((c: { temp?: number; tempC?: number; description?: string; condition?: string }) => {
        const t = c.temp ?? c.tempC;
        const desc = c.description || c.condition || '';
        if (typeof t === 'number') {
          setWeatherTemp(t);
          setWeatherLabel(`${Math.round(t)}°C${desc ? ` · ${desc}` : ''}`);
        }
      })
      .catch(() => null);
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('medusa_iahub_timeline_v1');
      if (!raw) return;
      const parsed = JSON.parse(raw) as Array<{ title?: string; done?: boolean; deleted?: boolean }>;
      if (Array.isArray(parsed)) {
        setLegacyLocalTasks(
          parsed.filter((t) => t?.title && !t.done && !t.deleted).map((t) => String(t.title)).slice(0, 6),
        );
      }
    } catch {}
  }, []);

  const handleToggleBriefing = async () => {
    if (playingBriefing) {
      briefingAudioRef.current?.pause();
      briefingAudioRef.current = null;
      setPlayingBriefing(false);
      return;
    }

    playFeedback('press');
    trackMedusaSignal('voice_play', 'hoje', 'ouvir_meu_dia');
    setPlayingBriefing(true);
    try {
      let url = preloadedAudioUrlRef.current;
      let shouldRevoke = false;
      if (!url) {
        const res = await fetch('/api/android/briefing?format=audio', { cache: 'no-store' });
        if (!res.ok) throw new Error('Áudio indisponível.');
        const blob = await res.blob();
        url = URL.createObjectURL(blob);
        shouldRevoke = true;
      }

      const audio = new Audio(url);
      briefingAudioRef.current = audio;
      audio.onended = () => {
        setPlayingBriefing(false);
        if (shouldRevoke && url) URL.revokeObjectURL(url);
      };
      audio.onerror = () => {
        setPlayingBriefing(false);
        if (shouldRevoke && url) URL.revokeObjectURL(url);
      };
      await audio.play();
    } catch {
      setPlayingBriefing(false);
      triggerIslandNotification({
        title: 'Não consegui tocar o resumo agora',
        desc: 'Tente novamente em alguns segundos.',
        state: 'attention',
        durationMs: 3500,
      });
    }
  };

  const handleToggleFocusAll = async () => {
    if (togglingFocus) return;
    const nextOn = !Boolean(data?.attention.focus.active);
    setTogglingFocus(true);
    playFeedback(nextOn ? 'success' : 'press');
    trackMedusaSignal('focus_start', 'hoje', nextOn ? 'focus_on' : 'focus_off');

    try {
      toggleQuiet(nextOn);
      if (nextOn) {
        setIslandActivity({
          title: 'Foco ligado em tudo',
          desc: 'Site, celular e extensão blindados',
          badge: 'FOCO',
          state: 'active',
        });
      } else {
        setIslandActivity(null);
      }

      await fetch('/api/android/focus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: nextOn ? 'enable_dnd' : 'disable_dnd',
          durationMinutes: 45,
          reason: nextOn ? 'Foco em tudo · Guia Hoje' : 'Foco encerrado · Guia Hoje',
        }),
      });

      triggerIslandNotification({
        title: nextOn ? 'Foco em tudo ativado!' : 'Modo Foco encerrado',
        desc: nextOn ? 'Celular e extensão do navegador sendo blindados.' : 'Celular e navegador liberados.',
        badge: nextOn ? 'FOCO' : 'LIVRE',
        state: nextOn ? 'success' : 'active',
        durationMs: 3500,
      });
      await loadCockpit(true);
    } finally {
      setTogglingFocus(false);
    }
  };

  const handleAddWater = async () => {
    if (addingWater) return;
    setAddingWater(true);
    playFeedback('action');
    trackMedusaSignal('click', 'hoje', 'water_add_250');
    try {
      const res = await fetch('/api/hoje/water', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addMl: 250 }),
      });
      const json = (await res.json()) as { ok?: boolean; waterMl?: number };
      if (json.ok && typeof json.waterMl === 'number') {
        setData((prev) => (prev ? { ...prev, energy: { ...prev.energy, waterMl: json.waterMl! } } : prev));
      }
    } finally {
      setAddingWater(false);
    }
  };

  const handleUndoExpense = async (id: string) => {
    setUndoBusyId(id);
    playFeedback('press');
    trackMedusaSignal('dismiss', 'financas', `undo_expense_${id}`);
    try {
      const res = await fetch('/api/android/expense-confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pendingId: id, action: 'undo' }),
      });
      if (res.ok) {
        triggerIslandNotification({
          title: 'Gasto desfeito',
          desc: 'Removido das despesas variáveis do mês.',
          state: 'success',
          durationMs: 3000,
        });
        await loadCockpit(true);
      }
    } finally {
      setUndoBusyId(null);
    }
  };

  const dateFormatted = useMemo(() => {
    return new Date().toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  }, []);

  const focusInfo = data?.attention.focus;
  const focusLabel = focusInfo?.active
    ? focusInfo.state === 'applied'
      ? 'Foco no celular ✓'
      : 'Enviando foco...'
    : 'Foco em tudo';

  const waterPct = data
    ? Math.min(100, Math.round((data.energy.waterMl / Math.max(1, data.energy.waterGoalMl)) * 100))
    : 0;

  const visibleInsights = (data?.insights || []).filter((i) => !dismissedInsights.has(i.id));

  return (
    <main
      className="w-full pb-14 px-4 sm:px-6 max-w-4xl mx-auto flex flex-col gap-4 pt-4 flex-1 study-stage-enter"
      aria-label="Central Hoje do Medusa"
    >
      {/* 1. CABEÇALHO COMPACTO E VIVO */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pb-3 border-b border-border/60">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-text-primary">
              {data ? `${data.now.greeting}, Abimael` : 'Hoje'}
            </h1>
            {data?.now.dayContextLabel && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#94DFC8]/22 text-[#246657] dark:text-[#94DFC8] border border-[#94DFC8]/45">
                {data.now.dayContextLabel}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-[11.5px] text-text-muted mt-0.5 flex-wrap">
            <span className="capitalize">{dateFormatted}</span>
            {weatherLabel && (
              <>
                <span>·</span>
                <span>Jundiaí {weatherLabel}</span>
              </>
            )}
            {data?.phone.connected && (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-text-secondary">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2E7D6A] dark:bg-[#94DFC8]" />
                  {data.phone.placeLabel || 'Celular ativo'}
                  {typeof data.phone.batteryPct === 'number' ? ` · ${data.phone.batteryPct}%` : ''}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => void handleToggleBriefing()}
            className={`btn-interactive px-3 py-1.5 rounded-xl text-[12px] font-semibold flex items-center gap-1.5 transition-all ${
              playingBriefing
                ? 'bg-[#F0A8B0] text-[#1C1416]'
                : 'bg-[#C6B7F5]/28 hover:bg-[#C6B7F5]/40 border border-[#C6B7F5]/55 text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              {playingBriefing ? 'stop_circle' : 'graphic_eq'}
            </span>
            <span>{playingBriefing ? 'Parar' : briefingReady ? 'Ouvir meu dia' : 'Ouvir meu dia'}</span>
          </button>

          <button
            type="button"
            disabled={togglingFocus}
            onClick={() => void handleToggleFocusAll()}
            className={`btn-interactive px-3 py-1.5 rounded-xl text-[12px] font-semibold flex items-center gap-1.5 transition-all ${
              focusInfo?.active
                ? 'bg-[#94DFC8] text-[#10201B] shadow-subtle'
                : 'bg-surface border border-[#94DFC8]/60 hover:bg-[#94DFC8]/18 text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              {focusInfo?.active ? 'verified_user' : 'do_not_disturb_on'}
            </span>
            <span>{focusLabel}</span>
          </button>
        </div>
      </header>

      {/* Subnavegação compacta + botão Trajeto direto no palco */}
      <nav className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1 flex-wrap">
          {(
            [
              { id: 'visao', label: 'Hoje', icon: 'wb_sunny' },
              { id: 'conselho', label: 'Conselho', icon: 'forum' },
              {
                id: 'tarefas',
                label: `Tarefas${data?.agenda.openTasks.length ? ` (${data.agenda.openTasks.length})` : ''}`,
                icon: 'checklist',
              },
            ] as Array<{ id: HojeTab; label: string; icon: string }>
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playFeedback('press');
                  trackMedusaSignal('click', 'hoje', `subtab_${item.id}`);
                  setTab(item.id);
                }}
                className={`px-2.5 py-1 rounded-xl text-[12px] font-medium flex items-center gap-1.5 transition-all ${
                  active
                    ? 'bg-surface-elevated border border-border/80 text-text-primary shadow-subtle font-semibold'
                    : 'text-text-muted hover:text-text-primary hover:bg-surface/60'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            playFeedback('press');
            trackMedusaSignal('click', 'maps', 'toggle_stage_map');
            setTab('visao');
            setMapStageOpen((v) => !v);
          }}
          className={`px-2.5 py-1 rounded-xl text-[12px] font-medium flex items-center gap-1.5 border transition-all ${
            mapStageOpen
              ? 'bg-[#9ACBF5]/28 border-[#9ACBF5]/60 text-text-primary font-semibold'
              : 'bg-surface border-border/70 text-text-secondary hover:text-text-primary'
          }`}
        >
          <span className="material-symbols-outlined text-[15px]">near_me</span>
          <span>{mapStageOpen ? 'Ocultar trajeto' : 'Trajeto & Mapa'}</span>
        </button>
      </nav>

      {/* ABA 1 — COCKPIT MINIMALISTA COMPACTO */}
      {tab === 'visao' && (
        <div className="flex flex-col gap-3">
          {/* TRAJETO NO PALCO PRINCIPAL QUANDO ATIVADO */}
          {mapStageOpen && (
            <MapaTrajetoHojeCard
              prominent
              weatherTemp={weatherTemp}
              onClose={() => setMapStageOpen(false)}
            />
          )}

          {/* ALERTAS REAIS COM CONTRASTE PASTEL REAL + PULSO BEM LEVE SÓ EM URGÊNCIAS */}
          {visibleInsights.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {visibleInsights.slice(0, 2).map((ins) => {
                const isUrgent = Boolean(ins.urgent || ins.tone === 'blush');
                const palette =
                  ins.tone === 'blush'
                    ? 'bg-[#F0A8B0]/22 dark:bg-[#F0A8B0]/14 border-[#D67280]/55'
                    : ins.tone === 'peach'
                      ? 'bg-[#F2CFA0]/26 dark:bg-[#F2CFA0]/14 border-[#C9964F]/55'
                      : ins.tone === 'lavender'
                        ? 'bg-[#C6B7F5]/22 dark:bg-[#C6B7F5]/14 border-[#9C88DB]/50'
                        : 'bg-[#94DFC8]/20 dark:bg-[#94DFC8]/12 border-[#5EB89C]/50';
                return (
                  <div
                    key={ins.id}
                    className={`px-3.5 py-2.5 rounded-2xl border ${palette} ${
                      isUrgent ? 'medusa-gentle-urgent' : ''
                    } flex items-start justify-between gap-2`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {isUrgent && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#C45565] dark:bg-[#F0A8B0] shrink-0" />
                        )}
                        <span className="text-[12.5px] font-semibold text-text-primary">{ins.title}</span>
                      </div>
                      <p className="text-[11.5px] text-text-secondary leading-snug mt-0.5">{ins.detail}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDismissedInsights((prev) => new Set(prev).add(ins.id));
                        trackMedusaSignal('dismiss', 'hoje', `insight_${ins.id}`);
                      }}
                      title="Dispensar"
                      className="text-text-muted hover:text-text-primary p-0.5 shrink-0"
                    >
                      <span className="material-symbols-outlined text-[15px]">close</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* GRADE 2×2 COMPACTA & MINIMALISTA */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* 1. AGORA & AGENDA */}
            <section className="p-3.5 sm:p-4 rounded-2xl bg-surface border border-[#9ACBF5]/45 shadow-subtle flex flex-col justify-between gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-[#3B74A6] dark:text-[#9ACBF5]">schedule</span>
                  <span className="text-[12px] font-semibold text-text-secondary">Agora</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMapStageOpen(true)}
                    className="text-[11px] font-medium text-[#3B74A6] dark:text-[#9ACBF5] hover:underline"
                  >
                    Trajeto
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRoute('agenda')}
                    className="text-[11px] text-text-muted hover:text-text-primary"
                  >
                    Agenda →
                  </button>
                </div>
              </div>

              {loading && !data ? (
                <p className="text-[12px] text-text-muted">Carregando...</p>
              ) : data?.agenda.nextEvent ? (
                <div className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-[15px] font-bold text-text-primary leading-snug truncate">
                      {data.agenda.nextEvent.title}
                    </h2>
                    <span className="px-2 py-0.5 rounded-md bg-[#9ACBF5]/22 text-[#2A5E8A] dark:text-[#9ACBF5] text-[11px] font-semibold shrink-0">
                      {data.agenda.nextEvent.timeLabel}
                    </span>
                  </div>
                  {data.agenda.nextEvent.location && (
                    <p className="text-[11px] text-text-muted truncate">{data.agenda.nextEvent.location}</p>
                  )}
                </div>
              ) : (
                <p className="text-[13px] font-medium text-text-primary">Sem horários fixos hoje.</p>
              )}
            </section>

            {/* 2. DINHEIRO VIVO */}
            <section
              className={`p-3.5 sm:p-4 rounded-2xl bg-surface border shadow-subtle flex flex-col justify-between gap-2.5 ${
                data?.money.freeCash !== null && data?.money.freeCash !== undefined && data.money.freeCash < 0
                  ? 'border-[#D67280]/55 medusa-gentle-urgent'
                  : 'border-[#94DFC8]/45'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-[#2E7D6A] dark:text-[#94DFC8]">account_balance_wallet</span>
                  <span className="text-[12px] font-semibold text-text-secondary">Livre no mês</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setHideMoney((v) => !v)}
                    title={hideMoney ? 'Mostrar' : 'Ocultar'}
                    className="p-0.5 rounded text-text-muted hover:text-text-primary"
                  >
                    <span className="material-symbols-outlined text-[15px]">
                      {hideMoney ? 'visibility' : 'visibility_off'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRoute('financas')}
                    className="text-[11px] font-medium text-[#2E7D6A] dark:text-[#94DFC8] hover:underline"
                  >
                    Finanças →
                  </button>
                </div>
              </div>

              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                <div
                  className={`text-[22px] font-bold tracking-tight tabular-nums ${
                    data?.money.freeCash !== null && data?.money.freeCash !== undefined && data.money.freeCash < 0
                      ? 'text-[#B95C68] dark:text-[#F0A8B0]'
                      : 'text-[#2E7D6A] dark:text-[#94DFC8]'
                  }`}
                >
                  {hideMoney
                    ? 'R$ •••••'
                    : data?.money.freeCash !== null && data?.money.freeCash !== undefined
                      ? formatBrl(data.money.freeCash)
                      : '—'}
                </div>
                {data && data.money.urgentInvoices.length > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-[#F2CFA0]/30 text-[#8A5D24] dark:text-[#F2CFA0] text-[11px] font-medium">
                    {data.money.urgentInvoices[0].cardName} vence{' '}
                    {data.money.urgentInvoices[0].daysLeft <= 0 ? 'hoje' : `em ${data.money.urgentInvoices[0].daysLeft}d`}
                  </span>
                )}
              </div>

              {data && data.money.recentPhoneExpenses.length > 0 && (
                <div className="flex items-center justify-between gap-2 text-[11.5px] px-2.5 py-1 rounded-xl bg-surface-secondary/60">
                  <span className="truncate text-text-secondary">
                    <strong className="text-text-primary">{data.money.recentPhoneExpenses[0].merchant}</strong> ·{' '}
                    {hideMoney ? '•••' : formatBrl(data.money.recentPhoneExpenses[0].amount)}
                  </span>
                  <button
                    type="button"
                    disabled={undoBusyId === data.money.recentPhoneExpenses[0].id}
                    onClick={() => void handleUndoExpense(data.money.recentPhoneExpenses[0].id)}
                    className="text-[11px] text-[#B95C68] dark:text-[#F0A8B0] hover:underline shrink-0"
                  >
                    Desfazer
                  </button>
                </div>
              )}
            </section>

            {/* 3. ESTUDO & TEMPO EM REDES */}
            <section className="p-3.5 sm:p-4 rounded-2xl bg-surface border border-[#C6B7F5]/45 shadow-subtle flex flex-col justify-between gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-[#7663B8] dark:text-[#C6B7F5]">school</span>
                  <span className="text-[12px] font-semibold text-text-secondary">Estudo & Redes</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    trackMedusaSignal('click', 'educacao', 'hoje_start_study');
                    setActiveRoute('educacao');
                  }}
                  className="text-[11px] font-medium text-[#7663B8] dark:text-[#C6B7F5] hover:underline"
                >
                  Começar →
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[13.5px] font-bold text-text-primary truncate">
                  {data?.attention.studyMission.title || 'Bloco de estudo'}
                </span>
                <span className="text-[10.5px] px-2 py-0.5 rounded-md bg-[#C6B7F5]/22 text-text-primary shrink-0">
                  {data?.attention.studyMission.durationLabel || '25m'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-center">
                {[
                  { label: 'TikTok', min: data?.attention.screenTime.tiktokMinutes ?? 0 },
                  { label: 'Insta', min: data?.attention.screenTime.instagramMinutes ?? 0 },
                  { label: 'YouTube', min: data?.attention.screenTime.youtubeMinutes ?? 0 },
                ].map((s) => {
                  const limit = data?.attention.screenTime.limitMinutes ?? 60;
                  const over = s.min >= limit;
                  return (
                    <div key={s.label} className="px-2 py-1 rounded-xl bg-surface-secondary/60 flex items-baseline justify-between">
                      <span className="text-[10.5px] text-text-muted">{s.label}</span>
                      <span
                        className={`text-[12px] font-bold tabular-nums ${
                          over ? 'text-[#B95C68] dark:text-[#F0A8B0]' : 'text-text-primary'
                        }`}
                      >
                        {data?.attention.screenTime.hasData ? `${s.min}m` : '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 4. CORPO & ÁGUA */}
            <section className="p-3.5 sm:p-4 rounded-2xl bg-surface border border-[#94DFC8]/40 shadow-subtle flex flex-col justify-between gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-[#2E7D6A] dark:text-[#94DFC8]">watch</span>
                  <span className="text-[12px] font-semibold text-text-secondary">Corpo</span>
                </div>
                <span className="text-[10.5px] text-text-muted">
                  {data?.energy.hasWatchData ? formatRelativeTime(data.energy.watchUpdatedAt) : 'Aguardando relógio'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[15px] font-bold text-[#7663B8] dark:text-[#C6B7F5] tabular-nums">
                    {data?.energy.hasWatchData ? formatSleep(data.energy.sleepMinutes) : '—'}
                  </div>
                  <div className="text-[10px] text-text-muted">sono</div>
                </div>
                <div>
                  <div className="text-[15px] font-bold text-[#2E7D6A] dark:text-[#94DFC8] tabular-nums">
                    {data?.energy.hasWatchData ? data.energy.steps.toLocaleString('pt-BR') : '—'}
                  </div>
                  <div className="text-[10px] text-text-muted">passos</div>
                </div>
                <div>
                  <div className="text-[15px] font-bold text-[#9E6F32] dark:text-[#F2CFA0] tabular-nums">
                    {data?.energy.hasWatchData ? `${data.energy.activeCalories}` : '—'}
                  </div>
                  <div className="text-[10px] text-text-muted">kcal</div>
                </div>
                <button
                  type="button"
                  disabled={addingWater}
                  onClick={() => void handleAddWater()}
                  className="btn-interactive px-2.5 py-1.5 rounded-xl bg-[#9ACBF5]/25 hover:bg-[#9ACBF5]/38 text-text-primary text-[11.5px] font-semibold shrink-0"
                >
                  +250ml
                </button>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-surface-secondary overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#9ACBF5] to-[#94DFC8] transition-all duration-300"
                    style={{ width: `${waterPct}%` }}
                  />
                </div>
                <span className="text-[10.5px] text-text-muted tabular-nums">
                  {((data?.energy.waterMl ?? 0) / 1000).toFixed(2).replace('.', ',')}L
                </span>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ABA 2 — CONSELHO DE IAS */}
      {tab === 'conselho' && <IaHubV2LivePanel />}

      {/* ABA 3 — TAREFAS REAIS DO GOOGLE TASKS (AGORA MOSTRANDO TODAS AS 50!) */}
      {tab === 'tarefas' && (
        <div className="flex flex-col gap-3">
          <div className="p-4 rounded-2xl bg-surface border border-border/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-bold text-text-primary">
                Suas tarefas ({data?.agenda.openTasks.length ?? 0})
              </h2>
              <span className="text-[11px] text-text-muted">Google Tasks</span>
            </div>
            {data && data.agenda.openTasks.length > 0 ? (
              <div className="space-y-1.5">
                {data.agenda.openTasks.map((t) => (
                  <div
                    key={t.id}
                    className="px-3 py-2 rounded-xl bg-surface-secondary/50 border border-border/50 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-medium text-text-primary truncate">{t.title}</div>
                      {t.notes && <div className="text-[11px] text-text-muted truncate">{t.notes}</div>}
                    </div>
                    {t.due_iso && (
                      <span className="text-[11px] text-text-muted shrink-0 tabular-nums">
                        {t.due_iso.slice(8, 10)}/{t.due_iso.slice(5, 7)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12.5px] text-text-muted">Nenhuma tarefa aberta no Google Tasks agora.</p>
            )}
          </div>

          {legacyLocalTasks.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-[#F2CFA0]/16 border border-[#F2CFA0]/45 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-text-primary">
                  Rascunhos antigos preservados neste navegador
                </span>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      window.localStorage.removeItem('medusa_iahub_timeline_v1');
                    } catch {}
                    setLegacyLocalTasks([]);
                  }}
                  className="text-[11px] text-text-muted hover:text-text-primary underline"
                >
                  Limpar
                </button>
              </div>
              <ul className="list-disc pl-5 text-[11.5px] text-text-secondary space-y-0.5">
                {legacyLocalTasks.map((title, idx) => (
                  <li key={`${idx}-${title}`}>{title}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
