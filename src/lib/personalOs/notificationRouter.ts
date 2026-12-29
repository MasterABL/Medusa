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
  preferMobileOnly?: boolean;
  expiresAtIso?: string | null;
}

export function isMobileSubscription(sub: Pick<PushSubscriptionRow, 'device_label'>): boolean {
  return /android|iphone|xiaomi|mobile|celular/i.test(sub.device_label || '');
}

/**
 * Prioriza o celular e evita duplicar avisos no notebook quando o celular está ativo.
 * Se o envio no celular falhar, o notebook permanece como fallback automático.
 */
export function partitionSubscriptionsByPriority(subs: PushSubscriptionRow[]): {
  primary: PushSubscriptionRow[];
  fallbackDesktop: PushSubscriptionRow[];
} {
  const mobile = subs.filter(isMobileSubscription);
  const desktop = subs.filter((s) => !isMobileSubscription(s));
  if (mobile.length > 0) {
    return { primary: mobile, fallbackDesktop: desktop };
  }
  return { primary: desktop, fallbackDesktop: [] };
}

export function isNotificationJobExpired(
  runAtIso: string | null | undefined,
  maxAgeMinutes = 180,
  now = new Date(),
  explicitExpiresAtIso?: string | null,
): boolean {
  const nowMs = now.getTime();
  if (explicitExpiresAtIso) {
    const expMs = Date.parse(explicitExpiresAtIso);
    if (Number.isFinite(expMs)) return nowMs > expMs;
  }
  if (!runAtIso) return false;
  const runMs = Date.parse(runAtIso);
  if (!Number.isFinite(runMs)) return false;
  return nowMs - runMs > maxAgeMinutes * 60_000;
}

