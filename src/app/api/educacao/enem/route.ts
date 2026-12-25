import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { sbRest } from '@/lib/finance/supabaseRest';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  const discipline = req.nextUrl.searchParams.get('discipline');
  const year = req.nextUrl.searchParams.get('year');
  const limit = Math.min(50, Math.max(1, Number(req.nextUrl.searchParams.get('limit') || 15)));

  const qs = new URLSearchParams({
    order: 'year.desc,question_index.asc',
    limit: String(limit),
  });
  if (discipline) qs.set('discipline', `eq.${discipline}`);
  if (year && /^\d{4}$/.test(year)) qs.set('year', `eq.${year}`);

  const questions = await sbRest<unknown[]>(`/rest/v1/edu_enem_questions?${qs.toString()}`);
  return NextResponse.json({ ok: true, count: questions.length, questions }, { headers: NO_STORE });
}
