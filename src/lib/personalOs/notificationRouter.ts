/**
 * Notification Router + Web Push VAPID (Sprint 2 · Fase 3).
 * - Sanitiza automaticamente qualquer título/corpo contra PII sensível antes de enviar para a tela bloqueada.
 * - Registra toda tentativa em personal_notification_log.
 * - Desativa assinaturas expiradas (HTTP 404/410) automaticamente.
 */
import * as webpush from 'web-push';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { shieldSensitivePayload } from '@/lib/security/aiPrivacyShield';

export interface PushSubscriptionRow {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  device_label: string;
  is_active: boolean;
}

export interface NotificationDispatchInput {
  title: string;
  body: string;
  url?: string;
  jobId?: string | null;
}

export function isWebPushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() &&
      process.env.VAPID_PRIVATE_KEY?.trim(),
  );
}

/**
 * Backoff exponencial em segundos para retry de jobs duráveis:
 * tentativa 1 -> 60s, tentativa 2 -> 300s (5m), tentativa 3 -> 900s (15m).
 */
export function computeRetryBackoffSeconds(attemptNumber: number): number {
  const n = Math.max(1, Math.round(attemptNumber));
  if (n === 1) return 60;
  if (n === 2) return 300;
  return 900;
}

/**
 * Garante que notificações na tela bloqueada NUNCA contenham CPF, conta, cartão, e-mail, telefone ou valores altos sensíveis.
 */
export function sanitizeLockscreenNotification(title: string, body: string): { title: string; body: string } {
  const safeTitle = shieldSensitivePayload(String(title || 'Medusa').slice(0, 90)).shieldedText;
  const safeBody = shieldSensitivePayload(String(body || 'Abra o Medusa para ver os detalhes.').slice(0, 180)).shieldedText;
  return { title: safeTitle, body: safeBody };
}

export async function sendWebPushToOwnerDevices(
  input: NotificationDispatchInput,
): Promise<{ ok: boolean; sent: number; failed: number; skippedReason?: string }> {
  const pub = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '').trim();
  const priv = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const subject = (process.env.VAPID_SUBJECT || 'mailto:abimaelbalbino12@gmail.com').trim();

  if (!pub || !priv) {
    return { ok: false, sent: 0, failed: 0, skippedReason: 'vapid_not_configured' };
  }

  webpush.setVapidDetails(subject, pub, priv);

  const subs = await sbRest<PushSubscriptionRow[]>(
    `/rest/v1/personal_push_subscriptions?owner_key=eq.${FINANCE_OWNER_KEY}&is_active=eq.true&limit=20`,
  );

  if (!subs || subs.length === 0) {
    await sbRest('/rest/v1/personal_notification_log', {
      method: 'POST',
      prefer: 'return=minimal',
      body: {
        owner_key: FINANCE_OWNER_KEY,
        job_id: input.jobId || null,
        channel: 'web_push',
        status: 'skipped',
        summary: 'Nenhum dispositivo Web Push registrado ainda.',
      },
    });
    return { ok: true, sent: 0, failed: 0, skippedReason: 'no_active_devices' };
  }

  const safe = sanitizeLockscreenNotification(input.title, input.body);
  const payloadStr = JSON.stringify({
    title: safe.title,
    body: safe.body,
    url: input.url || '/',
  });

  let sent = 0;
  let failed = 0;

  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        },
        payloadStr,
        { TTL: 3600 },
      );
      sent += 1;
      await sbRest(`/rest/v1/personal_push_subscriptions?id=eq.${encodeURIComponent(sub.id)}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: { last_sent_at: new Date().toISOString(), last_error: null, updated_at: new Date().toISOString() },
      });
    } catch (err) {
      failed += 1;
      const statusCode = (err as { statusCode?: number })?.statusCode;
      const msg = err instanceof Error ? err.message : 'push_error';
      await sbRest(`/rest/v1/personal_push_subscriptions?id=eq.${encodeURIComponent(sub.id)}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: {
          ...(statusCode === 404 || statusCode === 410 ? { is_active: false } : {}),
          last_error: msg.slice(0, 240),
          updated_at: new Date().toISOString(),
        },
      });
    }
  }

  await sbRest('/rest/v1/personal_notification_log', {
    method: 'POST',
    prefer: 'return=minimal',
    body: {
      owner_key: FINANCE_OWNER_KEY,
      job_id: input.jobId || null,
      channel: 'web_push',
      status: sent > 0 ? 'sent' : 'failed',
      summary: `${safe.title} (${sent} enviado(s), ${failed} falha(s))`,
      error_detail: failed > 0 && sent === 0 ? 'Falha ao entregar em todos os dispositivos ativos' : null,
    },
  });

  return { ok: sent > 0, sent, failed };
}
