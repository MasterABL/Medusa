import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';
import { synthesizeMedusaVoice } from '@/lib/voice/medusaVoiceEngine';
import { getTodayBrtIso } from '@/lib/dateBrt';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type MascotId = 'gemini' | 'gpt' | 'qwen' | 'claude' | 'antigravity' | 'zapia' | 'medusa';

// Todos os assistentes e falas do site agora usam a mesma voz natural brasileira oficial do Medusa (Enceladus · Gemini TTS),
// com nuances sutis de ritmo por contexto — 100% controlado no servidor (auditoria de segurança).
const SERVER_VOICE_STYLES: Record<MascotId, string> = {
  medusa: 'Natural, calm, warm partner tone.',
  gemini: 'Warm, curious and calm conversational tone.',
  gpt: 'Clear, structured and reassuring tone.',
  qwen: 'Energetic, direct and friendly tone.',
  claude: 'Thoughtful, grounded and sincere tone.',
  antigravity: 'Proactive, upbeat engineering partner tone.',
  zapia: 'Gentle, encouraging daily-routine companion tone.',
};

// Falas fixas aprovadas pelo Conselho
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

const MAX_TEXT_CHARS = 600;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_PER_MIN = 20;
const DAILY_CHAR_CAP = 80_000;
const MAX_CACHE_BYTES = 60 * 1024 * 1024; // 60 MB LRU (suporta WAV 24kHz)
const MAX_ENTRY_BYTES = 2 * 1024 * 1024; // até 2 MB por áudio

const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const audioCache = new Map<string, { buf: Buffer; contentType: 'audio/wav' | 'audio/mpeg'; engine: string; ts: number }>();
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

  const today = getTodayBrtIso();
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
    .replace(/<[^>]*>/g, ' ') // remove qualquer tentativa de SSML/HTML do cliente
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[*_`#~[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TEXT_CHARS);
}

function setCacheEntry(key: string, buf: Buffer, contentType: 'audio/wav' | 'audio/mpeg', engine: string) {
  if (buf.length > MAX_ENTRY_BYTES) return;
  while (totalCacheBytes + buf.length > MAX_CACHE_BYTES && audioCache.size > 0) {
    const oldestKey = audioCache.keys().next().value;
    if (!oldestKey) break;
    const old = audioCache.get(oldestKey);
    if (old) totalCacheBytes -= old.buf.length;
    audioCache.delete(oldestKey);
  }
  audioCache.set(key, { buf, contentType, engine, ts: Date.now() });
  totalCacheBytes += buf.length;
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

    const mascotId = (String(body.mascotId || 'medusa') as MascotId);
    const styleHint = SERVER_VOICE_STYLES[mascotId];
    if (!styleHint) {
      return NextResponse.json({ error: 'Perfil de voz inválido.' }, { status: 400 });
    }

    const resolvedRaw =
      body.phraseKey && PHRASE_BOOK[body.phraseKey] ? PHRASE_BOOK[body.phraseKey] : body.text || '';
    const text = sanitizeText(resolvedRaw);
    if (!text) {
      return NextResponse.json({ error: 'Texto vazio.' }, { status: 400 });
    }

    const cacheKey = crypto
      .createHash('sha256')
      .update(`v4_gemini_enceladus|${mascotId}|${text}`)
      .digest('hex');

    const cached = audioCache.get(cacheKey);
    if (cached) {
      return new NextResponse(new Uint8Array(cached.buf), {
        status: 200,
        headers: {
          'Content-Type': cached.contentType,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'private, max-age=3600',
          'X-TTS-Cache': 'HIT',
          'X-Medusa-Voice-Engine': cached.engine,
        },
      });
    }

    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const limitErr = checkLimits(clientIp, text.length);
    if (limitErr) {
      return NextResponse.json({ error: limitErr }, { status: 429 });
    }

    const audio = await synthesizeMedusaVoice(text, { styleHint });
    if (audio.buffer.length < 200) {
      return NextResponse.json({ error: 'Áudio vazio.' }, { status: 502 });
    }

    setCacheEntry(cacheKey, audio.buffer, audio.contentType, audio.engine);

    return new NextResponse(new Uint8Array(audio.buffer), {
      status: 200,
      headers: {
        'Content-Type': audio.contentType,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, max-age=3600',
        'X-TTS-Cache': 'MISS',
        'X-Medusa-Voice-Engine': audio.engine,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Falha na síntese de voz.' },
      { status: 500 },
    );
  }
}
