import { NextRequest, NextResponse } from 'next/server';
import { authenticateAndroidDevice } from '@/lib/android/androidBridge';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { sanitizeLockscreenNotification } from '@/lib/personalOs/notificationRouter';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const device = await authenticateAndroidDevice(req);
  if (!device) {
    return NextResponse.json({ ok: false, error: 'Aparelho não conectado.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }

  const now = new Date();
  const supplied = req.nextUrl.searchParams.get('since');
  const parsed = supplied ? new Date(supplied) : new Date(NaN);
  const validSince = Number.isFinite(parsed.getTime()) && parsed.getTime() <= now.getTime();
  // Keep the database timestamp verbatim. Date.toISOString() drops Postgres microseconds.
  const since = validSince ? supplied! : new Date(now.getTime() - 15 * 60 * 1000).toISOString();
  const afterId = req.nextUrl.searchParams.get('afterId');
  if (afterId && !validSince) {
    return NextResponse.json({ ok: false, error: 'Cursor inválido.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
  }
  if (afterId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(afterId)) {
    return NextResponse.json({ ok: false, error: 'Cursor inválido.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
  }
  const cursorFilter = afterId
    ? '&or=' + encodeURIComponent(`(run_at.gt.${since},and(run_at.eq.${since},id.gt.${afterId}))`)
    : '&run_at=gte.' + encodeURIComponent(since);
  const rows = await sbRest<Array<{ id: string; title: string; body: string; target_url: string | null; run_at: string }>>(
    'personal_os_jobs?owner_key=eq.' + FINANCE_OWNER_KEY +
    cursorFilter +
    '&run_at=lte.' + encodeURIComponent(now.toISOString()) +
    '&status=in.(queued,processing,done,dead_letter)' +
    '&select=id,title,body,target_url,run_at&order=run_at.asc,id.asc&limit=100',
  );
  const hasMore = rows.length === 100;
  const last = rows[rows.length - 1];
  // Re-read a bounded window for jobs inserted after a previous poll with an earlier run_at.
  // The Android client suppresses IDs it has already displayed.
  const replaySince = new Date(Math.max(validSince ? parsed.getTime() : 0, now.getTime() - 60 * 60 * 1000)).toISOString();
  return NextResponse.json({
    ok: true,
    checkedAt: now.toISOString(),
    hasMore,
    cursorSince: hasMore ? last.run_at : replaySince,
    cursorAfterId: hasMore ? last.id : null,
    notifications: rows.map((row) => ({
      id: row.id,
      ...sanitizeLockscreenNotification(row.title, row.body),
      url: row.target_url?.startsWith('/') && !row.target_url.startsWith('//') ? row.target_url : '/',
      scheduledAt: row.run_at,
    })),
  }, { headers: { 'Cache-Control': 'no-store' } });
}
