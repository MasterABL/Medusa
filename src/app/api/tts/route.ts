import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type MascotId = 'gemini' | 'gpt' | 'qwen' | 'claude' | 'antigravity' | 'zapia';

interface ServerVoiceProfile {
  edgeVoice: string;
  rate: string;
  pitch: string;
}

// Perfis de voz 100% controlados no servidor (nunca aceita nome de voz, URL ou SSML do cliente — auditoria Claude)
const SERVER_VOICE_PROFILES: Record<MascotId, ServerVoiceProfile> = {
  gemini: {
    edgeVoice: 'pt-BR-FranciscaNeural',
    rate: '0%',
    pitch: '+0Hz',
  },
  gpt: {
    edgeVoice: 'pt-BR-AntonioNeural',
    rate: '-2%',
    pitch: '-2Hz',
  },
  qwen: {
    edgeVoice: 'pt-BR-AntonioNeural',
    rate: '+5%',
    pitch: '-7Hz',
  },
  claude: {
    edgeVoice: 'pt-BR-AntonioNeural',
    rate: '-8%',
    pitch: '-12Hz',
  },
  antigravity: {
    edgeVoice: 'pt-BR-AntonioNeural',
    rate: '+6%',
    pitch: '+4Hz',
  },
  zapia: {
    edgeVoice: 'pt-BR-ThalitaNeural',
    rate: '+6%',
    pitch: '+6Hz',
  },
};

// Falas fixas aprovadas pelo Conselho (Gemini, ChatGPT, Zapia)
const PHRASE_BOOK: Record<string, string> = {
  coruja_hoje: 'Bom dia. Escolhemos só o essencial de hoje para você avançar com calma.',
  coruja_educacao: 'Quinze minutos leves no NotebookLM já mantêm seu ritmo nas férias sem pesar.',
  coruja_conclusao: 'Caderno revisado. Agora é descansar e aproveitar o resto do dia tranquilo.',
  coruja_dialogo_1: 'Chegou aviso da faculdade no Radar. Melhor deixar separado para depois das férias?',
  corvo_dialogo_2: 'Já coloquei em Ação Hoje sem alerta vermelho. Você descansa e resolve no retorno.',
  raposa_financas_1: 'Antes de confirmar, confira o impacto desta escolha no orçamento do mês.',
  raposa_financas_2: 'Reserva 2027 ainda sem alvo definido; configure a meta antes de calcular o progresso.',
  beijaflor_agenda_1: 'Seus compromissos se sobrepõem nas férias. Quer conferir os horários?',
  beijaflor_agenda_2: 'Há dois compromissos próximos. Vale conferir se o deslocamento permite chegar a tempo.',
  beijaflor_corpo: 'Uma pausa para beber água pode ser bem-vinda.',
  corvo_email: 'Separei só o que pede ação real hoje e deixei o ruído pronto para arquivar.',
  polvo_guardian: 'Nuvem sincronizada por registro e segredos protegidos no servidor.',
  falcao_progresso: 'Passo a passo calmo hoje constrói consistência sem peso.',
};

const MAX_TEXT_CHARS = 300;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_PER_MIN = 20;
const DAILY_CHAR_CAP = 50_000;
const MAX_CACHE_BYTES = 50 * 1024 * 1024; // 50 MB LRU (auditoria Claude)
const MAX_ENTRY_BYTES = 200 * 1024; // 200 KB por áudio

const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const audioCache = new Map<string, { buf: Buffer; ts: number }>();
let totalCacheBytes = 0;
let dailyCharUsage = { date: '', chars: 0 };

function checkLimits(clientIp: string, charCount: number): string | null {
  const now = Date.now();
  const bucket = rateBuckets.get(clientIp);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(clientIp, { count: 1, resetAt: now + RATE_WINDOW_MS });
  } else {
    if (bucket.count >= RATE_LIMIT_PER_MIN) return 'Limite por minuto atingido.';
    bucket.count += 1;
  }

  const today = new Date().toISOString().slice(0, 10);
  if (dailyCharUsage.date !== today) {
    dailyCharUsage = { date: today, chars: 0 };
  }
  if (dailyCharUsage.chars + charCount > DAILY_CHAR_CAP) {
    return 'Teto diário de síntese atingido.';
  }
  dailyCharUsage.chars += charCount;
  return null;
}

