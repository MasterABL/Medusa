'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ContextPanelSection } from '@/components/shell/ContextPanelSection';
import { useShell } from '@/context/ShellContext';
import { useFinance } from '@/context/FinanceContext';
import { playFeedback } from '@/lib/audioFeedback';
import { trackMedusaSignal } from '@/lib/learning/medusaLearner';
import { formatBrl } from '@/components/financas/AnimatedMoney';

interface PanelCockpit {
  now: { todayIso: string };
  agenda: {
    openTasks: Array<{ id: string; due_iso: string | null }>;
  };
  attention: {
    focus: { active: boolean; state: 'idle' | 'pending' | 'applied'; reason: string | null };
    screenTime: {
      hasData: boolean;
      tiktokMinutes: number;
      instagramMinutes: number;
      youtubeMinutes: number;
      limitMinutes: number;
      shieldActive: boolean;
    };
  };
}

/**
 * Painel lateral 100% complementar e acionável da guia HOJE:
 * Zero repetição de Compromissos de Hoje, bateria ou métricas passivas.
 * Foco em: (1) Próximos vencimentos de Finanças, (2) Estado do Foco & Uso de Redes com botão rápido,
 * (3) Pendências e atalhos rápidos para Conselho e E-mail.
 */
export function TodayContextPanel() {
  const { setActiveRoute, toggleQuiet, setIslandActivity } = useShell();
  const { radar } = useFinance();
  const [cockpit, setCockpit] = useState<PanelCockpit | null>(null);
  const [togglingFocus, setTogglingFocus] = useState(false);

  const loadPanel = useCallback(async () => {
    try {
      const res = await fetch('/api/hoje/cockpit', { cache: 'no-store' });
      const data = res.ok ? await res.json() : null;
      if (data?.ok) setCockpit(data);
    } catch {
      // mantém estado atual
    }
  }, []);

  useEffect(() => {
    void loadPanel();
  }, [loadPanel]);

  const overdueTaskCount = useMemo(() => {
    if (!cockpit) return 0;
    const todayIso = cockpit.now.todayIso;
    return (cockpit.agenda.openTasks || []).filter((t) => Boolean(t.due_iso && t.due_iso.slice(0, 10) < todayIso)).length;
  }, [cockpit]);

  const focusActive = Boolean(cockpit?.attention.focus.active);
  const screenTime = cockpit?.attention.screenTime;
  const totalSocialMinutes = screenTime
    ? screenTime.tiktokMinutes + screenTime.instagramMinutes + screenTime.youtubeMinutes
    : 0;

  const handleToggleFocus = async () => {
    if (togglingFocus) return;
    const nextOn = !focusActive;
    setTogglingFocus(true);
    playFeedback(nextOn ? 'success' : 'press');
    trackMedusaSignal('focus_start', 'hoje', nextOn ? 'panel_focus_on' : 'panel_focus_off');
    try {
      toggleQuiet(nextOn);
      setIslandActivity(
        nextOn
          ? { title: 'Foco ligado em tudo', desc: 'Site, celular e extensão blindados', badge: 'FOCO', state: 'active' }
          : null,
      );
      await fetch('/api/android/focus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: nextOn ? 'enable_dnd' : 'disable_dnd',
          durationMinutes: 45,
          reason: nextOn ? 'Foco rápido · Painel Hoje' : 'Foco encerrado · Painel Hoje',
        }),
      });
      await loadPanel();
    } finally {
      setTogglingFocus(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* 1. Próximos vencimentos de Finanças */}
      <ContextPanelSection
        label="Próximos vencimentos"
        rightSlot={
          <button
            type="button"
            onClick={() => {
              playFeedback('press');
              setActiveRoute('financas');
            }}
            className="text-[10.5px] font-medium text-[#2E7D6A] dark:text-[#94DFC8] hover:underline"
          >
            Ir pra Finanças →
          </button>
        }
      >
        {radar.length === 0 ? (
          <p className="text-[11.5px] text-text-muted">Nenhum vencimento nos próximos 15 dias.</p>
        ) : (
          <div className="space-y-1.5">
            {radar.slice(0, 4).map((item) => {
              const absDays = Math.abs(item.daysUntilDue);
              const dueText =
                item.daysUntilDue < 0
                  ? `Atrasada há ${absDays} ${absDays === 1 ? 'dia' : 'dias'}`
                  : item.daysUntilDue === 0
                    ? 'Vence hoje'
                    : item.daysUntilDue === 1
                      ? 'Amanhã'
                      : `Em ${item.daysUntilDue} dias`;
              const isAlert = item.daysUntilDue <= 2;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playFeedback('press');
                    setActiveRoute('financas');
                  }}
                  className={`w-full px-2.5 py-1.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                    isAlert
                      ? 'bg-[#F0A8B0]/14 border-[#F0A8B0]/40'
                      : 'bg-surface-secondary/50 border-border/60 hover:border-[#94DFC8]/60'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[12px] font-medium text-text-primary truncate">{item.title}</div>
                    <div
                      className={`text-[10px] font-mono ${
                        isAlert ? 'text-[#B95C68] dark:text-[#F0A8B0] font-semibold' : 'text-text-muted'
                      }`}
                    >
                      {dueText}
                    </div>
                  </div>
                  <span className="text-[11.5px] font-mono font-semibold text-text-primary shrink-0">
                    {formatBrl(item.amount)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </ContextPanelSection>

      {/* 2. Estado do Foco & Uso de Redes hoje */}
      <ContextPanelSection label="Foco & Redes hoje">
        <div className="p-3 rounded-xl bg-surface-secondary/45 border border-border/60 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-[12px]">
            <span className="text-text-secondary">Modo Foco</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                focusActive
                  ? 'bg-[#94DFC8]/25 text-[#2E7D6A] dark:text-[#94DFC8]'
                  : 'bg-surface text-text-muted border border-border/60'
              }`}
            >
              {focusActive
                ? cockpit?.attention.focus.state === 'applied'
                  ? 'Ativo no celular'
                  : 'Ativando...'
                : 'Desligado'}
            </span>
          </div>

          {screenTime?.hasData ? (
            <div className="space-y-1 text-[11px] text-text-secondary">
              <div className="flex items-center justify-between">
                <span>Uso acumulado</span>
                <strong className="font-mono text-text-primary">
                  {totalSocialMinutes} min / {screenTime.limitMinutes} min
                </strong>
              </div>
              <div className="flex items-center gap-2 text-[10.5px] text-text-muted">
                <span>TikTok {screenTime.tiktokMinutes}m</span>
                <span>·</span>
                <span>Insta {screenTime.instagramMinutes}m</span>
                <span>·</span>
                <span>YT {screenTime.youtubeMinutes}m</span>
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-text-muted">Sem leitura de uso de redes registrada hoje.</p>
          )}

          <button
            type="button"
            disabled={togglingFocus}
            onClick={() => void handleToggleFocus()}
            className={`w-full py-1.5 px-3 rounded-xl text-[11.5px] font-semibold transition-colors ${
              focusActive
                ? 'bg-[#F0A8B0]/25 text-[#B95C68] dark:text-[#F0A8B0] border border-[#F0A8B0]/45'
                : 'bg-[#94DFC8] text-[#14221E] hover:bg-[#A6E6D2]'
            }`}
          >
            {togglingFocus ? 'Atualizando...' : focusActive ? 'Encerrar Foco' : 'Ativar Foco (45 min)'}
          </button>
        </div>
      </ContextPanelSection>

      {/* 3. Pendências & Atalhos rápidos */}
      <ContextPanelSection label="Pendências & Atalhos" noBorder>
        <div className="space-y-2">
          {overdueTaskCount > 0 && (
            <button
              type="button"
              onClick={() => {
                playFeedback('press');
                window.dispatchEvent(new CustomEvent('medusa:hoje-tab', { detail: { tab: 'tarefas' } }));
              }}
              className="w-full px-3 py-2 rounded-xl bg-[#F2CFA0]/18 border border-[#F2CFA0]/45 flex items-center justify-between gap-2 text-[11.5px] text-left hover:border-[#F2CFA0]"
            >
              <span className="font-medium text-text-primary">
                {overdueTaskCount === 1 ? '1 tarefa atrasada' : `${overdueTaskCount} tarefas atrasadas`}
              </span>
              <span className="text-[11px] font-semibold text-[#9E6F32] dark:text-[#F2CFA0]">Abrir →</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                playFeedback('press');
                window.dispatchEvent(new CustomEvent('medusa:hoje-tab', { detail: { tab: 'conselho' } }));
              }}
              className="px-3 py-2 rounded-xl bg-[#C6B7F5]/18 border border-[#C6B7F5]/40 hover:border-[#C6B7F5] text-left space-y-0.5 transition-colors"
            >
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-text-primary">
                <span className="material-symbols-outlined text-[15px] text-[#8B7AC9] dark:text-[#C6B7F5]">forum</span>
                <span>Conselho</span>
              </div>
              <p className="text-[10px] text-text-muted">Perguntar às IAs</p>
            </button>

            <button
              type="button"
              onClick={() => {
                playFeedback('press');
                setActiveRoute('email');
              }}
              className="px-3 py-2 rounded-xl bg-[#9ACBF5]/18 border border-[#9ACBF5]/40 hover:border-[#9ACBF5] text-left space-y-0.5 transition-colors"
            >
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-text-primary">
                <span className="material-symbols-outlined text-[15px] text-[#3B74A6] dark:text-[#9ACBF5]">mail</span>
                <span>E-mail</span>
              </div>
              <p className="text-[10px] text-text-muted">Caixa de entrada</p>
            </button>
          </div>
        </div>
      </ContextPanelSection>
    </div>
  );
}
