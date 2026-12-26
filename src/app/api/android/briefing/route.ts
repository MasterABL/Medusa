import { NextRequest, NextResponse } from 'next/server';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { authenticateAndroidDevice } from '@/lib/android/androidBridge';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { synthesizeMedusaVoice } from '@/lib/voice/medusaVoiceEngine';
import { getNowBrtParts, getTodayBrtIso } from '@/lib/dateBrt';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

/**
 * Resumo falado natural (20–30s em português do Brasil) para o Modo Ônibus no Fone Bluetooth e Web.
 * - GET /api/android/briefing -> retorna JSON com o roteiro conversacional
 * - GET /api/android/briefing?format=audio (ou ?format=mp3) -> retorna áudio real (Gemini TTS WAV ou fallback MP3)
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
  const todayIso = getTodayBrtIso();
  const in5DaysIso = getTodayBrtIso(new Date(Date.now() + 5 * 86400000));
  const brtHour = getNowBrtParts().hour;
  const greeting = brtHour < 12 ? 'Bom dia' : brtHour < 18 ? 'Boa tarde' : 'Boa noite';

  const [events, openInvoices, urgentEmails, healthRows] = await Promise.all([
    sbRest<Array<{ title: string; start_iso: string }>>(
      `google_synced_events?owner_key=eq.${encodeURIComponent(ownerKey)}&status=neq.cancelled&start_iso=gte.${todayIso}&start_iso=lt.${todayIso}T23:59:59&order=start_iso.asc&select=title,start_iso&limit=5`,
    ).catch(() => []),
    sbRest<Array<{ amount: number; due_date: string }>>(
      `finance_invoices?owner_key=eq.${encodeURIComponent(ownerKey)}&status=neq.paga&due_date=lte.${in5DaysIso}&select=amount,due_date&limit=5`,
    ).catch(() => []),
    sbRest<Array<{ subject: string }>>(
      `google_synced_emails?owner_key=eq.${encodeURIComponent(ownerKey)}&priority_bucket=eq.urgente&is_unread=eq.true&select=subject&limit=3`,
    ).catch(() => []),
    sbRest<Array<{ steps_count: number; sleep_minutes: number }>>(
      `android_health_snapshots?owner_key=eq.${encodeURIComponent(ownerKey)}&order=snapshot_date.desc&select=steps_count,sleep_minutes&limit=1`,
    ).catch(() => []),
  ]);

  const partsWithTags: string[] = [
    `E aí, Abimael! ${greeting}. <short pause> Aqui é o Medusa com o seu resumo rápido de hoje.`,
  ];

  if (Array.isArray(events) && events.length > 0) {
    const first = events[0];
    const hhmm = first.start_iso?.includes('T') ? `às ${first.start_iso.slice(11, 16)}` : 'hoje';
    partsWithTags.push(
      `Na sua agenda, você tem ${events.length} compromisso${events.length > 1 ? 's' : ''}. O próximo é ${first.title}, ${hhmm}.`,
    );
  } else {
    partsWithTags.push('A sua agenda de hoje tá bem tranquila, sem horários apertados.');
  }

  if (Array.isArray(openInvoices) && openInvoices.length > 0) {
    partsWithTags.push(
      `<short pause> No financeiro, vale ficar ligado: tem ${openInvoices.length} fatura${openInvoices.length > 1 ? 's' : ''} vencendo nos próximos cinco dias.`,
    );
  }

  if (Array.isArray(urgentEmails) && urgentEmails.length > 0) {
    partsWithTags.push(
      `Ah, e chegou ${urgentEmails.length} e-mail urgente esperando sua olhada.`,
    );
  }

  const h = Array.isArray(healthRows) && healthRows.length > 0 ? healthRows[0] : null;
  if (h && h.steps_count > 0) {
    partsWithTags.push(`Seu relógio já marcou ${h.steps_count} passos hoje.`);
  }

  partsWithTags.push('<short pause> Bora seguir firme — bom trajeto e ótimo foco!');

  const transcriptWithTags = partsWithTags.join(' ');
  const plainText = transcriptWithTags.replace(/<[^>]+>/g, '').replace(/\s{2,}/g, ' ').trim();

  const fmt = req.nextUrl.searchParams.get('format');
  if (fmt === 'audio' || fmt === 'mp3' || fmt === 'wav') {
    try {
      const audio = await synthesizeMedusaVoice(transcriptWithTags);
      return new NextResponse(new Uint8Array(audio.buffer), {
        status: 200,
        headers: {
          'Content-Type': audio.contentType,
          'Cache-Control': 'no-store',
          'X-Medusa-Voice-Engine': audio.engine,
        },
      });
    } catch (err) {
      return NextResponse.json(
        { ok: false, speechText: plainText, error: err instanceof Error ? err.message : 'TTS indisponível' },
        { status: 502, headers: NO_STORE },
      );
    }
  }

  return NextResponse.json(
    {
      ok: true,
      speechText: plainText,
      voice: 'gemini-tts:Enceladus',
      counts: {
        events: events.length,
        invoices: openInvoices.length,
        urgentEmails: urgentEmails.length,
      },
    },
    { headers: NO_STORE },
  );
}
