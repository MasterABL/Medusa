import { NextRequest, NextResponse } from 'next/server';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { authenticateAndroidDevice } from '@/lib/android/androidBridge';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

/**
 * Resumo falado enxuto (20-30s em português natural) para o Modo Ônibus no Fone Bluetooth.
 */
export async function GET(req: NextRequest) {
  const device = await authenticateAndroidDevice(req);
  if (!device) {
    const owner = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
    if (!owner.ok) {
      return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
    }
  }

  const ownerKey = device?.owner_key || FINANCE_OWNER_KEY;
  const todayIso = new Date().toISOString().slice(0, 10);
  const brtHour = (new Date().getUTCHours() + 21) % 24;
  const greeting = brtHour < 12 ? 'Bom dia' : brtHour < 18 ? 'Boa tarde' : 'Boa noite';

  const [events, openInvoices, urgentEmails, healthRows] = await Promise.all([
    sbRest<Array<{ title: string; start_iso: string }>>(
      `google_synced_events?owner_key=eq.${encodeURIComponent(ownerKey)}&status=neq.cancelled&start_iso=gte.${todayIso}&start_iso=lt.${todayIso}T23:59:59&order=start_iso.asc&select=title,start_iso&limit=5`,
    ).catch(() => []),
    sbRest<Array<{ card_name?: string; amount: number; due_date: string }>>(
      `finance_invoices?owner_key=eq.${encodeURIComponent(ownerKey)}&status=neq.paga&due_date=lte.${new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10)}&select=amount,due_date&limit=5`,
    ).catch(() => []),
    sbRest<Array<{ subject: string }>>(
      `google_synced_emails?owner_key=eq.${encodeURIComponent(ownerKey)}&priority_bucket=eq.urgente&is_unread=eq.true&select=subject&limit=3`,
    ).catch(() => []),
    sbRest<Array<{ steps_count: number; sleep_minutes: number }>>(
      `android_health_snapshots?owner_key=eq.${encodeURIComponent(ownerKey)}&order=snapshot_date.desc&select=steps_count,sleep_minutes&limit=1`,
    ).catch(() => []),
  ]);

  const parts: string[] = [`${greeting}, Abimael! Aqui é o Medusa com seu resumo rápido.`];

  if (Array.isArray(events) && events.length > 0) {
    const first = events[0];
    const hhmm = first.start_iso?.includes('T') ? `às ${first.start_iso.slice(11, 16)}` : 'hoje';
    parts.push(`Você tem ${events.length} compromisso${events.length > 1 ? 's' : ''} na agenda. O próximo é ${first.title}, ${hhmm}.`);
  } else {
    parts.push('Sua agenda de hoje está tranquila, sem horários apertados.');
  }

  if (Array.isArray(openInvoices) && openInvoices.length > 0) {
    parts.push(`Fique atento: existem ${openInvoices.length} fatura${openInvoices.length > 1 ? 's' : ''} vencendo nos próximos cinco dias.`);
  }

  if (Array.isArray(urgentEmails) && urgentEmails.length > 0) {
    parts.push(`Tem ${urgentEmails.length} e-mail urgente não lido esperando sua atenção.`);
  }

  const h = Array.isArray(healthRows) && healthRows.length > 0 ? healthRows[0] : null;
  if (h && h.steps_count > 0) {
    parts.push(`Até agora seu relógio registrou ${h.steps_count} passos hoje.`);
  }

  parts.push('Bom trajeto e ótimo foco!');

  return NextResponse.json(
    {
      ok: true,
      speechText: parts.join(' '),
      counts: {
        events: events.length,
        invoices: openInvoices.length,
        urgentEmails: urgentEmails.length,
      },
    },
    { headers: NO_STORE },
  );
}
