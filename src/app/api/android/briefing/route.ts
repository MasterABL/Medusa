import { NextRequest, NextResponse } from 'next/server';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { authenticateAndroidDevice } from '@/lib/android/androidBridge';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

/**
 * Gera áudio MP3 com voz neural masculina brasileira (natural, grave e envolvente).
 * Tenta pt-BR-AntonioNeural (tom calmo e grave) com fallback para pt-BR-FabioNeural.
 */
async function synthesizeBrazilianMaleVoice(text: string): Promise<Buffer> {
  const candidates = [
    { voice: 'pt-BR-AntonioNeural', rate: '-4%', pitch: '-6Hz' },
    { voice: 'pt-BR-FabioNeural', rate: '-2%', pitch: '-2Hz' },
  ];
  let lastErr: unknown = null;
  for (const cfg of candidates) {
    const tts = new MsEdgeTTS();
    try {
      await tts.setMetadata(cfg.voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(text, { rate: cfg.rate, pitch: cfg.pitch });
      const chunks: Buffer[] = [];
      for await (const chunk of audioStream) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const buf = Buffer.concat(chunks);
      if (buf.length >= 200) return buf;
    } catch (err) {
      lastErr = err;
    } finally {
      try {
        tts.close();
      } catch {}
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Falha ao sintetizar voz brasileira');
}

/**
 * Resumo falado enxuto (20-30s em português natural do Brasil) para o Modo Ônibus no Fone Bluetooth.
 * - GET /api/android/briefing -> retorna JSON com texto
 * - GET /api/android/briefing?format=mp3 -> retorna MP3 real com voz masculina brasileira neural!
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
    sbRest<Array<{ amount: number; due_date: string }>>(
      `finance_invoices?owner_key=eq.${encodeURIComponent(ownerKey)}&status=neq.paga&due_date=lte.${new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10)}&select=amount,due_date&limit=5`,
    ).catch(() => []),
    sbRest<Array<{ subject: string }>>(
      `google_synced_emails?owner_key=eq.${encodeURIComponent(ownerKey)}&priority_bucket=eq.urgente&is_unread=eq.true&select=subject&limit=3`,
    ).catch(() => []),
    sbRest<Array<{ steps_count: number; sleep_minutes: number }>>(
      `android_health_snapshots?owner_key=eq.${encodeURIComponent(ownerKey)}&order=snapshot_date.desc&select=steps_count,sleep_minutes&limit=1`,
    ).catch(() => []),
  ]);

  const parts: string[] = [`${greeting}, Abimael. Aqui é o Medusa com o resumo rápido do seu dia.`];

  if (Array.isArray(events) && events.length > 0) {
    const first = events[0];
    const hhmm = first.start_iso?.includes('T') ? `às ${first.start_iso.slice(11, 16)}` : 'hoje';
    parts.push(`Você tem ${events.length} compromisso${events.length > 1 ? 's' : ''} na agenda. O próximo é ${first.title}, ${hhmm}.`);
  } else {
    parts.push('Sua agenda de hoje está leve e sem horários apertados.');
  }

  if (Array.isArray(openInvoices) && openInvoices.length > 0) {
    parts.push(`No financeiro, existem ${openInvoices.length} fatura${openInvoices.length > 1 ? 's' : ''} vencendo nos próximos cinco dias.`);
  }

  if (Array.isArray(urgentEmails) && urgentEmails.length > 0) {
    parts.push(`Você também tem ${urgentEmails.length} e-mail urgente aguardando sua atenção.`);
  }

  const h = Array.isArray(healthRows) && healthRows.length > 0 ? healthRows[0] : null;
  if (h && h.steps_count > 0) {
    parts.push(`Seu relógio já marcou ${h.steps_count} passos hoje.`);
  }

  parts.push('Bom trajeto e ótimo foco.');
  const speechText = parts.join(' ');

  if (req.nextUrl.searchParams.get('format') === 'mp3') {
    try {
      const mp3 = await synthesizeBrazilianMaleVoice(speechText);
      return new NextResponse(new Uint8Array(mp3), {
        status: 200,
        headers: {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'no-store',
          'X-Medusa-Voice': 'pt-BR-AntonioNeural',
        },
      });
    } catch (err) {
      return NextResponse.json(
        { ok: false, speechText, error: err instanceof Error ? err.message : 'TTS indisponível' },
        { status: 502, headers: NO_STORE },
      );
    }
  }

  return NextResponse.json(
    {
      ok: true,
      speechText,
      voice: 'pt-BR-AntonioNeural',
      counts: {
        events: events.length,
        invoices: openInvoices.length,
        urgentEmails: urgentEmails.length,
      },
    },
    { headers: NO_STORE },
  );
}
