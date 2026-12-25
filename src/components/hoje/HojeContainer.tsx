'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { IaHubV2LivePanel } from '@/components/conselho/IaHubV2LivePanel';
import { MapaTrajetoHojeCard } from './MapaTrajetoHojeCard';

type HojeTab = 'visao' | 'conselho' | 'tarefas' | 'mapa';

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
    openTasks: Array<{ id: string; title: string; due_iso: string | null; status: string; list_title: string | null }>;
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
  if (diffMin < 1) return 'Agora mesmo';
  if (diffMin < 60) return `Há ${diffMin} min`;
  const h = Math.floor(diffMin / 60);
  return h < 24 ? `Há ${h}h` : 'Ontem';
}

export function HojeContainer() {
  const { setActiveRoute, triggerIslandNotification, toggleQuiet, setIslandActivity } = useShell();

  const [tab, setTab] = useState<HojeTab>('visao');
  const [data, setData] = useState<CockpitData | null>(null);
  const [loading, setLoading] = useState(true);
  const [weatherLabel, setWeatherLabel] = useState<string | null>(null);
  const [hideMoney, setHideMoney] = useState(false);

  const [playingBriefing, setPlayingBriefing] = useState(false);
  const briefingAudioRef = useRef<HTMLAudioElement | null>(null);
  const [togglingFocus, setTogglingFocus] = useState(false);
  const [addingWater, setAddingWater] = useState(false);
  const [undoBusyId, setUndoBusyId] = useState<string | null>(null);

  // Preservação segura: detecta se existiam tarefas antigas salvas no navegador antes da reconstrução
  const [legacyLocalTasks, setLegacyLocalTasks] = useState<string[]>([]);

  const loadCockpit = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/hoje/cockpit', { cache: 'no-store' });
      const json = (await res.json()) as CockpitData;
      if (res.ok && json.ok) {
        setData(json);
      }
    } catch {
      // mantém estado atual em caso de oscilação de rede
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCockpit(false);
    const timer = setInterval(() => void loadCockpit(true), 25_000);
    return () => clearInterval(timer);
  }, [loadCockpit]);

  useEffect(() => {
    fetch('/api/clima')
      .then((r) => r.json())
      .then((c: { temp?: number; tempC?: number; description?: string; condition?: string }) => {
        const t = c.temp ?? c.tempC;
        const desc = c.description || c.condition || '';
        if (typeof t === 'number') {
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
        const openTitles = parsed
          .filter((t) => t?.title && !t.done && !t.deleted)
          .map((t) => String(t.title))
          .slice(0, 6);
        setLegacyLocalTasks(openTitles);
      }
    } catch {}
  }, []);

  useEffect(() => {
    return () => {
      try {
        briefingAudioRef.current?.pause();
      } catch {}
    };
  }, []);

  const handleToggleBriefing = async () => {
    if (playingBriefing) {
      briefingAudioRef.current?.pause();
      briefingAudioRef.current = null;
      setPlayingBriefing(false);
      return;
    }

    playFeedback('press');
    setPlayingBriefing(true);
    try {
      const res = await fetch('/api/android/briefing?format=audio', { cache: 'no-store' });
      if (!res.ok) throw new Error('Áudio indisponível no momento.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      briefingAudioRef.current = audio;
      audio.onended = () => {
        setPlayingBriefing(false);
        URL.revokeObjectURL(url);
      };
      audio.onerror = () => {
        setPlayingBriefing(false);
        URL.revokeObjectURL(url);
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
    const isCurrentlyOn = Boolean(data?.attention.focus.active);
    const nextOn = !isCurrentlyOn;
    setTogglingFocus(true);
    playFeedback(nextOn ? 'success' : 'press');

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
        desc: nextOn
          ? 'Enviando silêncio e escudo pro celular e extensão do navegador.'
          : 'Celular e navegador liberados.',
        badge: nextOn ? 'FOCO' : 'LIVRE',
        state: nextOn ? 'success' : 'active',
        durationMs: 4000,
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
    try {
      const res = await fetch('/api/hoje/water', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addMl: 250 }),
      });
      const json = (await res.json()) as { ok?: boolean; waterMl?: number };
      if (json.ok && typeof json.waterMl === 'number') {
        setData((prev) =>
          prev ? { ...prev, energy: { ...prev.energy, waterMl: json.waterMl! } } : prev,
        );
      }
    } finally {
      setAddingWater(false);
    }
  };

  const handleUndoExpense = async (id: string) => {
    setUndoBusyId(id);
    playFeedback('press');
    try {
      const res = await fetch('/api/android/expense-confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pendingId: id, action: 'undo' }),
      });
      if (res.ok) {
        triggerIslandNotification({
          title: 'Gasto desfeito',
          desc: 'Removido das suas despesas variáveis do mês.',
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
      ? 'Foco ativo no celular ✓'
      : 'Enviando foco pro celular...'
    : 'Ligar Foco em tudo';

  const waterPct = data
    ? Math.min(100, Math.round((data.energy.waterMl / Math.max(1, data.energy.waterGoalMl)) * 100))
    : 0;

  return (
    <main
      className="w-full pb-16 px-4 sm:px-7 max-w-5xl mx-auto flex flex-col gap-5 pt-5 flex-1 study-stage-enter"
      aria-label="Central Hoje do Medusa"
    >
      {/* 1. CABEÇALHO VIVO (1 linha limpa com os 2 botões de ouro) */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-border/60">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
              {data ? `${data.now.greeting}, Abimael` : 'Hoje'}
            </h1>
            {data?.now.dayContextLabel && (
              <span className="px-2.5 py-0.5 rounded-full text-[11.5px] font-medium bg-[#94DFC8]/15 border border-[#94DFC8]/35 text-text-primary">
                {data.now.dayContextLabel}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2.5 text-[12px] text-text-muted mt-1 flex-wrap">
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
                  <span className="w-1.5 h-1.5 rounded-full bg-[#94DFC8]" />
                  {data.phone.placeLabel || 'Celular ativo'}
                  {typeof data.phone.batteryPct === 'number' ? ` · ${data.phone.batteryPct}%` : ''}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Apenas os 2 botões pílula principais */}
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => void handleToggleBriefing()}
            className={`btn-interactive px-3.5 py-2 rounded-2xl text-[12.5px] font-semibold flex items-center gap-1.5 transition-all ${
              playingBriefing
                ? 'bg-[#F0A8B0] text-[#14201C]'
                : 'bg-[#C6B7F5]/20 hover:bg-[#C6B7F5]/30 border border-[#C6B7F5]/45 text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[17px]">
              {playingBriefing ? 'stop_circle' : 'graphic_eq'}
            </span>
            <span>{playingBriefing ? 'Parar resumo' : 'Ouvir meu dia'}</span>
          </button>

          <button
            type="button"
            disabled={togglingFocus}
            onClick={() => void handleToggleFocusAll()}
            className={`btn-interactive px-3.5 py-2 rounded-2xl text-[12.5px] font-semibold flex items-center gap-1.5 transition-all ${
              focusInfo?.active
                ? 'bg-[#94DFC8] text-[#10201B] shadow-subtle'
                : 'bg-surface border border-[#94DFC8]/45 hover:bg-[#94DFC8]/15 text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[17px]">
              {focusInfo?.active ? 'verified_user' : 'do_not_disturb_on'}
            </span>
            <span>{focusLabel}</span>
          </button>
        </div>
      </header>

      {/* Subnavegação minimalista */}
      <nav className="flex items-center gap-1.5 flex-wrap">
        {(
          [
            { id: 'visao', label: 'Visão Hoje', icon: 'wb_sunny' },
            { id: 'conselho', label: 'Conselho de IAs', icon: 'forum' },
            { id: 'tarefas', label: `Tarefas${data?.agenda.openTasks.length ? ` (${data.agenda.openTasks.length})` : ''}`, icon: 'checklist' },
            { id: 'mapa', label: 'Trajeto & Mapa', icon: 'route' },
          ] as Array<{ id: HojeTab; label: string; icon: string }>
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                playFeedback('press');
                setTab(item.id);
              }}
              className={`px-3 py-1.5 rounded-xl text-[12px] font-medium flex items-center gap-1.5 transition-all ${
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
      </nav>

      {/* ABA 1 — COCKPIT DE 3 SEGUNDOS (4 BLOCOS BENTO PASTÉIS) */}
      {tab === 'visao' && (
        <div className="flex flex-col gap-4">
          {/* Inteligência Cruzada (só aparece quando existe um cruzamento real relevante) */}
          {data && data.insights.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.insights.slice(0, 2).map((ins) => {
                const palette =
                  ins.tone === 'blush'
                    ? 'bg-[#F0A8B0]/12 border-[#F0A8B0]/40'
                    : ins.tone === 'peach'
                      ? 'bg-[#F2CFA0]/12 border-[#F2CFA0]/40'
                      : ins.tone === 'lavender'
                        ? 'bg-[#C6B7F5]/12 border-[#C6B7F5]/40'
                        : 'bg-[#94DFC8]/12 border-[#94DFC8]/40';
                return (
                  <div key={ins.id} className={`p-3.5 rounded-2xl border ${palette} flex flex-col gap-0.5`}>
                    <div className="text-[13px] font-semibold text-text-primary">{ins.title}</div>
                    <p className="text-[12px] text-text-secondary leading-relaxed">{ins.detail}</p>
                  </div>
                );
              })}
            </div>
          )}

          {/* GRADE 2×2 — OS 4 BLOCOS ESSENCIAIS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* BLOCO 1 — AGORA & TRAJETO (Céu #9ACBF5) */}
            <section className="p-5 rounded-3xl bg-surface border border-[#9ACBF5]/35 shadow-calm flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-[#9ACBF5]/20 text-[#9ACBF5] flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px]">schedule</span>
                  </span>
                  <span className="text-[12.5px] font-semibold text-text-secondary">Agora & Agenda</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveRoute('agenda')}
                  className="text-[11.5px] font-medium text-[#9ACBF5] hover:underline"
                >
                  Ver agenda →
                </button>
              </div>

              {loading && !data ? (
                <p className="text-[13px] text-text-muted">Carregando sua agenda de hoje...</p>
              ) : data?.agenda.nextEvent ? (
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-[18px] font-bold text-text-primary leading-snug">
                      {data.agenda.nextEvent.title}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#9ACBF5]/20 text-text-primary text-[12px] font-semibold shrink-0">
                      {data.agenda.nextEvent.timeLabel}
                    </span>
                  </div>
                  {data.agenda.nextEvent.location && (
                    <p className="text-[12px] text-text-muted truncate">{data.agenda.nextEvent.location}</p>
                  )}
                  {data.agenda.todayEvents.length > 1 && (
                    <div className="pt-2 border-t border-border/40 space-y-1">
                      {data.agenda.todayEvents.slice(1, 3).map((ev) => (
                        <div key={ev.id} className="flex items-center justify-between text-[12px] text-text-secondary">
                          <span className="truncate pr-2">{ev.title}</span>
                          <span className="text-text-muted shrink-0">{ev.timeLabel}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-1">
                  <h2 className="text-[16px] font-semibold text-text-primary">Dia livre de horários fixos</h2>
                  <p className="text-[12.5px] text-text-muted">Nenhum compromisso marcado na sua agenda para hoje.</p>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-border/40">
                <span className="text-[11.5px] text-text-muted">
                  {data?.phone.placeLabel ? `Você está em: ${data.phone.placeLabel}` : 'Local atualizado pelo celular'}
                </span>
                <button
                  type="button"
                  onClick={() => setTab('mapa')}
                  className="px-3 py-1.5 rounded-xl bg-[#9ACBF5]/18 hover:bg-[#9ACBF5]/28 text-text-primary text-[12px] font-medium"
                >
                  Abrir trajeto
                </button>
              </div>
            </section>

            {/* BLOCO 2 — DINHEIRO VIVO (Menta #94DFC8 / Pêssego #F2CFA0) */}
            <section className="p-5 rounded-3xl bg-surface border border-[#94DFC8]/35 shadow-calm flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-[#94DFC8]/20 text-[#94DFC8] flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px]">account_balance_wallet</span>
                  </span>
                  <span className="text-[12.5px] font-semibold text-text-secondary">Dinheiro Vivo</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHideMoney((v) => !v)}
                    title={hideMoney ? 'Mostrar valores' : 'Ocultar valores'}
                    className="p-1 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-secondary"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {hideMoney ? 'visibility' : 'visibility_off'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRoute('financas')}
                    className="text-[11.5px] font-medium text-[#94DFC8] hover:underline"
                  >
                    Finanças →
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[12px] text-text-muted">Livre até o fim do mês</div>
                <div
                  className={`text-[28px] font-bold tracking-tight tabular-nums ${
                    data?.money.freeCash !== null && data?.money.freeCash !== undefined && data.money.freeCash < 0
                      ? 'text-[#F0A8B0]'
                      : 'text-[#94DFC8]'
                  }`}
                >
                  {hideMoney
                    ? 'R$ •••••'
                    : data?.money.freeCash !== null && data?.money.freeCash !== undefined
                      ? formatBrl(data.money.freeCash)
                      : '—'}
                </div>

                {data && data.money.urgentInvoices.length > 0 && (
                  <div className="px-3 py-2 rounded-xl bg-[#F2CFA0]/15 border border-[#F2CFA0]/40 text-[12px] text-text-primary">
                    {data.money.urgentInvoices[0].cardName} ({hideMoney ? 'R$ •••' : formatBrl(data.money.urgentInvoices[0].amount)}) vence{' '}
                    {data.money.urgentInvoices[0].daysLeft <= 0
                      ? 'hoje'
                      : `em ${data.money.urgentInvoices[0].daysLeft} dia(s)`}
                    .
                  </div>
                )}

                {data && data.money.recentPhoneExpenses.length > 0 && (
                  <div className="pt-1 space-y-1.5">
                    {data.money.recentPhoneExpenses.slice(0, 2).map((exp) => (
                      <div
                        key={exp.id}
                        className="flex items-center justify-between gap-2 text-[12px] px-2.5 py-1.5 rounded-xl bg-surface-secondary/50"
                      >
                        <div className="min-w-0 truncate text-text-secondary">
                          <span className="font-medium text-text-primary">{exp.merchant}</span> · {exp.bank_name}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-semibold text-[#F2CFA0]">
                            {hideMoney ? '•••' : formatBrl(exp.amount)}
                          </span>
                          <button
                            type="button"
                            disabled={undoBusyId === exp.id}
                            onClick={() => void handleUndoExpense(exp.id)}
                            className="text-[11px] text-text-muted hover:text-[#F0A8B0] underline"
                          >
                            {undoBusyId === exp.id ? '...' : 'Desfazer'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="text-[11.5px] text-text-muted pt-2 border-t border-border/40">
                Compras do celular entram automaticamente com opção de desfazer.
              </div>
            </section>

            {/* BLOCO 3 — ATENÇÃO & ESTUDO (Lavanda #C6B7F5 / Blush #F0A8B0) */}
            <section className="p-5 rounded-3xl bg-surface border border-[#C6B7F5]/35 shadow-calm flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-[#C6B7F5]/20 text-[#C6B7F5] flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px]">school</span>
                  </span>
                  <span className="text-[12.5px] font-semibold text-text-secondary">Atenção & Estudo</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveRoute('educacao')}
                  className="text-[11.5px] font-medium text-[#C6B7F5] hover:underline"
                >
                  Educação →
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[16px] font-bold text-text-primary">
                      {data?.attention.studyMission.title || 'Próximo bloco de estudo'}
                    </h2>
                    <span className="text-[11px] px-2 py-0.5 rounded-lg bg-[#C6B7F5]/20 text-text-primary font-medium shrink-0">
                      {data?.attention.studyMission.durationLabel || '25 min'}
                    </span>
                  </div>
                  <p className="text-[12px] text-text-muted mt-0.5">
                    {data?.attention.studyMission.subtitle || 'Continue de onde parou nas aulas.'}
                  </p>
                </div>

                {/* Tempo de Tela sincronizado do celular (TikTok · Instagram · YouTube) */}
                <div className="p-3 rounded-2xl bg-surface-secondary/50 border border-border/50 space-y-2">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="font-medium text-text-secondary">Tempo em redes hoje (celular)</span>
                    <span className="text-text-muted">
                      {data?.attention.screenTime.hasData
                        ? `Meta ${data.attention.screenTime.limitMinutes}m`
                        : 'Atualize o app para sincronizar'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[
                      { label: 'TikTok', min: data?.attention.screenTime.tiktokMinutes ?? 0 },
                      { label: 'Instagram', min: data?.attention.screenTime.instagramMinutes ?? 0 },
                      { label: 'YouTube', min: data?.attention.screenTime.youtubeMinutes ?? 0 },
                    ].map((s) => {
                      const limit = data?.attention.screenTime.limitMinutes ?? 60;
                      const over = s.min >= limit;
                      const near = s.min >= limit * 0.75;
                      return (
                        <div key={s.label} className="p-2 rounded-xl bg-surface border border-border/50">
                          <div
                            className={`text-[15px] font-bold tabular-nums ${
                              over ? 'text-[#F0A8B0]' : near ? 'text-[#F2CFA0]' : 'text-text-primary'
                            }`}
                          >
                            {data?.attention.screenTime.hasData ? `${s.min}m` : '—'}
                          </div>
                          <div className="text-[10.5px] text-text-muted">{s.label}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border/40">
                <span className="text-[11.5px] text-text-muted">
                  {data?.attention.screenTime.shieldActive ? 'Escudo no celular ativo ✓' : 'Escudo pronto no app v1.6'}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveRoute('educacao')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#C6B7F5]/22 hover:bg-[#C6B7F5]/32 text-text-primary text-[12px] font-semibold"
                >
                  Começar agora
                </button>
              </div>
            </section>

            {/* BLOCO 4 — CORPO & ENERGIA (Menta #94DFC8 / Céu #9ACBF5) */}
            <section className="p-5 rounded-3xl bg-surface border border-[#94DFC8]/30 shadow-calm flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-[#94DFC8]/20 text-[#94DFC8] flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px]">watch</span>
                  </span>
                  <span className="text-[12.5px] font-semibold text-text-secondary">Corpo & Energia</span>
                </div>
                <span className="text-[11px] text-text-muted">
                  {data?.energy.hasWatchData
                    ? `Relógio · ${formatRelativeTime(data.energy.watchUpdatedAt)}`
                    : 'Aguardando relógio'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-2xl bg-surface-secondary/50 border border-border/50">
                  <div className="text-[18px] font-bold text-[#C6B7F5] tabular-nums">
                    {data?.energy.hasWatchData ? formatSleep(data.energy.sleepMinutes) : '—'}
                  </div>
                  <div className="text-[11px] text-text-muted mt-0.5">sono</div>
                </div>
                <div className="p-3 rounded-2xl bg-surface-secondary/50 border border-border/50">
                  <div className="text-[18px] font-bold text-[#94DFC8] tabular-nums">
                    {data?.energy.hasWatchData ? data.energy.steps.toLocaleString('pt-BR') : '—'}
                  </div>
                  <div className="text-[11px] text-text-muted mt-0.5">passos</div>
                </div>
                <div className="p-3 rounded-2xl bg-surface-secondary/50 border border-border/50">
                  <div className="text-[18px] font-bold text-[#F2CFA0] tabular-nums">
                    {data?.energy.hasWatchData ? `${data.energy.activeCalories}` : '—'}
                  </div>
                  <div className="text-[11px] text-text-muted mt-0.5">kcal</div>
                </div>
              </div>

              {/* Água persistida no banco */}
              <div className="space-y-2 pt-2 border-t border-border/40">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[12px] text-text-secondary">
                    Água hoje:{' '}
                    <strong className="text-text-primary">
                      {((data?.energy.waterMl ?? 0) / 1000).toFixed(2).replace('.', ',')} L
                    </strong>{' '}
                    <span className="text-text-muted">
                      / {((data?.energy.waterGoalMl ?? 2500) / 1000).toFixed(1).replace('.', ',')} L
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={addingWater}
                    onClick={() => void handleAddWater()}
                    className="btn-interactive px-3 py-1 rounded-xl bg-[#9ACBF5]/22 hover:bg-[#9ACBF5]/35 text-text-primary text-[12px] font-semibold"
                  >
                    +250 ml
                  </button>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-secondary overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#9ACBF5] to-[#94DFC8] transition-all duration-300"
                    style={{ width: `${waterPct}%` }}
                  />
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ABA 2 — CONSELHO DE IAS (com o botão automático de 4 IAs em paralelo!) */}
      {tab === 'conselho' && <IaHubV2LivePanel />}

      {/* ABA 3 — TAREFAS REAIS (Google Tasks + preservação segura de antigas do navegador) */}
      {tab === 'tarefas' && (
        <div className="flex flex-col gap-4">
          <div className="p-5 rounded-3xl bg-surface border border-border/70 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-bold text-text-primary">Suas tarefas reais</h2>
              <span className="text-[11.5px] text-text-muted">Conectado ao Google Tasks</span>
            </div>
            {data && data.agenda.openTasks.length > 0 ? (
              <div className="space-y-2">
                {data.agenda.openTasks.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-2xl bg-surface-secondary/50 border border-border/50 flex items-center justify-between gap-2"
                  >
                    <span className="text-[13px] text-text-primary">{t.title}</span>
                    {t.due_iso && (
                      <span className="text-[11px] text-text-muted shrink-0">
                        {t.due_iso.slice(8, 10)}/{t.due_iso.slice(5, 7)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-text-muted">Nenhuma tarefa aberta no seu Google Tasks agora.</p>
            )}
          </div>

          {legacyLocalTasks.length > 0 && (
            <div className="p-4 rounded-2xl bg-[#F2CFA0]/12 border border-[#F2CFA0]/35 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-semibold text-text-primary">
                  Anotações antigas guardadas neste navegador (preservadas pra você não perder)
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
                  Limpar rascunhos antigos
                </button>
              </div>
              <ul className="list-disc pl-5 text-[12px] text-text-secondary space-y-1">
                {legacyLocalTasks.map((title, idx) => (
                  <li key={`${idx}-${title}`}>{title}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* ABA 4 — MAPA & TRAJETO (GPS real do celular) */}
      {tab === 'mapa' && <MapaTrajetoHojeCard />}
    </main>
  );
}
