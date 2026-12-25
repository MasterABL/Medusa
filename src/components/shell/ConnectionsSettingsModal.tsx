'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { getSupabaseConfig } from '@/lib/supabaseClient';
import {
  isBrowserPushSupported,
  scheduleCloudTestJob,
  sendImmediateTestPush,
  subscribeDeviceToMedusaPush,
} from '@/lib/personalOs/pushClient';
import { playFeedback } from '@/lib/audioFeedback';

interface ConnectionsSettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function ConnectionsSettingsModal({ open, onClose }: ConnectionsSettingsModalProps) {
  const [loading, setLoading] = useState(false);
  const [iaStatus, setIaStatus] = useState<Record<string, boolean>>({});
  const [pluggyConfigured, setPluggyConfigured] = useState(false);
  const [pushDevices, setPushDevices] = useState(0);
  const [pushConfigured, setPushConfigured] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushFeedback, setPushFeedback] = useState<string | null>(null);
  const supabase = getSupabaseConfig();

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setLoading(true);
    setPushFeedback(null);
    Promise.all([
      fetch('/api/ia').then((r) => r.json()).catch(() => null),
      fetch('/api/pluggy').then((r) => r.json()).catch(() => null),
      fetch('/api/push/subscribe').then((r) => r.json()).catch(() => null),
    ]).then(([ia, pluggy, push]) => {
      if (!alive) return;
      if (ia?.providers) setIaStatus(ia.providers);
      setPluggyConfigured(Boolean(pluggy?.configured));
      if (push?.ok) {
        setPushConfigured(Boolean(push.configured));
        const activeCount = Number(push.activeDevices || 0);
        setPushDevices(activeCount);
        // Se o navegador já deu permissão de Notificações, sincroniza a inscrição Push automaticamente!
        if (
          activeCount === 0 &&
          push.configured &&
          isBrowserPushSupported() &&
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted'
        ) {
          void subscribeDeviceToMedusaPush().then((res) => {
            if (!alive) return;
            if (res.ok) {
              setPushDevices(1);
              setPushFeedback('Aparelho sincronizado automaticamente para notificações 24/7.');
            }
          });
        }
      }
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  const rows = [
    { name: 'Gemini API', ok: Boolean(iaStatus.gemini) },
    { name: 'OpenRouter', ok: Boolean(iaStatus.openrouter) },
    { name: 'Groq / Grok', ok: Boolean(iaStatus.groq) },
    { name: 'Pluggy Open Finance', ok: pluggyConfigured },
    { name: 'Supabase Postgres', ok: supabase.isConfigured },
    { name: `Notificações 24/7 (${pushDevices} aparelho${pushDevices === 1 ? '' : 's'})`, ok: pushConfigured && pushDevices > 0 },
  ];

  const handleEnablePush = async () => {
    setPushBusy(true);
    setPushFeedback(null);
    try {
      const res = await subscribeDeviceToMedusaPush();
      if (res.ok) {
        playFeedback('finance_confirm');
        setPushDevices((c) => Math.max(1, c));
        setPushFeedback('Notificações 24/7 ativadas neste aparelho.');
      } else {
        playFeedback('error');
        setPushFeedback(res.error || 'Não foi possível ativar.');
      }
    } catch (err) {
      playFeedback('error');
      setPushFeedback(err instanceof Error ? err.message : 'Erro ao ativar notificações.');
    } finally {
      setPushBusy(false);
    }
  };

  const handleTestPush = async () => {
    setPushBusy(true);
    setPushFeedback(null);
    try {
      const res = await sendImmediateTestPush();
      if (res.ok) {
        playFeedback('action');
        setPushFeedback(`Notificação de teste enviada (${res.sent ?? 1} aparelho).`);
      } else {
        playFeedback('error');
        setPushFeedback(res.error || 'Ative neste aparelho antes de testar.');
      }
    } catch (err) {
      playFeedback('error');
      setPushFeedback(err instanceof Error ? err.message : 'Erro ao enviar teste.');
    } finally {
      setPushBusy(false);
    }
  };

  const handleScheduleTest = async () => {
    setPushBusy(true);
    setPushFeedback(null);
    try {
      const res = await scheduleCloudTestJob(1);
      if (res.ok) {
        playFeedback('action');
        setPushFeedback('Job agendado na nuvem (~5 min). Pode fechar o navegador para testar.');
      } else {
        playFeedback('error');
        setPushFeedback(res.error || 'Não foi possível agendar.');
      }
    } catch (err) {
      playFeedback('error');
      setPushFeedback(err instanceof Error ? err.message : 'Erro ao agendar job.');
    } finally {
      setPushBusy(false);
    }
  };

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[100] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-surface border border-border/80 shadow-island p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-[#2E7D6A] dark:text-[#94DFC8]">tune</span>
            <h2 className="text-[15px] font-semibold text-text-primary">Configurações &amp; Conexões</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-text-muted hover:text-text-primary"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Seção Web Push 24/7 (Sprint 2 · Fase 3) */}
        <div className="rounded-xl bg-surface-secondary/50 border border-border/60 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-text-primary">Notificações 24/7 (app fechado)</span>
            <span className="text-[10.5px] font-mono text-text-muted">{pushDevices} ativo(s)</span>
          </div>
          {isBrowserPushSupported() ? (
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                disabled={pushBusy}
                onClick={() => void handleEnablePush()}
                className="px-3 py-1.5 rounded-lg bg-[#94DFC8] text-[#14221E] text-[11.5px] font-semibold disabled:opacity-50"
              >
                Ativar neste aparelho
              </button>
              <button
                type="button"
                disabled={pushBusy || pushDevices === 0}
                onClick={() => void handleTestPush()}
                className="px-3 py-1.5 rounded-lg bg-surface border border-border/70 text-[11.5px] font-medium text-text-primary disabled:opacity-45"
              >
                Testar agora
              </button>
              <button
                type="button"
                disabled={pushBusy || pushDevices === 0}
                onClick={() => void handleScheduleTest()}
                className="px-3 py-1.5 rounded-lg bg-surface border border-border/70 text-[11.5px] font-medium text-text-primary disabled:opacity-45"
              >
                Agendar nuvem
              </button>
            </div>
          ) : (
            <p className="text-[11.5px] text-text-muted">Instale o Medusa ou use Chrome/Edge para ativar notificações.</p>
          )}
          {pushFeedback && (
            <p className="text-[11.5px] text-[#2E7D6A] dark:text-[#94DFC8]">{pushFeedback}</p>
          )}
        </div>

        {loading ? (
          <p className="text-[12px] text-text-muted">Verificando conexões...</p>
        ) : (
          <div className="space-y-2">
            {rows.map((r) => (
              <div
                key={r.name}
                className="flex items-center justify-between p-2.5 rounded-xl bg-surface-secondary/60 border border-border/60 text-[12px]"
              >
                <span className="text-text-primary font-medium">{r.name}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10.5px] font-mono font-semibold ${
                    r.ok
                      ? 'bg-[#94DFC8]/20 text-[#2E7D6A] dark:text-[#94DFC8]'
                      : 'bg-surface border border-border/70 text-text-muted'
                  }`}
                >
                  {r.ok ? 'Ativo' : 'Pendente'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
