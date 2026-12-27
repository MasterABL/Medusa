import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import {
  lookupEnglishWordAndAudio,
  synthesizeEnglishPronunciation,
} from '@/lib/education/englishEngine';
import { checkGrammarWithLanguageTool } from '@/lib/education/essayDiff';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401 });
  }

  // Modo áudio neural natural EN-US: /api/educacao/english?speak=hello&slow=1
  const speak = req.nextUrl.searchParams.get('speak');
  if (speak && speak.trim()) {
    const slow = req.nextUrl.searchParams.get('slow') === '1';
    try {
      const mp3 = await synthesizeEnglishPronunciation(speak, slow);
      return new NextResponse(new Uint8Array(mp3), {
        status: 200,
        headers: {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'private, max-age=3600',
        },
      });
    } catch (err) {
      return NextResponse.json(
        { ok: false, error: err instanceof Error ? err.message : 'Áudio indisponível' },
        { status: 503 },
      );
    }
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
