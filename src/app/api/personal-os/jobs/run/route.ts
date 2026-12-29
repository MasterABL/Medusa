import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import {
  adjustForQuietHoursBrt,
  computeRetryBackoffSeconds,
  isDeadLetterEligibleForRecovery,
  isNotificationJobExpired,
  sendWebPushToOwnerDevices,
} from '@/lib/personalOs/notificationRouter';
import { withResilientRetry } from '@/lib/reliability/resilienceEngine';
import { getGoogleConnection, syncAllGoogleSources } from '@/lib/google/googleClient';
import { callIaHubRpc } from '@/lib/iaHubV2';
import { getTodayBrtIso } from '@/lib/dateBrt';
import { classifyEmailTriage } from '@/lib/email/triageRules';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

const NO_STORE = { 'Cache-Control': 'no-store' };

interface ClaimedJobRow {
  id: string;
  idempotency_key: string;
  job_type: string;
  title: string;
  body: string;
  target_url: string;
  attempts: number;
  max_attempts: number;
}

function isAuthorizedJobCaller(req: NextRequest): boolean {
  const authHeader = (req.headers.get('authorization') || '').trim();
  const jobSecret = (process.env.PERSONAL_OS_JOB_SECRET || '').trim();
  const cronSecret = (process.env.CRON_SECRET || '').trim();
  if (jobSecret && authHeader === `Bearer ${jobSecret}`) return true;
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) return true;
  return false;
}

async function fetchJundiaiWeatherSummary(): Promise<string | null> {
  try {
    const res = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=-23.1864&longitude=-46.8842&current=temperature_2m&daily=precipitation_probability_max&timezone=America%2FSao_Paulo&forecast_days=1',
      { signal: AbortSignal.timeout(4500), cache: 'no-store' },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      current?: { temperature_2m?: number };
      daily?: { precipitation_probability_max?: number[] };
    };
    const temp = typeof data.current?.temperature_2m === 'number' ? Math.round(data.current.temperature_2m) : null;
    const rain = data.daily?.precipitation_probability_max?.[0];
    if (temp === null) return null;
    return typeof rain === 'number' && rain >= 40
      ? `Jundiaí ${temp}°C (${rain}% chance de chuva)`
      : `Jundiaí ${temp}°C`;
  } catch {
    return null;
  }
}

async function enqueueDailyMorningCheckIfDue(slotTag?: string): Promise<boolean> {
  const todayIso = getTodayBrtIso();
  const limitDate = new Date(Date.parse(`${todayIso}T12:00:00-03:00`) + 3 * 86400000).toISOString().slice(0, 10);
  const dailyKey = `proactive-check-${todayIso}-${slotTag || 'day'}`;

  // Se Google OAuth estiver conectado, faz sync fresco de Calendar + Gmail + Tasks antes de checar alertas
  const gConn = await getGoogleConnection(FINANCE_OWNER_KEY).catch(() => null);
  if (gConn?.status === 'connected') {
    await syncAllGoogleSources(FINANCE_OWNER_KEY).catch(() => null);
  }

  const [dueFsrs, openInvoices, todayEvents, recentEmails, weatherText] = await Promise.all([
    sbRest<Array<{ id: string }>>(
      `/rest/v1/edu_fsrs_cards?owner_key=eq.${FINANCE_OWNER_KEY}&due=lte.${encodeURIComponent(new Date().toISOString())}&select=id&limit=30`,
    ).catch(() => []),
    sbRest<Array<{ id: string; card_id?: string; due_date?: string; status?: string }>>(
      `/rest/v1/finance_invoices?owner_key=eq.${FINANCE_OWNER_KEY}&status=not.in.(paid,paga)&amount=gt.0&due_date=lte.${encodeURIComponent(limitDate)}&select=id,card_id,due_date,status&limit=10`,
    ).catch(() => []),
    sbRest<Array<{ id: string }>>(
      `google_synced_events?owner_key=eq.${FINANCE_OWNER_KEY}&status=neq.cancelled&start_iso=gte.${todayIso}&start_iso=lt.${todayIso}T23:59:59&select=id&limit=20`,
    ).catch(() => []),
    sbRest<Array<{ id: string; from_header?: string; subject?: string; snippet?: string; is_unread?: boolean }>>(
      `google_synced_emails?owner_key=eq.${FINANCE_OWNER_KEY}&order=received_at.desc&limit=20`,
    ).catch(() => []),
    fetchJundiaiWeatherSummary(),
  ]);

  const overdueCards = (Array.isArray(openInvoices) ? openInvoices : [])
    .filter((inv) => inv.due_date && inv.due_date < todayIso);
  const dueSoonCards = (Array.isArray(openInvoices) ? openInvoices : [])
    .filter((inv) => inv.due_date && inv.due_date >= todayIso);

  const urgentEmails = (Array.isArray(recentEmails) ? recentEmails : []).filter((em) => {
    if (em.is_unread === false) return false;
    const t = classifyEmailTriage({
      from: em.from_header || '',
      subject: em.subject || '',
      snippet: em.snippet || '',
    });
    return t.bucket === 'urgente';
  });

  const parts: string[] = [];
  if (overdueCards.length > 0) parts.push('Há uma pendência em Finanças');
  else if (dueSoonCards.length > 0) parts.push('Há um vencimento próximo');
  if (urgentEmails.length > 0) parts.push(`${urgentEmails.length} e-mail(s) urgente(s)`);
  if (todayEvents.length > 0) parts.push(`${todayEvents.length} compromisso(s) hoje`);
  if (weatherText) parts.push(weatherText);
  if (dueFsrs.length > 0) parts.push(`${dueFsrs.length} revisão(ões) pendente(s)`);
  if (parts.length === 0) return false;

  const title =
    overdueCards.length > 0
      ? 'Medusa · Confira Finanças'
      : urgentEmails.length > 0
        ? `Medusa · ${urgentEmails.length} e-mail(s) urgente(s)`
        : 'Medusa · Resumo do dia';

  await sbRest('/rest/v1/personal_os_jobs?on_conflict=idempotency_key', {
    method: 'POST',
    prefer: 'resolution=ignore-duplicates,return=minimal',
    body: {
      owner_key: FINANCE_OWNER_KEY,
      idempotency_key: dailyKey,
      job_type: 'daily_briefing',
      title,
      body: `${parts.join(' · ')}. Toque para abrir.`,
      target_url: overdueCards.length > 0 ? '/#financas' : urgentEmails.length > 0 ? '/#email' : '/',
      run_at: new Date().toISOString(),
      status: 'queued',
    },
  });
  return true;
}

