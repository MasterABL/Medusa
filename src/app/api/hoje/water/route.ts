import { NextRequest, NextResponse } from 'next/server';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function POST(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as { addMl?: number; reset?: boolean };
    const todayBrt = new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);

    const existing = await sbRest<Array<{ water_ml: number; water_goal_ml: number }>>(
      `hoje_daily_metrics?owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}&metric_date=eq.${todayBrt}&select=water_ml,water_goal_ml&limit=1`,
    ).catch(() => []);

    const currentMl = Array.isArray(existing) && existing.length > 0 ? Number(existing[0].water_ml || 0) : 0;
    const goalMl = Array.isArray(existing) && existing.length > 0 ? Number(existing[0].water_goal_ml || 2500) : 2500;
    const delta = Number(body.addMl ?? 250);
    const nextMl = body.reset ? 0 : Math.max(0, Math.min(8000, currentMl + (Number.isFinite(delta) ? Math.round(delta) : 250)));

    await sbRest('hoje_daily_metrics?on_conflict=owner_key,metric_date', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        owner_key: FINANCE_OWNER_KEY,
        metric_date: todayBrt,
        water_ml: nextMl,
        water_goal_ml: goalMl,
        updated_at: new Date().toISOString(),
      },
    });

    return NextResponse.json({ ok: true, waterMl: nextMl, waterGoalMl: goalMl, metricDate: todayBrt }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao atualizar água' },
      { status: 500, headers: NO_STORE },
    );
  }
}