function sanitizeText(raw: string): string {
  return String(raw || '')
    .replace(/<[^>]*>/g, ' ') // remove qualquer tentativa de SSML/HTML
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[*_`#~[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TEXT_CHARS);
}

function setCacheEntry(key: string, buf: Buffer) {
  if (buf.length > MAX_ENTRY_BYTES) return;
  while (totalCacheBytes + buf.length > MAX_CACHE_BYTES && audioCache.size > 0) {
    const oldestKey = audioCache.keys().next().value;
    if (!oldestKey) break;
    const old = audioCache.get(oldestKey);
    if (old) totalCacheBytes -= old.buf.length;
    audioCache.delete(oldestKey);
  }
  audioCache.set(key, { buf, ts: Date.now() });
  totalCacheBytes += buf.length;
}

async function synthesizeEdgeNeural(text: string, profile: ServerVoiceProfile): Promise<Buffer> {
  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const tts = new MsEdgeTTS();
    try {
      await tts.setMetadata(profile.edgeVoice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(text, {
        rate: profile.rate,
        pitch: profile.pitch,
      });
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
  throw lastErr instanceof Error ? lastErr : new Error('Falha na síntese neural.');
}

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status || 401, headers: { 'Cache-Control': 'no-store' } });
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'tts_synth',
    windowSeconds: 60,
    maxHits: 20,
    globalMaxHits: 150,
    globalWindowSeconds: 3600,
    failClosed: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: rl.error },
      { status: rl.status, headers: { 'Retry-After': String(rl.retryAfter), 'Cache-Control': 'no-store' } },
    );
  }

  try {
    const rawBody = await req.text();
    if (rawBody.length > 4096) {
      return NextResponse.json({ error: 'Payload muito grande.' }, { status: 413 });
    }

    let body: { mascotId?: string; text?: string; phraseKey?: string };
    try {
      body = JSON.parse(rawBody || '{}');
    } catch {
      return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
    }

    const mascotId = String(body.mascotId || '') as MascotId;
    const profile = SERVER_VOICE_PROFILES[mascotId];
    if (!profile) {
      return NextResponse.json({ error: 'Mascote inválido.' }, { status: 400 });
    }

    const resolvedRaw =
      body.phraseKey && PHRASE_BOOK[body.phraseKey] ? PHRASE_BOOK[body.phraseKey] : body.text || '';
    const text = sanitizeText(resolvedRaw);
    if (!text) {
      return NextResponse.json({ error: 'Texto vazio.' }, { status: 400 });
    }

    const cacheKey = crypto
      .createHash('sha256')
      .update(`v3|${mascotId}|${profile.edgeVoice}|${profile.rate}|${profile.pitch}|${text}`)
      .digest('hex');

    const cached = audioCache.get(cacheKey);
    if (cached) {
      return new NextResponse(new Uint8Array(cached.buf), {
        status: 200,
        headers: {
          'Content-Type': 'audio/mpeg',
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'private, max-age=3600',
          'X-TTS-Cache': 'HIT',
        },
      });
    }

    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const limitErr = checkLimits(clientIp, text.length);
    if (limitErr) {
      return NextResponse.json({ error: limitErr }, { status: 429 });
    }

    const mp3Buffer = await synthesizeEdgeNeural(text, profile);
    if (mp3Buffer.length < 200) {
      return NextResponse.json({ error: 'Áudio vazio.' }, { status: 502 });
    }

    setCacheEntry(cacheKey, mp3Buffer);

    return new NextResponse(new Uint8Array(mp3Buffer), {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, max-age=3600',
        'X-TTS-Cache': 'MISS',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Falha na síntese neural.' },
      { status: 500 }
    );
  }
}
