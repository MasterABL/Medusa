import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import {
  isWebPushConfigured,
  sendWebPushToOwnerDevices,
  type PushSubscriptionRow,
} from '@/lib/personalOs/notificationRouter';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  const subs = await sbRest<PushSubscriptionRow[]>(
    `/rest/v1/personal_push_subscriptions?owner_key=eq.${FINANCE_OWNER_KEY}&is_active=eq.true&order=updated_at.desc&limit=20`,
  );

  return NextResponse.json(
    {
      ok: true,
      configured: isWebPushConfigured(),
      publicKey: (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '').trim() || null,
      activeDevices: subs.length,
      devices: subs.map((s) => ({ id: s.id, deviceLabel: s.device_label })),
    },
    { headers: NO_STORE },
  );
}

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  try {
    const body = (await req.json()) as {
      action?: 'subscribe' | 'test';
      endpoint?: string;
      keys?: { p256dh?: string; auth?: string };
      deviceLabel?: string;
    };

    if (body.action === 'test') {
      const result = await sendWebPushToOwnerDevices({
        title: 'Medusa · Teste 24/7',
        body: 'Notificações com o navegador fechado estão ativas neste aparelho.',
        url: '/',
      });
      return NextResponse.json(result, { headers: NO_STORE });
    }

    if (!body.endpoint || !body.keys?.p256dh || !body.keys?.auth) {
      return NextResponse.json({ ok: false, error: 'Assinatura Push inválida.' }, { status: 400, headers: NO_STORE });
    }

    const ua = req.headers.get('user-agent') || '';
    const autoLabel = /android/i.test(ua)
      ? 'Android'
      : /windows/i.test(ua)
        ? 'Windows'
        : /mac/i.test(ua)
          ? 'Mac'
          : 'Navegador';

    await sbRest('/rest/v1/personal_push_subscriptions?on_conflict=endpoint', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        owner_key: FINANCE_OWNER_KEY,
        endpoint: body.endpoint,
        p256dh: body.keys.p256dh,
        auth: body.keys.auth,
        device_label: (body.deviceLabel || autoLabel).slice(0, 60),
        user_agent: ua.slice(0, 200),
        is_active: true,
        last_error: null,
        updated_at: new Date().toISOString(),
      },
    });

    return NextResponse.json({ ok: true, subscribed: true }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao registrar Web Push' },
      { status: 500, headers: NO_STORE },
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }
  const body = (await req.json().catch(() => ({}))) as { endpoint?: string };
  if (!body.endpoint) {
    return NextResponse.json({ ok: false, error: 'Informe endpoint.' }, { status: 400, headers: NO_STORE });
  }
  await sbRest(
    `/rest/v1/personal_push_subscriptions?endpoint=eq.${encodeURIComponent(body.endpoint)}&owner_key=eq.${FINANCE_OWNER_KEY}`,
    { method: 'PATCH', prefer: 'return=minimal', body: { is_active: false, updated_at: new Date().toISOString() } },
  );
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