async function triggerIaHubWorkerIfTasksOpen(originUrl: string): Promise<{ triggered: boolean; openTasks: number; processedCount: number }> {
  const cronSecret = (process.env.CRON_SECRET || '').trim();
  if (!cronSecret) return { triggered: false, openTasks: 0, processedCount: 0 };

  const list = await callIaHubRpc('list_tasks', 'orchestrator', { status: 'open', limit: 4 }).catch(() => ({ ok: false, tasks: [] }));
  const openTasks = Array.isArray(list.tasks) ? list.tasks.length : 0;
  if (openTasks === 0) return { triggered: false, openTasks: 0, processedCount: 0 };

  try {
    const res = await fetch(`${originUrl.replace(/\/$/, '')}/api/iahub/v2/worker`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cronSecret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ process_all: true, allow_claude_fallback: true }),
      signal: AbortSignal.timeout(45_000),
    });
    const data = (await res.json().catch(() => ({}))) as { processed_count?: number };
    return { triggered: res.ok, openTasks, processedCount: Number(data.processed_count || 0) };
  } catch {
    return { triggered: false, openTasks, processedCount: 0 };
  }
}

async function enqueueRealTimeEventsIfNeeded(): Promise<number> {
  const todayIso = getTodayBrtIso();
  const nowMs = Date.now();
  const in35MinIso = new Date(nowMs + 35 * 60 * 1000).toISOString();
  const nowIso = new Date(nowMs).toISOString();

  // Sync leve do Google com autorrecuperação e circuit breaker (evita loops de falha)
  const gConn = await getGoogleConnection(FINANCE_OWNER_KEY).catch(() => null);
  if (gConn?.status === 'connected') {
    await withResilientRetry(() => syncAllGoogleSources(FINANCE_OWNER_KEY), {
      serviceName: 'google_sync',
      maxAttempts: 2,
      baseDelayMs: 300,
    }).catch(() => null);
  }

  const [openInvoices, soonEvents, recentEmails, weatherText] = await Promise.all([
    sbRest<Array<{ id: string; card_id?: string; due_date?: string }>>(
      `/rest/v1/finance_invoices?owner_key=eq.${FINANCE_OWNER_KEY}&status=not.in.(paid,paga)&amount=gt.0&due_date=lte.${encodeURIComponent(
        new Date(Date.parse(`${todayIso}T12:00:00-03:00`) + 2 * 86400000).toISOString().slice(0, 10),
      )}&select=id,card_id,due_date&limit=10`,
    ).catch(() => []),
    sbRest<Array<{ id: string; external_id?: string; start_iso?: string }>>(
      `google_synced_events?owner_key=eq.${FINANCE_OWNER_KEY}&status=neq.cancelled&start_iso=gte.${encodeURIComponent(nowIso)}&start_iso=lte.${encodeURIComponent(in35MinIso)}&select=id,external_id,start_iso&limit=8`,
    ).catch(() => []),
    sbRest<Array<{ id: string; message_id?: string; from_header?: string; subject?: string; snippet?: string; is_unread?: boolean }>>(
      `google_synced_emails?owner_key=eq.${FINANCE_OWNER_KEY}&order=received_at.desc&limit=15`,
    ).catch(() => []),
    fetchJundiaiWeatherSummary(),
  ]);

  let queued = 0;

  const enqueueOne = async (key: string, title: string, body: string, targetUrl: string) => {
    const created = await sbRest<{id:string}[]>('/rest/v1/personal_os_jobs?on_conflict=idempotency_key&select=id', {
      method: 'POST',
      prefer: 'resolution=ignore-duplicates,return=representation',
      body: {
        owner_key: FINANCE_OWNER_KEY,
        idempotency_key: key,
        job_type: 'realtime_alert',
        title,
        body,
        target_url: targetUrl,
        run_at: nowIso,
        status: 'queued',
      },
    });
    queued += created.length;
  };

  // 1) Faturas atrasadas ou vencendo (1 alerta por fatura por dia)
  for (const inv of Array.isArray(openInvoices) ? openInvoices : []) {
    const isOverdue = Boolean(inv.due_date && inv.due_date < todayIso);
    await enqueueOne(
      `live-inv-${inv.id}-${todayIso}`,
      'Medusa · Confira Finanças',
      isOverdue
        ? 'Há uma pendência. Toque para conferir.'
        : 'Há um vencimento próximo. Toque para conferir.',
      '/#financas',
    );
  }

  // 2) E-mails urgentes novos (1 alerta único por message_id)
  for (const em of Array.isArray(recentEmails) ? recentEmails : []) {
    if (em.is_unread === false) continue;
    const t = classifyEmailTriage({
      from: em.from_header || '',
      subject: em.subject || '',
      snippet: em.snippet || '',
    });
    if (t.bucket === 'urgente') {
      await enqueueOne(
        `live-email-${em.message_id || em.id}`,
        'Medusa · E-mail urgente',
        'Abra o Medusa para ler a mensagem.',
        '/#email',
      );
    }
  }

  // 3) Compromissos nos próximos 35 minutos (1 alerta por evento)
  for (const ev of Array.isArray(soonEvents) ? soonEvents : []) {
    await enqueueOne(
      `live-event-${ev.external_id || ev.id}-${ev.start_iso}`,
      'Medusa · Compromisso em breve',
      'Consulte a Agenda para ver os detalhes.',
      '/#agenda',
    );
  }

  // 4) Alerta de chuva em Jundiaí (1 vez por dia quando chance >= 40%)
  if (weatherText && /chuva/i.test(weatherText)) {
    await enqueueOne(
      `live-rain-${todayIso}`,
      'Medusa · Alerta de chuva',
      `${weatherText}. Vale levar guarda-chuva antes de sair.`,
      '/',
    );
  }

  // 5) Detecção proativa de integração Google desconectada/expirada (1 alerta por dia)
  if (gConn && (gConn.status === 'needs_reauth' || gConn.status === 'error')) {
    await enqueueOne(
      `live-google-reauth-${todayIso}`,
      'Medusa · Integração Google precisa reconectar',
      'Agenda e Gmail pausaram a sincronização. Abra as configurações para reconectar.',
      '/#configuracoes',
    );
  }

  return queued;
}

