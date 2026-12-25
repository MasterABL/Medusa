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
    `android_screen_time?owner_key=eq.${encodeURIComponent(ownerKey)}&order=usage_date.desc&limit=1`,
  ).catch(() => []);

  return NextResponse.json(
    { ok: true, latest: Array.isArray(rows) && rows.length > 0 ? rows[0] : null },
    { headers: NO_STORE },
  );
}

export async function POST(req: NextRequest) {
  const device = await authenticateAndroidDevice(req);
  if (!device) {
    return NextResponse.json({ ok: false, error: 'Token Android inválido.' }, { status: 401, headers: NO_STORE });
  }

  try {
    const body = (await req.json()) as {
      usageDate?: string;
      tiktokMinutes?: number;
      instagramMinutes?: number;
      youtubeMinutes?: number;
      limitMinutes?: number;
      shieldActive?: boolean;
    };

    const todayIso = new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);
    const usageDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body.usageDate || ''))
      ? String(body.usageDate)
      : todayIso;

    const clamp = (n: unknown, max = 1440) => {
      const v = Number(n);
      return Number.isFinite(v) ? Math.max(0, Math.min(max, Math.round(v))) : 0;
    };

    await sbRest('android_screen_time?on_conflict=owner_key,usage_date', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        owner_key: device.owner_key || FINANCE_OWNER_KEY,
        usage_date: usageDate,
        tiktok_minutes: clamp(body.tiktokMinutes),
        instagram_minutes: clamp(body.instagramMinutes),
        youtube_minutes: clamp(body.youtubeMinutes),
        limit_minutes: Math.max(15, Math.min(240, clamp(body.limitMinutes || 60, 240))),
        shield_active: Boolean(body.shieldActive),
        updated_at: new Date().toISOString(),
      },
    });

    return NextResponse.json({ ok: true, usageDate }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao salvar tempo de tela' },
      { status: 500, headers: NO_STORE },
    );
  }
}
