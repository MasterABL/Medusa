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
  const [googleStatus, setGoogleStatus] = useState<{
    configured: boolean;
    connected: boolean;
    status: string;
    googleEmail: string | null;
    counts: { events: number; emails: number; tasks: number };
    lastError: string | null;
  }>({
    configured: false,
    connected: false,
    status: 'disconnected',
    googleEmail: null,
    counts: { events: 0, emails: 0, tasks: 0 },
    lastError: null,
  });
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleFeedback, setGoogleFeedback] = useState<string | null>(null);
  const [androidDevices, setAndroidDevices] = useState<Array<{ id: string; device_name: string; last_seen_at: string | null }>>([]);
  const [androidHealth, setAndroidHealth] = useState<{ steps_count?: number; sleep_minutes?: number; snapshot_date?: string } | null>(null);
  const [androidToken, setAndroidToken] = useState<string | null>(null);
  const [androidBusy, setAndroidBusy] = useState(false);
  const [androidFeedback, setAndroidFeedback] = useState<string | null>(null);
  const supabase = getSupabaseConfig();

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setLoading(true);
    setPushFeedback(null);
    setGoogleFeedback(null);
    setAndroidFeedback(null);
    setAndroidToken(null);
    Promise.all([
      fetch('/api/ia').then((r) => r.json()).catch(() => null),
      fetch('/api/pluggy').then((r) => r.json()).catch(() => null),
      fetch('/api/push/subscribe').then((r) => r.json()).catch(() => null),
      fetch('/api/google/status').then((r) => r.json()).catch(() => null),
      fetch('/api/android/pair').then((r) => r.json()).catch(() => null),
    ]).then(([ia, pluggy, push, google, android]) => {
      if (!alive) return;
      if (ia?.providers) setIaStatus(ia.providers);
      setPluggyConfigured(Boolean(pluggy?.configured));
      if (android?.ok) {
        setAndroidDevices(Array.isArray(android.devices) ? android.devices : []);
        setAndroidHealth(
          Array.isArray(android.latestHealth) && android.latestHealth.length > 0
            ? android.latestHealth[0]
            : null,
        );
      }
      if (google) {
        setGoogleStatus({
          configured: Boolean(google.configured),
          connected: Boolean(google.connected),
          status: String(google.status || 'disconnected'),
          googleEmail: typeof google.googleEmail === 'string' ? google.googleEmail : null,
          counts: {
            events: Number(google.counts?.events || 0),
            emails: Number(google.counts?.emails || 0),
            tasks: Number(google.counts?.tasks || 0),
          },
          lastError: typeof google.lastError === 'string' ? google.lastError : null,
        });
      }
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
    { name: 'Google Gemini (IA)', ok: Boolean(iaStatus.gemini) },
    { name: 'Conselho de IAs', ok: Boolean(iaStatus.openrouter) },
    { name: 'Respostas rápidas (IA)', ok: Boolean(iaStatus.groq) },
    { name: 'Conexão bancária (Open Finance)', ok: pluggyConfigured },
    { name: 'Banco na nuvem (Salvo & seguro)', ok: supabase.isConfigured },
    { name: `Notificações 24/7 (${pushDevices} ${pushDevices === 1 ? 'aparelho' : 'aparelhos'})`, ok: pushConfigured && pushDevices > 0 },
    { name: 'Google (Gmail · Agenda · Tasks)', ok: googleStatus.connected },
    { name: `Celular Android (${androidDevices.length} ${androidDevices.length === 1 ? 'pareado' : 'pareados'})`, ok: androidDevices.length > 0 },
  ];

  const handleCreateAndroidPair = async () => {
    setAndroidBusy(true);
    setAndroidFeedback(null);
    try {
      const res = await fetch('/api/android/pair', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create', deviceName: 'Xiaomi HyperOS · Abimael' }),
      });
      const data = await res.json();
      if (res.ok && data?.pairingToken) {
        playFeedback('finance_confirm');
        setAndroidToken(String(data.pairingToken));
        setAndroidDevices((prev) => [
          { id: String(data.deviceId || 'new'), device_name: String(data.deviceName || 'Android'), last_seen_at: null },
          ...prev,
        ]);
        setAndroidFeedback('Chave gerada! Cole no app Medusa Android (exibida só uma vez).');
      } else {
        playFeedback('error');
        setAndroidFeedback(data?.error || 'Não foi possível gerar chave Android.');
      }
    } catch {
      playFeedback('error');
      setAndroidFeedback('Erro ao gerar pareamento Android.');
    } finally {
      setAndroidBusy(false);
    }
  };

  const handleSendAndroidDnd = async (command: 'enable_dnd' | 'disable_dnd') => {
    setAndroidBusy(true);
    setAndroidFeedback(null);
    try {
      const res = await fetch('/api/android/focus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command, durationMinutes: 25, reason: 'Modo Foco Medusa' }),
      });
      if (res.ok) {
        playFeedback('action');
        setAndroidFeedback(command === 'enable_dnd' ? 'Comando Não Perturbe enviado ao celular.' : 'Comando para liberar notificações enviado.');
      }
    } finally {
      setAndroidBusy(false);
    }
  };

  const handleGoogleSync = async () => {
    setGoogleBusy(true);
    setGoogleFeedback(null);
    try {
      const res = await fetch('/api/google/sync', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data) {
        playFeedback('finance_confirm');
        setGoogleStatus((prev) => ({
          ...prev,
          counts: {
            events: Number(data.eventsSynced ?? prev.counts.events),
            emails: Number(data.emailsSynced ?? prev.counts.emails),
            tasks: Number(data.tasksSynced ?? prev.counts.tasks),
          },
        }));
        setGoogleFeedback(
          `Sincronizado: ${data.eventsSynced ?? 0} eventos, ${data.emailsSynced ?? 0} e-mails e ${data.tasksSynced ?? 0} tarefas.`,
        );
      } else {
        playFeedback('error');
        setGoogleFeedback(data?.error || 'Falha ao sincronizar conta Google.');
      }
    } catch (err) {
      playFeedback('error');
      setGoogleFeedback(err instanceof Error ? err.message : 'Erro ao sincronizar Google.');
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleGoogleDisconnect = async () => {
    setGoogleBusy(true);
    setGoogleFeedback(null);
    try {
      const res = await fetch('/api/google/disconnect', { method: 'POST' });
      if (res.ok) {
        playFeedback('action');
        setGoogleStatus((prev) => ({
          ...prev,
          connected: false,
          status: 'disconnected',
          googleEmail: null,
        }));
        setGoogleFeedback('Conta Google desconectada.');
      }
    } catch {
      setGoogleFeedback('Erro ao desconectar conta Google.');
    } finally {
      setGoogleBusy(false);
    }
  };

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
        setPushFeedback(`O serviço aceitou o teste para ${res.sent} dispositivo(s). Confira se o aviso apareceu.`);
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
        setPushFeedback('Teste agendado na nuvem (~5 min). Pode fechar o navegador para conferir.');
      } else {
        playFeedback('error');
        setPushFeedback(res.error || 'Não foi possível agendar.');
      }
    } catch (err) {
      playFeedback('error');
      setPushFeedback(err instanceof Error ? err.message : 'Não foi possível agendar o teste agora.');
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
            <span className="text-[10.5px] font-mono text-text-muted">
              {pushDevices === 1 ? '1 ativo' : `${pushDevices} ativos`}
            </span>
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

        {/* Seção Google OAuth Real (Fase 4: Gmail + Agenda + Tasks) */}
        <div className="rounded-xl bg-surface-secondary/50 border border-border/60 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-text-primary">Google (Gmail · Agenda · Tasks)</span>
            <span className="text-[10.5px] font-mono text-text-muted">
              {googleStatus.connected
                ? googleStatus.googleEmail || 'Conectado'
                : googleStatus.status === 'needs_reauth'
                  ? 'Reconectar'
                  : 'Desconectado'}
            </span>
          </div>

          {!googleStatus.configured ? (
            <p className="text-[11.5px] text-text-muted">
              Login direto com o Google ainda não configurado neste ambiente.
            </p>
          ) : googleStatus.connected ? (
            <div className="space-y-2">
              <div className="text-[11px] text-text-muted">
                {googleStatus.counts.events} eventos · {googleStatus.counts.emails} e-mails · {googleStatus.counts.tasks} tarefas
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  disabled={googleBusy}
                  onClick={() => void handleGoogleSync()}
                  className="px-3 py-1.5 rounded-lg bg-[#94DFC8] text-[#14221E] text-[11.5px] font-semibold disabled:opacity-50"
                >
                  {googleBusy ? 'Sincronizando...' : 'Sincronizar agora'}
                </button>
                <button
                  type="button"
                  disabled={googleBusy}
                  onClick={() => void handleGoogleDisconnect()}
                  className="px-3 py-1.5 rounded-lg bg-surface border border-border/70 text-[11.5px] font-medium text-text-primary disabled:opacity-45"
                >
                  Desconectar
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 flex-wrap">
              <a
                href="/api/google/oauth/start?returnTo=/"
                className="px-3 py-1.5 rounded-lg bg-[#9ACBF5] text-[#14202C] text-[11.5px] font-semibold"
              >
                {googleStatus.status === 'needs_reauth' ? 'Reconectar Google' : 'Conectar conta Google'}
              </a>
            </div>
          )}

          {googleFeedback && (
            <p className="text-[11.5px] text-[#2E7D6A] dark:text-[#94DFC8]">{googleFeedback}</p>
          )}
        </div>

        {/* Seção App Android Nativo (Fase 5B: HyperOS · DND · Health Connect) */}
        <div className="rounded-xl bg-surface-secondary/50 border border-border/60 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-text-primary">Celular Android (Saúde &amp; Rotina)</span>
            <span className="text-[10.5px] font-mono text-text-muted">
              {androidDevices.length === 1 ? '1 aparelho' : `${androidDevices.length} aparelhos`}
            </span>
          </div>

          {androidHealth && (
            <p className="text-[11px] text-text-muted">
              Saúde ({androidHealth.snapshot_date}): {androidHealth.steps_count ?? 0} passos ·{' '}
              {Math.round(((androidHealth.sleep_minutes ?? 0) / 60) * 10) / 10}h sono
            </p>
          )}

          <div className="flex items-center gap-2 flex-wrap">
            <a
              href="https://github.com/MasterABL/Medusa/releases/download/android-latest/medusa-android.apk"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-[#94DFC8] text-[#14221E] text-[11.5px] font-semibold"
            >
              Baixar App (.apk)
            </a>
            <button
              type="button"
              disabled={androidBusy}
              onClick={() => void handleCreateAndroidPair()}
              className="px-3 py-1.5 rounded-lg bg-[#C6B7F5] text-[#1C1829] text-[11.5px] font-semibold disabled:opacity-50"
            >
              Gerar chave Android
            </button>
            {androidDevices.length > 0 && (
              <>
                <button
                  type="button"
                  disabled={androidBusy}
                  onClick={() => void handleSendAndroidDnd('enable_dnd')}
                  className="px-3 py-1.5 rounded-lg bg-surface border border-border/70 text-[11.5px] font-medium text-text-primary disabled:opacity-45"
                >
                  Ativar Não Perturbe
                </button>
                <button
                  type="button"
                  disabled={androidBusy}
                  onClick={() => void handleSendAndroidDnd('disable_dnd')}
                  className="px-3 py-1.5 rounded-lg bg-surface border border-border/70 text-[11.5px] font-medium text-text-primary disabled:opacity-45"
                >
                  Liberar celular
                </button>
              </>
            )}
          </div>

          {androidToken && (
            <div className="p-2 rounded-lg bg-surface border border-border/80 flex items-center justify-between gap-2">
              <code className="text-[10.5px] font-mono text-text-primary break-all">{androidToken}</code>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(androidToken);
                  setAndroidFeedback('Chave copiada!');
                }}
                className="shrink-0 px-2 py-1 rounded-md bg-[#94DFC8] text-[#14221E] text-[10.5px] font-semibold"
              >
                Copiar
              </button>
            </div>
          )}

          {androidFeedback && (
            <p className="text-[11.5px] text-[#2E7D6A] dark:text-[#94DFC8]">{androidFeedback}</p>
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
