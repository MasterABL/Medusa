import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { getTodayBrtIso } from '@/lib/dateBrt';
import { authenticateAndroidDevice } from '@/lib/android/androidBridge';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function GET(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  const snapshots = await sbRest<Array<Record<string, unknown>>>(
    `android_health_snapshots?owner_key=eq.${FINANCE_OWNER_KEY}&order=snapshot_date.desc&limit=14`,
  ).catch(() => []);

  return NextResponse.json({ ok: true, snapshots }, { headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  const device = await authenticateAndroidDevice(req);
  if (!device) {
    return NextResponse.json({ ok: false, error: 'Token Android inválido ou revogado.' }, { status: 401, headers: NO_STORE });
  }
  if (!device.health_connect_enabled) {
    return NextResponse.json({ ok: true, ignored: true, reason: 'health_connect_disabled' }, { headers: NO_STORE });
  }

  try {
    const body = (await req.json()) as {
      snapshotDate?: string;
      stepsCount?: number;
      sleepMinutes?: number;
      avgHeartRate?: number | null;
      restingHeartRate?: number | null;
      activeCalories?: number;
      exerciseMinutes?: number;
      sourceApp?: string;
      rawSummary?: Record<string, unknown>;
    };

    const ownerKey = device.owner_key || FINANCE_OWNER_KEY;
    const dateStr =
      body.snapshotDate && /^\d{4}-\d{2}-\d{2}$/.test(body.snapshotDate)
        ? body.snapshotDate
        : getTodayBrtIso();

    // Preserva leituras válidas anteriores se o sync parcial vier com 0 (sem leitura ≠ zero!)
    const incomingSteps = Math.max(0, Math.round(Number(body.stepsCount || 0)));
    const incomingSleep = Math.max(0, Math.round(Number(body.sleepMinutes || 0)));
    const incomingCalories = Math.max(0, Math.round(Number(body.activeCalories || 0)));
    const incomingExercise = Math.max(0, Math.round(Number(body.exerciseMinutes || 0)));
    const existingRows = await sbRest<
      Array<{
        steps_count: number;
        sleep_minutes: number;
        active_calories: number;
        exercise_minutes: number;
        avg_heart_rate: number | null;
        resting_heart_rate: number | null;
      }>
    >(
      `android_health_snapshots?owner_key=eq.${encodeURIComponent(ownerKey)}&snapshot_date=eq.${encodeURIComponent(dateStr)}&limit=1`,
    ).catch(() => []);
    const existing = Array.isArray(existingRows) && existingRows.length > 0 ? existingRows[0] : null;

    const finalSteps = incomingSteps > 0 ? incomingSteps : Number(existing?.steps_count || 0);
    const finalSleep = incomingSleep > 0 ? incomingSleep : Number(existing?.sleep_minutes || 0);
    const finalCalories = incomingCalories > 0 ? incomingCalories : Number(existing?.active_calories || 0);
    const finalExercise = incomingExercise > 0 ? incomingExercise : Number(existing?.exercise_minutes || 0);
    const finalAvgHr =
      typeof body.avgHeartRate === 'number' && Number.isFinite(body.avgHeartRate)
        ? Math.round(body.avgHeartRate)
        : existing?.avg_heart_rate ?? null;
    const finalRestHr =
      typeof body.restingHeartRate === 'number' && Number.isFinite(body.restingHeartRate)
        ? Math.round(body.restingHeartRate)
        : existing?.resting_heart_rate ?? null;

    await sbRest('android_health_snapshots?on_conflict=owner_key,snapshot_date', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        owner_key: ownerKey,
        device_id: device.id,
        snapshot_date: dateStr,
        steps_count: finalSteps,
        sleep_minutes: finalSleep,
        avg_heart_rate: finalAvgHr,
        resting_heart_rate: finalRestHr,
        active_calories: finalCalories,
        exercise_minutes: finalExercise,
        source_app: body.sourceApp ? String(body.sourceApp).slice(0, 80) : 'Health Connect',
        raw_summary: body.rawSummary && typeof body.rawSummary === 'object' ? body.rawSummary : {},
        updated_at: new Date().toISOString(),
      },
    });

    return NextResponse.json({ ok: true, snapshotDate: dateStr }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao salvar snapshot Health Connect' },
      { status: 500, headers: NO_STORE },
    );
  }
}