export async function GET(req: NextRequest) {
  const tokenAuth = isAuthorizedJobCaller(req);
  if (!tokenAuth) {
    const owner = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
    if (!owner.ok) {
      return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
    }
  }
  try {
    const mode = req.nextUrl.searchParams.get('mode') || 'daily';
    // Do not send a stale "soon" alert in the morning. Re-evaluate the live window then.
    if (mode === 'live' && adjustForQuietHoursBrt(new Date()).deferredByQuietHours) {
      return processJobs(req, 0, true);
    }
    if (mode === 'live') {
      const queued = await enqueueRealTimeEventsIfNeeded();
      return processJobs(req, queued);
    }
    const slot = req.nextUrl.searchParams.get('slot') || new Date().toISOString().slice(11,13);
    await enqueueDailyMorningCheckIfDue(slot);
    return processJobs(req);
  } catch {
    return NextResponse.json({ok:false,error:'Falha ao agendar avisos.'}, {status:503,headers:NO_STORE});
  }
}

export async function POST(req: NextRequest) {
  const tokenAuth = isAuthorizedJobCaller(req);
  if (!tokenAuth) {
    const owner = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
    if (!owner.ok) {
      return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
    }
  }

  return processJobs(req);
}

async function recoverEligibleDeadLetterJobs(): Promise<number> {
  const deadLetters = await sbRest<
    Array<{ id: string; status?: string; attempts?: number; max_attempts?: number; run_at?: string | null; updated_at?: string | null }>
  >(
    `/rest/v1/personal_os_jobs?owner_key=eq.${FINANCE_OWNER_KEY}&status=eq.dead_letter&order=updated_at.asc&limit=5`,
  ).catch(() => []);

  if (!Array.isArray(deadLetters) || deadLetters.length === 0) return 0;

  let recovered = 0;
  const now = new Date();
  for (const job of deadLetters) {
    if (recovered >= 3) break;
    if (!isDeadLetterEligibleForRecovery(job, now)) continue;
    const ok = await sbRest(`/rest/v1/personal_os_jobs?id=eq.${encodeURIComponent(job.id)}&status=eq.dead_letter`, {
      method: 'PATCH',
      prefer: 'return=minimal',
      body: {
        status: 'queued',
        run_at: now.toISOString(),
        lease_until: null,
        last_error: 'dead_letter_recovery_scheduled',
        updated_at: now.toISOString(),
      },
    }).then(() => true, () => false);
    if (ok) recovered += 1;
  }
  return recovered;
}

