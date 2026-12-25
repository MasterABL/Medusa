import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import {
  getGoogleConnection,
  syncAllGoogleSources,
} from '@/lib/google/googleClient';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

function isCronOrJobCaller(req: NextRequest): boolean {
  const authHeader = (req.headers.get('authorization') || '').trim();
  const jobSecret = (process.env.PERSONAL_OS_JOB_SECRET || '').trim();
  const cronSecret = (process.env.CRON_SECRET || '').trim();
  if (jobSecret && authHeader === `Bearer ${jobSecret}`) return true;
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) return true;
  return false;
}

export async function GET(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  try {
    const [conn, events, emails, tasks] = await Promise.all([
      getGoogleConnection(FINANCE_OWNER_KEY),
      sbRest<Array<Record<string, unknown>>>(
        `google_synced_events?owner_key=eq.${FINANCE_OWNER_KEY}&status=neq.cancelled&order=start_iso.asc&limit=120`,
      ).catch(() => []),
      sbRest<Array<Record<string, unknown>>>(
        `google_synced_emails?owner_key=eq.${FINANCE_OWNER_KEY}&order=received_at.desc&limit=40`,
      ).catch(() => []),
      sbRest<Array<Record<string, unknown>>>(
        `google_synced_tasks?owner_key=eq.${FINANCE_OWNER_KEY}&status=eq.needsAction&order=updated_at.desc&limit=60`,
      ).catch(() => []),
    ]);

    return NextResponse.json(
      {
        ok: true,
        connected: conn?.status === 'connected',
        status: conn?.status || 'disconnected',
        googleEmail: conn?.google_email || null,
        lastSyncAt: conn?.last_sync_at || null,
        lastError: conn?.last_error || null,
        events: Array.isArray(events) ? events : [],
        emails: Array.isArray(emails) ? emails : [],
        tasks: Array.isArray(tasks) ? tasks : [],
      },
      { headers: NO_STORE },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao ler dados sincronizados' },
      { status: 500, headers: NO_STORE },
    );
  }
}

export async function POST(req: NextRequest) {
  if (!isCronOrJobCaller(req)) {
    const owner = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
    if (!owner.ok) {
      return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
    }
  }

  try {
    const summary = await syncAllGoogleSources(FINANCE_OWNER_KEY);
    return NextResponse.json(summary, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao sincronizar conta Google' },
      { status: 500, headers: NO_STORE },
    );
  }
}
