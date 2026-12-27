import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { getValidGoogleAccessToken } from '@/lib/google/googleClient';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

interface CalendarActionBody {
  op?: 'create' | 'update' | 'delete';
  googleEventId?: string;
  title?: string;
  description?: string;
  date?: string; // YYYY-MM-DD
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  allDay?: boolean;
  location?: string;
}

function buildGoogleEventBody(b: CalendarActionBody) {
  const date = (b.date || '').trim();
  const summary = (b.title || 'Evento Medusa').trim().slice(0, 180);
  const base: Record<string, unknown> = {
    summary,
    description: b.description ? String(b.description).slice(0, 1000) : 'Criado pelo Medusa Personal OS',
    location: b.location ? String(b.location).slice(0, 200) : undefined,
  };

  if (b.allDay || !b.startTime) {
    const startDate = date;
    const endD = new Date(`${date}T12:00:00-03:00`);
    endD.setDate(endD.getDate() + 1);
    const endDate = endD.toISOString().slice(0, 10);
    return {
      ...base,
      start: { date: startDate },
      end: { date: endDate },
    };
  }

  const start = `${date}T${b.startTime}:00-03:00`;
  const end = `${date}T${b.endTime || b.startTime}:00-03:00`;
  return {
    ...base,
    start: { dateTime: start, timeZone: 'America/Sao_Paulo' },
    end: { dateTime: end, timeZone: 'America/Sao_Paulo' },
  };
}

export async function POST(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  try {
    const body = (await req.json()) as CalendarActionBody;
    const op = body.op;
    if (!op || !['create', 'update', 'delete'].includes(op)) {
      return NextResponse.json({ ok: false, error: 'Operação inválida.' }, { status: 400, headers: NO_STORE });
    }

    const { accessToken } = await getValidGoogleAccessToken(FINANCE_OWNER_KEY);

    if (op === 'delete') {
      const eventId = (body.googleEventId || '').replace(/^gcal-/, '').trim();
      if (!eventId) {
        return NextResponse.json({ ok: false, error: 'googleEventId obrigatório.' }, { status: 400, headers: NO_STORE });
      }
      const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}`,
        { method: 'DELETE', headers: { Authorization: `Bearer ${accessToken}` }, cache: 'no-store' },
      );
      if (!res.ok && res.status !== 404 && res.status !== 410) {
        return NextResponse.json({ ok: false, error: `Google Calendar DELETE HTTP ${res.status}` }, { status: 502, headers: NO_STORE });
      }
      await sbRest(
        `google_synced_events?owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}&event_id=eq.${encodeURIComponent(eventId)}`,
        { method: 'DELETE', prefer: 'return=minimal' },
      ).catch(() => null);
      return NextResponse.json({ ok: true, op: 'delete', googleEventId: eventId }, { headers: NO_STORE });
    }

    const payload = buildGoogleEventBody(body);

    if (op === 'update' && body.googleEventId) {
      const eventId = body.googleEventId.replace(/^gcal-/, '').trim();
      const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          cache: 'no-store',
        },
      );
      if (!res.ok) {
        return NextResponse.json({ ok: false, error: `Google Calendar PATCH HTTP ${res.status}` }, { status: 502, headers: NO_STORE });
      }
      const updated = (await res.json()) as { id?: string; htmlLink?: string };
      return NextResponse.json(
        { ok: true, op: 'update', googleEventId: updated.id || eventId, htmlLink: updated.htmlLink },
        { headers: NO_STORE },
      );
    }

    const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store',
    });
    if (!res.ok) {
      return NextResponse.json({ ok: false, error: `Google Calendar POST HTTP ${res.status}` }, { status: 502, headers: NO_STORE });
    }
    const created = (await res.json()) as { id?: string; htmlLink?: string };
    return NextResponse.json(
      { ok: true, op: 'create', googleEventId: created.id || null, htmlLink: created.htmlLink || null },
      { headers: NO_STORE },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Google Calendar indisponível' },
      { status: 500, headers: NO_STORE },
    );
  }
}
