import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import {
  computeNextFsrsReview,
  newFsrsCardPayload,
  previewFsrsIntervals,
  type EduFsrsCardRow,
  type FsrsRatingInput,
} from '@/lib/education/fsrsEngine';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  const domain = req.nextUrl.searchParams.get('domain');
  const qs = new URLSearchParams({
    owner_key: `eq.${FINANCE_OWNER_KEY}`,
    order: 'due.asc',
    limit: '100',
  });
  if (domain) qs.set('domain', `eq.${domain}`);

  const rows = await sbRest<EduFsrsCardRow[]>(`/rest/v1/edu_fsrs_cards?${qs.toString()}`);
  const now = new Date();
  const dueCount = rows.filter((r) => new Date(r.due) <= now).length;

  return NextResponse.json(
    {
      ok: true,
      dueCount,
      total: rows.length,
      cards: rows.map((r) => ({ ...r, intervals: previewFsrsIntervals(r, now) })),
    },
    { headers: NO_STORE },
  );
}

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  try {
    const body = (await req.json()) as {
      action?: 'create' | 'review';
      cardId?: string;
      rating?: FsrsRatingInput;
      cardKey?: string;
      domain?: string;
      subject?: string;
      front?: string;
      back?: string;
    };

    if (body.action === 'review') {
      if (!body.cardId || !body.rating) {
        return NextResponse.json({ ok: false, error: 'cardId e rating são obrigatórios.' }, { status: 400, headers: NO_STORE });
      }
      const existing = await sbRest<EduFsrsCardRow[]>(
        `/rest/v1/edu_fsrs_cards?id=eq.${encodeURIComponent(body.cardId)}&owner_key=eq.${FINANCE_OWNER_KEY}&limit=1`,
      );
      if (!existing[0]) {
        return NextResponse.json({ ok: false, error: 'Cartão não encontrado.' }, { status: 404, headers: NO_STORE });
      }
      const patch = computeNextFsrsReview(existing[0], body.rating);
      const updated = await sbRest<EduFsrsCardRow[]>(
        `/rest/v1/edu_fsrs_cards?id=eq.${encodeURIComponent(body.cardId)}&owner_key=eq.${FINANCE_OWNER_KEY}`,
        { method: 'PATCH', body: patch, prefer: 'return=representation' },
      );
      return NextResponse.json({ ok: true, card: updated[0] || null }, { headers: NO_STORE });
    }

    if (!body.front?.trim() || !body.back?.trim()) {
      return NextResponse.json({ ok: false, error: 'front e back são obrigatórios.' }, { status: 400, headers: NO_STORE });
    }

    const cardKey =
      (body.cardKey || `${body.domain || 'faculdade'}:${body.subject || 'geral'}:${body.front.slice(0, 32)}`)
        .toLowerCase()
        .replace(/[^a-z0-9:_-]/g, '-');

    const created = await sbRest<EduFsrsCardRow[]>('/rest/v1/edu_fsrs_cards?on_conflict=owner_key,card_key', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=representation',
      body: {
        owner_key: FINANCE_OWNER_KEY,
        card_key: cardKey,
        domain: body.domain || 'faculdade',
        subject: body.subject || 'Geral',
        front: body.front.trim(),
        back: body.back.trim(),
        ...newFsrsCardPayload(),
      },
    });
    return NextResponse.json({ ok: true, card: created[0] || null }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro FSRS' },
      { status: 500, headers: NO_STORE },
    );
  }
}
