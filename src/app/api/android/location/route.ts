import { NextRequest, NextResponse } from 'next/server';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { authenticateAndroidDevice } from '@/lib/android/androidBridge';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function GET(req: NextRequest) {
  const device = await authenticateAndroidDevice(req);
  if (!device) {
    const owner = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
    if (!owner.ok) {
      return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
    }
  }

  const ownerKey = device?.owner_key || FINANCE_OWNER_KEY;
  const rows = await sbRest<Array<Record<string, unknown>>>(
    `android_device_locations?owner_key=eq.${encodeURIComponent(ownerKey)}&limit=1`,
  ).catch(() => []);

  const location = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
  return NextResponse.json({ ok: true, location }, { headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  const device = await authenticateAndroidDevice(req);
  if (!device) {
    return NextResponse.json({ ok: false, error: 'Token Android inválido ou revogado.' }, { status: 401, headers: NO_STORE });
  }

  try {
    const body = (await req.json()) as {
      latitude?: number;
      longitude?: number;
      accuracyMeters?: number;
      placeLabel?: string;
      wifiSsid?: string;
      batteryPct?: number;
      isCharging?: boolean;
    };

    const lat = Number(body.latitude);
    const lng = Number(body.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return NextResponse.json({ ok: false, error: 'Coordenadas inválidas.' }, { status: 400, headers: NO_STORE });
    }

    const nowIso = new Date().toISOString();
    await sbRest('android_device_locations?on_conflict=owner_key', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        owner_key: device.owner_key || FINANCE_OWNER_KEY,
        device_id: device.id,
        latitude: lat,
        longitude: lng,
        accuracy_meters: Number.isFinite(Number(body.accuracyMeters)) ? Number(body.accuracyMeters) : null,
        place_label: body.placeLabel ? String(body.placeLabel).slice(0, 60) : null,
        wifi_ssid: body.wifiSsid ? String(body.wifiSsid).slice(0, 80) : null,
        battery_pct:
          typeof body.batteryPct === 'number' && Number.isFinite(body.batteryPct)
            ? Math.max(0, Math.min(100, Math.round(body.batteryPct)))
            : null,
        is_charging: Boolean(body.isCharging),
        updated_at: nowIso,
      },
    });

    return NextResponse.json({ ok: true, updatedAt: nowIso }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao atualizar localização' },
      { status: 500, headers: NO_STORE },
    );
  }
}
