import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import {
  computeRetryBackoffSeconds,
  sendWebPushToOwnerDevices,
} from '@/lib/personalOs/notificationRouter';
import { getGoogleConnection, syncAllGoogleSources } from '@/lib/google/googleClient';
import { callIaHubRpc } from '@/lib/iaHubV2';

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

async function enqueueDailyMorningCheckIfDue(): Promise<boolean> {
  const todayIso = new Date().toISOString().slice(0, 10);
  const dailyKey = `daily-briefing-${todayIso}`;

  // Se Google OAuth estiver conectado, faz sync fresco de Calendar + Gmail + Tasks antes do resumo das 08h
  const gConn = await getGoogleConnection(FINANCE_OWNER_KEY).catch(() => null);
  if (gConn?.status === 'connected') {
    await syncAllGoogleSources(FINANCE_OWNER_KEY).catch(() => null);
  }

  const [dueFsrs, openInvoices, todayEvents, urgentEmails] = await Promise.all([
    sbRest<Array<{ id: string }>>(
      `/rest/v1/edu_fsrs_cards?owner_key=eq.${FINANCE_OWNER_KEY}&due=lte.${encodeURIComponent(new Date().toISOString())}&select=id&limit=30`,
    ).catch(() => []),
    sbRest<Array<{ id: string; due_date: string }>>(
      `/rest/v1/finance_invoices?owner_key=eq.${FINANCE_OWNER_KEY}&status=neq.paga&due_date=lte.${encodeURIComponent(
        new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
      )}&select=id,due_date&limit=10`,
    ).catch(() => []),
    sbRest<Array<{ id: string }>>(
      `google_synced_events?owner_key=eq.${FINANCE_OWNER_KEY}&status=neq.cancelled&start_iso=gte.${todayIso}&start_iso=lt.${todayIso}T23:59:59&select=id&limit=20`,
    ).catch(() => []),
    sbRest<Array<{ id: string }>>(
      `google_synced_emails?owner_key=eq.${FINANCE_OWNER_KEY}&priority_bucket=eq.urgente&is_unread=eq.true&select=id&limit=20`,
    ).catch(() => []),
  ]);

  const parts: string[] = [];
  if (openInvoices.length > 0) parts.push(`${openInvoices.length} fatura(s) vencendo`);
  if (todayEvents.length > 0) parts.push(`${todayEvents.length} evento(s) na Agenda`);
  if (urgentEmails.length > 0) parts.push(`${urgentEmails.length} e-mail(s) urgente(s)`);
  if (dueFsrs.length > 0) parts.push(`${dueFsrs.length} revisão(ões) FSRS`);
  if (parts.length === 0) return false;

  await sbRest('/rest/v1/personal_os_jobs?on_conflict=idempotency_key', {
    method: 'POST',
    prefer: 'resolution=ignore-duplicates,return=minimal',
    body: {
      owner_key: FINANCE_OWNER_KEY,
      idempotency_key: dailyKey,
      job_type: 'daily_briefing',
      title: 'Medusa · Resumo do dia',
      body: `${parts.join(' · ')}. Toque para abrir.`,
      target_url: '/',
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

export async function POST(req: NextRequest) {
  const tokenAuth = isAuthorizedJobCaller(req);
  if (!tokenAuth) {
    const owner = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
    if (!owner.ok) {
      return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
    }
  }

  try {
    const payload = (await req.json().catch(() => ({}))) as { morningCheck?: boolean };
    if (payload?.morningCheck) {
      await enqueueDailyMorningCheckIfDue();
    }

    const claimed = await sbRest<ClaimedJobRow[]>('/rest/v1/rpc/claim_personal_os_jobs', {
      method: 'POST',
      body: { p_limit: 10, p_lease_seconds: 120 },
    });

    const origin = req.nextUrl.origin || 'https://medusa-livid-iota.vercel.app';
    const iaHubSync = await triggerIaHubWorkerIfTasksOpen(origin);

    if (!Array.isArray(claimed) || claimed.length === 0) {
      return NextResponse.json(
        { ok: true, processed: 0, message: 'Nenhum job vencido agora.', iaHub: iaHubSync },
        { headers: NO_STORE },
      );
    }

    let done = 0;
    let retried = 0;
    let deadLettered = 0;

    for (const job of claimed) {
      const dispatch = await sendWebPushToOwnerDevices({
        title: job.title,
        body: job.body,
        url: job.target_url || '/',
        jobId: job.id,
      });

      const deliveredOrNoDevice = dispatch.ok || dispatch.skippedReason === 'no_active_devices';
      if (deliveredOrNoDevice) {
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
      { ok: true, processed: claimed.length, done, retried, deadLettered, iaHub: iaHubSync },
      { headers: NO_STORE },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro no job runner' },
      { status: 500, headers: NO_STORE },
    );
  }
}
