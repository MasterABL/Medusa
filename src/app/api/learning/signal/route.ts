import { NextRequest, NextResponse } from 'next/server';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

interface SignalRow {
  event_type: string;
  domain: string;
  target_key: string;
  duration_sec: number;
  metadata: Record<string, unknown>;
  created_at: string;
}

/**
 * Motor de Aprendizado Vivo do Medusa:
 * - POST: registra silenciosamente cliques, tempo em cada tela, sugestões aceitas/rejeitadas e lugares visitados.
 * - GET: devolve o perfil aprendido (o que o Abimael mais usa, o que prefere ocultar e hábitos detectados).
 */
export async function GET(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  const ownerKey = FINANCE_OWNER_KEY;
  const rows = await sbRest<SignalRow[]>(
    `medusa_user_signals?owner_key=eq.${encodeURIComponent(ownerKey)}&order=created_at.desc&select=event_type,domain,target_key,duration_sec,metadata,created_at&limit=250`,
  ).catch(() => []);

  const list = Array.isArray(rows) ? rows : [];
  const domainClicks: Record<string, number> = {};
  const domainSeconds: Record<string, number> = {};
  const dismissedKeys = new Set<string>();
  const acceptedKeys = new Set<string>();
  const activeHours: Record<number, number> = {};

  for (const r of list) {
    if (r.event_type === 'click' || r.event_type === 'route_start' || r.event_type === 'focus_start') {
      domainClicks[r.domain] = (domainClicks[r.domain] || 0) + 1;
    }
    if (r.event_type === 'dwell' && r.duration_sec > 0) {
      domainSeconds[r.domain] = (domainSeconds[r.domain] || 0) + r.duration_sec;
    }
    if (r.event_type === 'dismiss') dismissedKeys.add(r.target_key);
    if (r.event_type === 'accept') acceptedKeys.add(r.target_key);

    const ts = Date.parse(r.created_at);
    if (Number.isFinite(ts)) {
      const brtHour = (new Date(ts).getUTCHours() + 21) % 24;
      activeHours[brtHour] = (activeHours[brtHour] || 0) + 1;
    }
  }

  const topDomains = Object.entries(domainClicks)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([domain, count]) => ({ domain, count, seconds: domainSeconds[domain] || 0 }));

  const peakHourEntry = Object.entries(activeHours).sort((a, b) => b[1] - a[1])[0];

  return NextResponse.json(
    {
      ok: true,
      totalSignals: list.length,
      topDomains,
      peakHourBrt: peakHourEntry ? Number(peakHourEntry[0]) : null,
      dismissedKeys: Array.from(dismissedKeys),
      acceptedKeys: Array.from(acceptedKeys),
    },
    { headers: NO_STORE },
  );
}

export async function POST(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  try {
    const body = (await req.json()) as {
      eventType?: string;
      domain?: string;
      targetKey?: string;
      durationSec?: number;
      metadata?: Record<string, unknown>;
    };

    const allowed = new Set([
      'click',
      'dwell',
      'accept',
      'dismiss',
      'place_visit',
      'voice_play',
      'focus_start',
      'route_start',
    ]);
    const eventType = String(body.eventType || '').trim();
    const targetKey = String(body.targetKey || '').trim().slice(0, 120);
    if (!allowed.has(eventType) || !targetKey) {
      return NextResponse.json({ ok: false, error: 'Sinal inválido.' }, { status: 400, headers: NO_STORE });
    }

    const domain = String(body.domain || 'hoje').trim().slice(0, 40);
    const durationSec = Math.max(0, Math.min(14400, Math.round(Number(body.durationSec || 0))));

    await sbRest('medusa_user_signals', {
      method: 'POST',
      prefer: 'return=minimal',
      body: {
        owner_key: FINANCE_OWNER_KEY,
        event_type: eventType,
        domain,
        target_key: targetKey,
        duration_sec: durationSec,
        metadata: body.metadata && typeof body.metadata === 'object' ? body.metadata : {},
      },
    });

    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao gravar sinal' },
      { status: 500, headers: NO_STORE },
    );
  }
}
