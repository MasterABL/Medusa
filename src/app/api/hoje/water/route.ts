import { NextRequest, NextResponse } from 'next/server';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { getTodayBrtIso } from '@/lib/dateBrt';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

/**
 * Fonte única de Hidratação e Métricas Diárias (Hoje, Corpo e Progresso).
 */
export async function GET(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  try {
    const todayBrt = getTodayBrtIso();
    const d28 = new Date();
    d28.setDate(d28.getDate() - 28);
    const sinceBrt = getTodayBrtIso(d28);

    const [todayRows, recentRows, healthRows] = await Promise.all([
      sbRest<Array<{ water_ml: number; water_goal_ml: number; focus_minutes?: number }>>(
        `hoje_daily_metrics?owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}&metric_date=eq.${todayBrt}&select=water_ml,water_goal_ml,focus_minutes&limit=1`,
      ),
      sbRest<Array<{ metric_date: string; water_ml: number; focus_minutes?: number }>>(
        `hoje_daily_metrics?owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}&metric_date=gte.${sinceBrt}&select=metric_date,water_ml,focus_minutes&order=metric_date.desc&limit=31`,
      ).catch(() => []),
      sbRest<Array<{ snapshot_date: string; steps_count: number }>>(
        `android_health_snapshots?owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}&snapshot_date=gte.${sinceBrt}&select=snapshot_date,steps_count&limit=31`,
      ).catch(() => []),
    ]);

    const today = Array.isArray(todayRows) && todayRows.length > 0 ? todayRows[0] : null;
    const activeSet = new Set<string>();
    for (const r of Array.isArray(recentRows) ? recentRows : []) {
      if ((Number(r.water_ml || 0) > 0 || Number(r.focus_minutes || 0) > 0) && r.metric_date) {
        activeSet.add(r.metric_date);
      }
    }
    for (const h of Array.isArray(healthRows) ? healthRows : []) {
      if (Number(h.steps_count || 0) > 0 && h.snapshot_date) {
        activeSet.add(h.snapshot_date);
      }
    }

    return NextResponse.json(
      {
        ok: true,
        waterMl: Number(today?.water_ml || 0),
        waterGoalMl: Number(today?.water_goal_ml || 2000),
        focusMinutes: Number(today?.focus_minutes || 0),
        metricDate: todayBrt,
        activeDates28d: Array.from(activeSet).sort(),
      },
      { headers: NO_STORE },
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Erro ao consultar água' },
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
    const body = (await req.json().catch(() => ({}))) as { addMl?: number; reset?: boolean };
    const todayBrt = getTodayBrtIso();

    if (body.reset !== true && (!Number.isFinite(body.addMl) || Number(body.addMl) <= 0)) {
      return NextResponse.json({ ok: false, error: 'Informe a quantidade de água.' }, {status: 400, headers: NO_STORE});
    }
    const existing = await sbRest<Array<{ water_ml: number; water_goal_ml: number }>>(
      `hoje_daily_metrics?owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}&metric_date=eq.${todayBrt}&select=water_ml,water_goal_ml&limit=1`,
    );

    const currentMl = Array.isArray(existing) && existing.length > 0 ? Number(existing[0].water_ml || 0) : 0;
    const goalMl = Array.isArray(existing) && existing.length > 0 ? Number(existing[0].water_goal_ml || 2000) : 2000;
    const delta = Number(body.addMl ?? 250);
    const nextMl = body.reset === true ? 0 : Math.max(0, Math.min(8000, currentMl + (Number.isFinite(delta) ? Math.round(delta) : 250)));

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
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Erro ao atualizar água' },
      { status: 500, headers: NO_STORE },
    );
  }
}