async function processJobs(req:NextRequest, queued?:number, quiet = false) {
  try {
    const payload = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    if (payload?.morningCheck) {
      await enqueueDailyMorningCheckIfDue();
    }

    const recoveredDeadLetters = quiet ? 0 : await recoverEligibleDeadLetterJobs();

    const claimed = await sbRest<ClaimedJobRow[]>('/rest/v1/rpc/claim_personal_os_jobs', {
      method: 'POST',
      body: { p_limit: 10, p_lease_seconds: 120 },
    });

    // Never forward the scheduler credential to an origin taken from a request.
    const trustedHost = process.env.VERCEL_ENV === 'production'
      ? process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL : process.env.VERCEL_URL;
    const iaHubSync = !quiet && trustedHost && /^[a-z0-9-]+\.vercel\.app$/i.test(trustedHost)
      ? await triggerIaHubWorkerIfTasksOpen(`https://${trustedHost}`)
      : {triggered:false,openTasks:null,processedCount:0};

    if (!Array.isArray(claimed) || claimed.length === 0) {
      return NextResponse.json(
        { ok: true, quiet, queued, recoveredDeadLetters, processed: 0, message: 'Nenhum job vencido agora.', iaHub: iaHubSync },
        { headers: NO_STORE },
      );
    }

    let done = 0;
    let retried = 0;
    let deadLettered = 0;

    for (const job of claimed) {
      const expiresAt = (job as ClaimedJobRow & { expires_at?: string | null }).expires_at ?? null;
      if (expiresAt && isNotificationJobExpired(null, 180, new Date(), expiresAt)) {
        await sbRest(`/rest/v1/personal_os_jobs?id=eq.${encodeURIComponent(job.id)}`, {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: {
            status: 'done',
            lease_until: null,
            completed_at: new Date().toISOString(),
            last_error: 'job_expired',
            updated_at: new Date().toISOString(),
          },
        });
        done += 1;
        continue;
      }

      const dispatch = await sendWebPushToOwnerDevices({
        title: job.title,
        body: job.body,
        url: job.target_url || '/',
        jobId: job.id,
        preferMobileOnly: job.job_type === 'realtime_alert',
        expiresAtIso: expiresAt,
      }).catch(() => ({ ok: false, skippedReason: 'push_unavailable' }));

      if (dispatch.ok) {
        await sbRest(`/rest/v1/personal_os_jobs?id=eq.${encodeURIComponent(job.id)}`, {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: {
            status: 'done',
            lease_until: null,
            completed_at: new Date().toISOString(),
            last_error: dispatch.skippedReason || null,
            updated_at: new Date().toISOString(),
          },
        });
        done += 1;
      } else if (job.attempts >= job.max_attempts) {
        await sbRest(`/rest/v1/personal_os_jobs?id=eq.${encodeURIComponent(job.id)}`, {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: {
            status: 'dead_letter',
            lease_until: null,
            last_error: dispatch.skippedReason || 'Falha após tentativas máximas',
            updated_at: new Date().toISOString(),
          },
        });
        deadLettered += 1;
      } else {
        const delaySec = computeRetryBackoffSeconds(job.attempts);
        await sbRest(`/rest/v1/personal_os_jobs?id=eq.${encodeURIComponent(job.id)}`, {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: {
            status: 'queued',
            lease_until: null,
            run_at: new Date(Date.now() + delaySec * 1000).toISOString(),
            last_error: dispatch.skippedReason || 'Falha transitória — retry agendado',
            updated_at: new Date().toISOString(),
          },
        });
        retried += 1;
      }
    }

    return NextResponse.json(
      { ok: true, quiet, queued, recoveredDeadLetters, processed: claimed.length, done, retried, deadLettered, iaHub: iaHubSync },
      { headers: NO_STORE },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: 'Erro no job runner' },
      { status: 500, headers: NO_STORE },
    );
  }
}