export function isDeadLetterEligibleForRecovery(
  job: { status?: string; attempts?: number; max_attempts?: number; run_at?: string | null; updated_at?: string | null },
  now = new Date(),
): boolean {
  if (job.status !== 'dead_letter') return false;
  if (isNotificationJobExpired(job.run_at, 360, now)) return false;
  if (job.updated_at) {
    const lastMs = Date.parse(job.updated_at);
    // Exige janela mínima de 30 min de resfriamento antes de tentar recuperar um dead_letter (previne loops)
    if (Number.isFinite(lastMs) && now.getTime() - lastMs < 30 * 60_000) return false;
  }
  return (job.attempts ?? 0) <= (job.max_attempts ?? 3) + 1;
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
 * Garante que notificações na tela bloqueada NUNCA contenham CPF, conta, cartão, e-mail, telefone ou valores monetários exatos.
 */
export function sanitizeLockscreenNotification(
  title: string,
  body: string,
  opts: { maskCurrency?: boolean } = {},
): { title: string; body: string } {
  // Redact before truncation so long values and credentials cannot leak partial digits.
  const redact = (text: string, limit: number) => {
    const withoutCurrency = opts.maskCurrency === false ? text : text
      .replace(/(?:R\$|BRL|US\$|\$|€)\s*[-+]?\s*\d+(?:[.,\s]\d+)*/gi, 'R$ •••')
      .replace(/\d+(?:[.,]\d+)*\s*(?:reais|BRL)\b/gi, '•••');
    // Oculta códigos médicos CID-10 e medições clínicas numéricas na tela bloqueada
    const withoutMedical = withoutCurrency
      .replace(/\bCID(?:-?10)?\s*[:#-]?\s*[A-Z]\d{2}(?:\.\d)?\b/gi, '[dado médico oculto]')
      .replace(/\b(?:glicemia|hemoglobina|colesterol|triglicer[íi]deos|press[ãa]o|creatinina|tsh)\s*[:=]?\s*\d+(?:[.,/]\d+)?\s*(?:mg\/dL|g\/dL|mmHg|mIU\/L|%)?/gi, '[dado médico oculto]');
    return shieldSensitivePayload(withoutMedical).shieldedText.slice(0, limit);
  };
  const safeTitle = redact(String(title || 'Medusa'), 90);
  const safeBody = redact(String(body || 'Abra o Medusa para ver os detalhes.'), 180);
  return { title: safeTitle, body: safeBody };
}

export type AiNotificationUrgency = 'normal' | 'high' | 'critical';

export const AI_DAILY_NOTIFICATION_LIMIT = 8;
export const AI_CRITICAL_DAILY_CAP = 10;

/**
 * Trava de silêncio noturno (22:00–07:00 America/Sao_Paulo = UTC-3).
 * Notificações normais ou altas nesse intervalo são adiadas automaticamente para 07:15 BRT.
 * Apenas urgency === 'critical' fura o silêncio noturno.
 */
export function adjustForQuietHoursBrt(
  requested: Date,
  urgency: AiNotificationUrgency = 'normal',
): { scheduledAt: Date; deferredByQuietHours: boolean } {
  if (urgency === 'critical') {
    return { scheduledAt: requested, deferredByQuietHours: false };
  }
  // America/Sao_Paulo = UTC-3 (sem horário de verão)
  const BRT_OFFSET_MS = -3 * 60 * 60 * 1000;
  const brtMs = requested.getTime() + BRT_OFFSET_MS;
  const brtDate = new Date(brtMs);
  const brtHour = brtDate.getUTCHours();

  if (brtHour >= 22 || brtHour < 7) {
    const targetBrt = new Date(brtMs);
    if (brtHour >= 22) {
      targetBrt.setUTCDate(targetBrt.getUTCDate() + 1);
    }
    targetBrt.setUTCHours(7, 15, 0, 0);
    return {
      scheduledAt: new Date(targetBrt.getTime() - BRT_OFFSET_MS),
      deferredByQuietHours: true,
    };
  }

  return { scheduledAt: requested, deferredByQuietHours: false };
}

export interface ScheduleAiNotificationInput {
  senderAgent: string;
  title: string;
  body: string;
  targetUrl?: string;
  runAtIso?: string;
  delayMinutes?: number;
  urgency?: AiNotificationUrgency;
  sendNow?: boolean;
}

export interface ScheduleAiNotificationResult {
  ok: boolean;
  deliveredImmediately?: boolean;
  deferredByQuietHours?: boolean;
  scheduledAt?: string;
  dailyCount?: number;
  dailyLimit?: number;
  title?: string;
  body?: string;
  blockedReason?: 'daily_limit_reached' | 'invalid_input';
  error?: string;
}

/**
 * Agenda ou dispara notificação personalizada de uma IA com 3 travas obrigatórias:
 * 1) Anti-spam diário (máx. 8/dia; até 10 se critical)
 * 2) Silêncio noturno (22h–07h BRT, salvo critical)
 * 3) Mascaramento anti-PII e anti-valores na tela bloqueada
 */
export async function scheduleAiOwnerNotification(
  input: ScheduleAiNotificationInput,
): Promise<ScheduleAiNotificationResult> {
  const rawTitle = String(input.title || '').trim();
  const rawBody = String(input.body || '').trim();
  if (!rawTitle || !rawBody) {
    return { ok: false, blockedReason: 'invalid_input', error: 'Título e mensagem são obrigatórios.' };
  }

  const urgency: AiNotificationUrgency =
    input.urgency === 'critical' || input.urgency === 'high' ? input.urgency : 'normal';
  const sender = String(input.senderAgent || 'Medusa IA').slice(0, 32);
  const safeTargetUrl =
    typeof input.targetUrl === 'string' && input.targetUrl.startsWith('/') && !input.targetUrl.startsWith('//')
      ? input.targetUrl
      : '/';

  // Trava 1: Anti-spam diário (últimas 24h em personal_os_jobs com job_type=ai_custom)
  const sinceIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const recentAiJobs = await sbRest<Array<{ id: string }>>(
    `personal_os_jobs?owner_key=eq.${FINANCE_OWNER_KEY}&job_type=eq.ai_custom&created_at=gte.${encodeURIComponent(sinceIso)}&select=id&limit=20`,
  ).catch(() => null);
  if (!Array.isArray(recentAiJobs)) return { ok: false, error: 'Não foi possível conferir o limite de avisos. Tente mais tarde.' };
  const usedCount = Array.isArray(recentAiJobs) ? recentAiJobs.length : 0;
  const effectiveCap = urgency === 'critical' ? AI_CRITICAL_DAILY_CAP : AI_DAILY_NOTIFICATION_LIMIT;

  if (usedCount >= effectiveCap) {
    return {
      ok: false,
      blockedReason: 'daily_limit_reached',
      dailyCount: usedCount,
      dailyLimit: effectiveCap,
      error: `Limite anti-spam diário atingido (${usedCount}/${effectiveCap} notificações de IA nas últimas 24h).`,
    };
  }

  // Trava 2: Mascaramento anti-PII + valores monetários na tela bloqueada
  const prefixedTitle = rawTitle.toLowerCase().includes(sender.toLowerCase())
    ? rawTitle
    : `${sender} · ${rawTitle}`;
  const safe = sanitizeLockscreenNotification(prefixedTitle, rawBody, { maskCurrency: true });

  // Calcula horário alvo
  let baseDate = new Date();
  if (input.runAtIso && !Number.isNaN(Date.parse(input.runAtIso))) {
    baseDate = new Date(input.runAtIso);
  } else if (typeof input.delayMinutes === 'number' && Number.isFinite(input.delayMinutes) && input.delayMinutes > 0) {
    baseDate = new Date(Date.now() + Math.min(43200, Math.round(input.delayMinutes)) * 60_000);
  } else if (!input.sendNow) {
    baseDate = new Date(Date.now() + 60_000);
  }

  // Trava 3: Silêncio noturno (22:00–07:00 BRT)
  const { scheduledAt, deferredByQuietHours } = adjustForQuietHoursBrt(baseDate, urgency);
  const scheduledIso = scheduledAt.toISOString();
  const idempotencyKey = `ai-${sender.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;

  const shouldDeliverNow = Boolean(input.sendNow) && !deferredByQuietHours && scheduledAt.getTime() <= Date.now() + 5000;

  if (shouldDeliverNow) {
    const dispatch = await sendWebPushToOwnerDevices({
      title: safe.title,
      body: safe.body,
      url: safeTargetUrl,
    });
    const recorded = await sbRest('personal_os_jobs', {
      method: 'POST',
      prefer: 'return=minimal',
      body: {
        owner_key: FINANCE_OWNER_KEY,
        idempotency_key: idempotencyKey,
        job_type: 'ai_custom',
        title: safe.title,
        body: safe.body,
        target_url: safeTargetUrl,
        run_at: scheduledIso,
        status: dispatch.ok ? 'done' : 'queued',
        completed_at: dispatch.ok ? new Date().toISOString() : null,
      },
    }).then(() => true, () => false);

    if (!recorded && !dispatch.ok) {
      return {ok:false, deliveredImmediately:false, error:'Envio e agendamento sem confirmação.'};
    }
    return {
      ok: true,
      ...(!recorded ? {error:'Provedor aceitou, mas o registro ficou sem confirmação.'} : {}),
      deliveredImmediately: dispatch.ok,
      deferredByQuietHours: false,
      scheduledAt: scheduledIso,
      dailyCount: usedCount + 1,
      dailyLimit: effectiveCap,
      title: safe.title,
      body: safe.body,
    };
  }

  await sbRest('personal_os_jobs', {
    method: 'POST',
    prefer: 'return=minimal',
    body: {
      owner_key: FINANCE_OWNER_KEY,
      idempotency_key: idempotencyKey,
      job_type: 'ai_custom',
      title: safe.title,
      body: safe.body,
      target_url: safeTargetUrl,
      run_at: scheduledIso,
      status: 'queued',
    },
  });

  return {
    ok: true,
    deliveredImmediately: false,
    deferredByQuietHours,
    scheduledAt: scheduledIso,
    dailyCount: usedCount + 1,
    dailyLimit: effectiveCap,
    title: safe.title,
    body: safe.body,
  };
}

const NOTIFY_DIRECTIVE_RE = /\[\[MEDUSA_NOTIFY:(\{[\s\S]*?\})\]\]/;

/**
 * Extrai e executa diretiva opcional `[[MEDUSA_NOTIFY:{...}]]` emitida pela Medusa IA
 * quando o Abimael pede um lembrete/notificação push no chat. Remove a tag do texto visível.
 */
export async function processAiNotificationDirective(
  rawText: string,
  senderAgent = 'Medusa IA',
): Promise<{ cleanText: string; notification?: ScheduleAiNotificationResult }> {
  const match = rawText.match(NOTIFY_DIRECTIVE_RE);
  if (!match) return { cleanText: rawText };

  const cleanText = rawText.replace(NOTIFY_DIRECTIVE_RE, '').trim();
  try {
    const parsed = JSON.parse(match[1]) as Partial<ScheduleAiNotificationInput>;
    if (!parsed.title || !parsed.body) return { cleanText };
    const notification = await scheduleAiOwnerNotification({
      senderAgent,
      title: String(parsed.title),
      body: String(parsed.body),
      targetUrl: typeof parsed.targetUrl === 'string' ? parsed.targetUrl : '/',
      runAtIso: typeof parsed.runAtIso === 'string' ? parsed.runAtIso : undefined,
      delayMinutes: typeof parsed.delayMinutes === 'number' ? parsed.delayMinutes : undefined,
      urgency: parsed.urgency || 'normal',
      sendNow: Boolean(parsed.sendNow),
    });
    return { cleanText, notification };
  } catch {
    return { cleanText };
  }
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
    return { ok: false, sent: 0, failed: 0, skippedReason: 'no_active_devices' };
  }

  const safe = sanitizeLockscreenNotification(input.title, input.body);
  const payloadStr = JSON.stringify({
    title: safe.title,
    body: safe.body,
    tag: input.jobId ? `medusa-${input.jobId}` : undefined,
    url: input.url || '/',
  });

  if (isNotificationJobExpired(null, 180, new Date(), input.expiresAtIso)) {
    return { ok: false, sent: 0, failed: 0, skippedReason: 'job_expired' };
  }

  let sent = 0;
  let failed = 0;

  const { primary, fallbackDesktop } = partitionSubscriptionsByPriority(subs);
  // Retrocompatível com PR #39: celular sempre vai primeiro; quando preferMobileOnly=true, evita cópia redundante no notebook se o celular aceitar.
  const preferMobileOnly = input.preferMobileOnly === true;

  const trySendList = async (list: PushSubscriptionRow[]) => {
    for (const sub of list) {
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
        }).catch(() => console.warn('Medusa: metadados do envio não foram salvos.'));
      } catch (err) {
        failed += 1;
        const statusCode = (err as { statusCode?: number })?.statusCode;
        const msg = statusCode ? `push_http_${statusCode}` : 'push_error';
        await sbRest(`/rest/v1/personal_push_subscriptions?id=eq.${encodeURIComponent(sub.id)}`, {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: {
            ...(statusCode === 404 || statusCode === 410 ? { is_active: false } : {}),
            last_error: msg.slice(0, 240),
            updated_at: new Date().toISOString(),
          },
        }).catch(() => console.warn('Medusa: falha ao atualizar inscrição.'));
      }
    }
  };

  // Envia primeiro para o celular; só aciona notebook se o celular falhar ou se preferMobileOnly=false
  await trySendList(primary);
  if (fallbackDesktop.length > 0 && (sent === 0 || !preferMobileOnly)) {
    await trySendList(fallbackDesktop);
  }

  await sbRest('/rest/v1/personal_notification_log', {
    method: 'POST',
    prefer: 'return=minimal',
    body: {
      owner_key: FINANCE_OWNER_KEY,
      job_id: input.jobId || null,
      channel: 'web_push',
      status: sent > 0 ? 'sent' : 'failed',
      summary: `${sent} aceito(s) pelo provedor, ${failed} falha(s)`,
      error_detail: failed > 0 && sent === 0 ? 'Falha ao entregar em todos os dispositivos ativos' : null,
    },
  }).catch(() => console.warn('Medusa: registro do envio indisponível.'));

  return { ok: sent > 0, sent, failed };
}
