import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import {
  getGoogleConnection,
  getGoogleRedirectUri,
  isGoogleOAuthConfigured,
} from '@/lib/google/googleClient';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function GET(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  const configured = isGoogleOAuthConfigured();
  const redirectUri = getGoogleRedirectUri(req.nextUrl.origin);

  try {
    const [conn, events, emails, tasks] = await Promise.all([
      getGoogleConnection(FINANCE_OWNER_KEY),
      sbRest<Array<{ id: string }>>(
        `google_synced_events?owner_key=eq.${FINANCE_OWNER_KEY}&status=neq.cancelled&select=id&limit=200`,
      ).catch(() => []),
      sbRest<Array<{ id: string }>>(
        `google_synced_emails?owner_key=eq.${FINANCE_OWNER_KEY}&select=id&limit=100`,
      ).catch(() => []),
      sbRest<Array<{ id: string }>>(
        `google_synced_tasks?owner_key=eq.${FINANCE_OWNER_KEY}&status=eq.needsAction&select=id&limit=100`,
      ).catch(() => []),
    ]);

    const status = conn?.status || 'disconnected';
    return NextResponse.json(
      {
        ok: true,
        configured,
        connected: status === 'connected',
        status,
        googleEmail: conn?.google_email || null,
        lastSyncAt: conn?.last_sync_at || null,
        lastError: conn?.last_error || null,
        redirectUri,
        counts: {
          events: Array.isArray(events) ? events.length : 0,
          emails: Array.isArray(emails) ? emails.length : 0,
          tasks: Array.isArray(tasks) ? tasks.length : 0,
        },
      },
      { headers: NO_STORE },
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        configured,
        connected: false,
        status: 'error',
        redirectUri,
        error: err instanceof Error ? err.message : 'Erro ao consultar conexão Google',
      },
      { status: 500, headers: NO_STORE },
    );
  }
}
