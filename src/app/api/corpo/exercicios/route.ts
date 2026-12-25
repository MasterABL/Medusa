import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { sbRest } from '@/lib/finance/supabaseRest';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: false });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401 });
  }

  const equipment = req.nextUrl.searchParams.get('equipment');
  const category = req.nextUrl.searchParams.get('category');
  const level = req.nextUrl.searchParams.get('level');
  const q = req.nextUrl.searchParams.get('q');
  const limit = Math.min(80, Math.max(1, Number(req.nextUrl.searchParams.get('limit') || 30)));

  const qs = new URLSearchParams({ order: 'name.asc', limit: String(limit) });
  if (equipment) qs.set('equipment', `eq.${equipment}`);
  if (category) qs.set('category', `eq.${category}`);
  if (level) qs.set('level', `eq.${level}`);
  if (q?.trim()) qs.set('name', `ilike.*${q.trim().slice(0, 60)}*`);

  const exercises = await sbRest<unknown[]>(`/rest/v1/body_exercises?${qs.toString()}`);
  return NextResponse.json(
    { ok: true, count: exercises.length, exercises },
    { headers: { 'Cache-Control': 'private, max-age=3600' } },
  );
}
