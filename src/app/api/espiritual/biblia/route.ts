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

  const book = (req.nextUrl.searchParams.get('book') || 'ap').toLowerCase();
  const chapter = Number(req.nextUrl.searchParams.get('chapter') || 1);
  const translation = (req.nextUrl.searchParams.get('translation') || 'blivre').toLowerCase();

  const qs = new URLSearchParams({
    translation: `eq.${translation}`,
    book_abbrev: `eq.${book}`,
    chapter: `eq.${Math.max(1, chapter)}`,
    order: 'verse.asc',
    limit: '200',
  });

  const verses = await sbRest<unknown[]>(`/rest/v1/spiritual_bible_verses?${qs.toString()}`);
  return NextResponse.json(
    { ok: true, translation, book, chapter, count: verses.length, verses },
    { headers: { 'Cache-Control': 'private, max-age=86400' } },
  );
}
