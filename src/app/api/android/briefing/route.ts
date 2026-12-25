import { NextRequest, NextResponse } from 'next/server';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { authenticateAndroidDevice } from '@/lib/android/androidBridge';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

type SynthesizedAudio = {
  buffer: Buffer;
  contentType: 'audio/wav' | 'audio/mpeg';
  engine: string;
};

function getGeminiApiKey(): string {
  return (
    process.env.GEMIENI_API_KEY ||
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_AI_API_KEY ||
    ''
  ).trim();
}

/**
 * Empacota PCM linear 16-bit mono (24 kHz) num cabeçalho RIFF WAV válido
 * para reprodução nativa direta no Android MediaPlayer.
 */
function wrapPcm16MonoAsWav(pcm: Buffer, sampleRate = 24000): Buffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);

  return Buffer.concat([header, pcm]);
}

function extractInteractionsAudioBase64(json: unknown): string | null {
  if (!json || typeof json !== 'object') return null;
  const obj = json as Record<string, unknown>;

  // Formato SDK / convenience ou outputs[]
  const directAudio = obj.output_audio as Record<string, unknown> | undefined;
  if (directAudio && typeof directAudio.data === 'string' && directAudio.data.length > 100) {
    return directAudio.data;
  }

  const arraysToCheck = [obj.steps, obj.outputs];
  let found: string | null = null;
  for (const list of arraysToCheck) {
    if (!Array.isArray(list)) continue;
    for (const step of list) {
      if (!step || typeof step !== 'object') continue;
      const s = step as Record<string, unknown>;
      if (s.type === 'audio' && typeof s.data === 'string' && s.data.length > 100) {
        found = s.data;
      }
      if (Array.isArray(s.content)) {
        for (const item of s.content) {
          if (!item || typeof item !== 'object') continue;
          const c = item as Record<string, unknown>;
          if (c.type === 'audio' && typeof c.data === 'string' && c.data.length > 100) {
            found = c.data;
          }
        }
      }
    }
  }
  return found;
}

/**
 * Camada 1: Gemini 3.8 Flash TTS (Interactions API oficial) — voz masculina brasileira
 * ultra-natural, carismática, com pausas orgânicas, respiração e variação de entonação.
 */
async function synthesizeWithGemini38(transcriptWithTags: string, apiKey: string): Promise<SynthesizedAudio | null> {
  const models = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];
  const stylePrompt =
    'Charismatic, warm, relaxed Brazilian Portuguese male voice from São Paulo, mid-20s to early-30s, deep smooth timbre. Speaks like a trusted friend giving a quick morning briefing — natural phrasing, fluid connected words, gentle breathing pauses, subtle warmth and authentic Brazilian intonation, never robotic or rushed.';

  for (const model of models) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 18_000);
      const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          input: [
            {
              type: 'user_input',
              content: [
                {
                  type: 'text',
                  text: transcriptWithTags,
                  annotations: [
                    {
                      type: 'speech_metadata',
                      style: stylePrompt,
                    },
                  ],
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [{ voice: 'Enceladus' }],
          },
        }),
      });
      clearTimeout(timeout);

      if (!res.ok) continue;
      const data = await res.json();
      const b64 = extractInteractionsAudioBase64(data);
      if (!b64) continue;
      const rawBuf = Buffer.from(b64, 'base64');
      if (rawBuf.length < 1000) continue;

      const isWav = rawBuf.subarray(0, 4).toString('ascii') === 'RIFF';
      const wavBuf = isWav ? rawBuf : wrapPcm16MonoAsWav(rawBuf, 24000);
      return {
        buffer: wavBuf,
        contentType: 'audio/wav',
        engine: `${model}:Enceladus`,
      };
    } catch {
      // tenta o próximo modelo da cascata
    }
  }
  return null;
}

/**
 * Camada 2: Gemini 2.5 Flash Preview TTS (generateContent clássico com áudio nativo)
 * Caso a conta ainda não tenha acesso ao endpoint Interactions 3.8.
 */
async function synthesizeWithGemini25(plainText: string, apiKey: string): Promise<SynthesizedAudio | null> {
  const models = ['gemini-2.5-flash-preview-tts'];
  const prompt = `Fale em português brasileiro natural de São Paulo, com voz masculina grave, calorosa, envolvente e relaxada, como um parceiro próximo conversando de verdade — com pausas naturais, fluidez entre frases e variação humana de tom (sem soar robótico): ${plainText}`;

  for (const model of models) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 18_000);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Enceladus' },
                },
              },
            },
          }),
        },
      );
      clearTimeout(timeout);

      if (!res.ok) continue;
      const data = (await res.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{
              inlineData?: { mimeType?: string; data?: string };
            }>;
          };
        }>;
      };
      const inline = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
      if (!inline?.data) continue;

      const rawBuf = Buffer.from(inline.data, 'base64');
      if (rawBuf.length < 1000) continue;
      const isWav = rawBuf.subarray(0, 4).toString('ascii') === 'RIFF';
      const wavBuf = isWav ? rawBuf : wrapPcm16MonoAsWav(rawBuf, 24000);
      return {
        buffer: wavBuf,
        contentType: 'audio/wav',
        engine: `${model}:Enceladus`,
      };
    } catch {
      // segue pro fallback final
    }
  }
  return null;
}

/**
 * Camada 3 (contingência): Microsoft Edge Neural TTS caso a cota da API Gemini esteja temporariamente indisponível.
 */
async function synthesizeWithEdgeFallback(plainText: string): Promise<SynthesizedAudio> {
  const candidates = [
    { voice: 'pt-BR-AntonioNeural', rate: '-2%', pitch: '-3Hz' },
    { voice: 'pt-BR-FabioNeural', rate: '0%', pitch: '0Hz' },
  ];
  let lastErr: unknown = null;
  for (const cfg of candidates) {
    const tts = new MsEdgeTTS();
    try {
      await tts.setMetadata(cfg.voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(plainText, { rate: cfg.rate, pitch: cfg.pitch });
      const chunks: Buffer[] = [];
      for await (const chunk of audioStream) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const buf = Buffer.concat(chunks);
      if (buf.length >= 200) {
        return { buffer: buf, contentType: 'audio/mpeg', engine: `edge:${cfg.voice}` };
      }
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

async function synthesizeNaturalBrazilianVoice(transcriptWithTags: string, plainText: string): Promise<SynthesizedAudio> {
  const apiKey = getGeminiApiKey();
  if (apiKey) {
    const g38 = await synthesizeWithGemini38(transcriptWithTags, apiKey);
    if (g38) return g38;

    const g25 = await synthesizeWithGemini25(plainText, apiKey);
    if (g25) return g25;
  }
  return synthesizeWithEdgeFallback(plainText);
}

/**
 * Resumo falado natural (20–30s em português do Brasil) para o Modo Ônibus no Fone Bluetooth.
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
      const audio = await synthesizeNaturalBrazilianVoice(transcriptWithTags, plainText);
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
