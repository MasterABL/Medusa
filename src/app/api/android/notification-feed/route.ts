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
  const since = Number.isFinite(parsed.getTime()) && parsed.getTime() <= now.getTime()
    ? new Date(Math.max(parsed.getTime(), now.getTime() - 24 * 60 * 60 * 1000))
    : new Date(now.getTime() - 15 * 60 * 1000);
  const rows = await sbRest<Array<{ id: string; title: string; body: string; target_url: string | null; run_at: string }>>(
    'personal_os_jobs?owner_key=eq.' + FINANCE_OWNER_KEY +
    '&run_at=gte.' + encodeURIComponent(since.toISOString()) +
    '&run_at=lte.' + encodeURIComponent(now.toISOString()) +
    '&status=in.(queued,processing,done,dead_letter)' +
    '&select=id,title,body,target_url,run_at&order=run_at.asc&limit=100',
  );
  return NextResponse.json({
    ok: true,
    checkedAt: now.toISOString(),
    notifications: rows.map((row) => ({
      id: row.id,
      ...sanitizeLockscreenNotification(row.title, row.body),
      url: row.target_url?.startsWith('/') && !row.target_url.startsWith('//') ? row.target_url : '/',
      scheduledAt: row.run_at,
    })),
  }, { headers: { 'Cache-Control': 'no-store' } });
}
