import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  const [jobs, logs] = await Promise.all([
    sbRest<unknown[]>(
      `/rest/v1/personal_os_jobs?owner_key=eq.${FINANCE_OWNER_KEY}&order=run_at.desc&limit=25`,
    ),
    sbRest<unknown[]>(
      `/rest/v1/personal_notification_log?owner_key=eq.${FINANCE_OWNER_KEY}&order=created_at.desc&limit=20`,
    ),
  ]);

  return NextResponse.json({ ok: true, jobs, logs }, { headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  try {
    const body = (await req.json()) as {
      idempotencyKey?: string;
      jobType?: string;
      title?: string;
      body?: string;
      targetUrl?: string;
      runAt?: string;
      delayMinutes?: number;
      payload?: Record<string, unknown>;
    };

    const title = String(body.title || '').trim().slice(0, 120);
    if (!title) {
      return NextResponse.json({ ok: false, error: 'title obrigatório.' }, { status: 400, headers: NO_STORE });
    }

    const runAtIso = body.runAt
      ? new Date(body.runAt).toISOString()
      : new Date(Date.now() + Math.max(0, Number(body.delayMinutes ?? 1)) * 60_000).toISOString();

    const idempotencyKey =
      String(body.idempotencyKey || '').trim() || `job-${crypto.randomUUID()}`;

    const created = await sbRest<unknown[]>('/rest/v1/personal_os_jobs?on_conflict=idempotency_key', {
      method: 'POST',
      prefer: 'resolution=ignore-duplicates,return=representation',
      body: {
        owner_key: FINANCE_OWNER_KEY,
        idempotency_key: idempotencyKey,
        job_type: body.jobType || 'reminder_push',
        title,
        body: String(body.body || 'Toque para abrir o Medusa.').slice(0, 220),
        target_url: body.targetUrl || '/',
        payload: body.payload || {},
        run_at: runAtIso,
        status: 'queued',
      },
    });

    return NextResponse.json({ ok: true, job: created[0] || null, runAt: runAtIso }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao agendar job' },
      { status: 500, headers: NO_STORE },
    );
  }
}
