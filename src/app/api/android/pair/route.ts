import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import {
  generateAndroidDeviceToken,
  getAndroidBridgeOverview,
} from '@/lib/android/androidBridge';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function GET(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  try {
    const overview = await getAndroidBridgeOverview(FINANCE_OWNER_KEY);
    return NextResponse.json({ ok: true, ...overview }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao ler ponte Android' },
      { status: 500, headers: NO_STORE },
    );
  }
}

export async function POST(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      action?: 'create' | 'revoke';
      deviceId?: string;
      deviceName?: string;
      deviceModel?: string;
      allowedPackages?: string[];
    };

    if (body.action === 'revoke' && body.deviceId) {
      await sbRest(
        `android_device_links?id=eq.${encodeURIComponent(body.deviceId)}&owner_key=eq.${FINANCE_OWNER_KEY}`,
        {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: { is_active: false, updated_at: new Date().toISOString() },
        },
      );
      return NextResponse.json({ ok: true, revoked: true }, { headers: NO_STORE });
    }

    const { plaintext, hash } = generateAndroidDeviceToken();
    const deviceName = String(body.deviceName || 'Celular Android · Abimael').slice(0, 80);
    const deviceModel = body.deviceModel ? String(body.deviceModel).slice(0, 80) : null;

    const inserted = await sbRest<Array<{ id: string; device_name: string }>>('android_device_links', {
      method: 'POST',
      prefer: 'return=representation',
      body: {
        owner_key: FINANCE_OWNER_KEY,
        device_name: deviceName,
        device_model: deviceModel,
        token_hash: hash,
        ...(Array.isArray(body.allowedPackages) && body.allowedPackages.length > 0
          ? { allowed_packages: body.allowedPackages.slice(0, 40) }
          : {}),
        is_active: true,
      },
    });

    const created = Array.isArray(inserted) ? inserted[0] : null;
    return NextResponse.json(
      {
        ok: true,
        deviceId: created?.id || null,
        deviceName,
        pairingToken: plaintext,
        endpointBase: `${req.nextUrl.origin}/api/android`,
        note: 'Guarde este token no app Medusa Android agora — ele é exibido apenas uma vez.',
      },
      { headers: NO_STORE },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao parear aparelho Android' },
      { status: 500, headers: NO_STORE },
    );
  }
}
