import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { lookupEnglishWordAndAudio } from '@/lib/education/englishEngine';
import { checkGrammarWithLanguageTool } from '@/lib/education/essayDiff';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401 });
  }

  const word = req.nextUrl.searchParams.get('word') || '';
  if (!word.trim()) {
    return NextResponse.json({ ok: false, error: 'Informe ?word=...' }, { status: 400 });
  }

  const result = await lookupEnglishWordAndAudio(word);
  return NextResponse.json({ ok: true, result }, { headers: { 'Cache-Control': 'private, max-age=3600' } });
}

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401 });
  }

  const body = (await req.json()) as { text?: string };
  const check = await checkGrammarWithLanguageTool(body.text || '', 'en-US');
  return NextResponse.json(check, { headers: { 'Cache-Control': 'no-store' } });
}
