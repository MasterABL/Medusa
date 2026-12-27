import crypto from 'crypto';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

export interface SynthesizedVoiceResult {
  buffer: Buffer;
  contentType: 'audio/wav' | 'audio/mpeg';
  engine: string;
}

export interface MedusaVoiceOptions {
  styleHint?: string;
  timeoutMs?: number;
}

const DEFAULT_BR_MALE_STYLE =
  'Charismatic, warm, relaxed Brazilian Portuguese male voice from São Paulo, mid-20s to early-30s, deep smooth timbre. Speaks like a trusted friend conversing naturally — fluid connected words, gentle breathing pauses, authentic Brazilian intonation and warm expression, never robotic or rushed.';

// Memória de aquecimento + cache de 15 minutos para resposta quase instantânea!
let cachedWorkingTier: 'g38' | 'g25' | null = null;
const voiceBufferCache = new Map<string, { result: SynthesizedVoiceResult; expiresAt: number }>();
const VOICE_CACHE_TTL_MS = 15 * 60 * 1000;

function getGeminiApiKey(): string {
  return (
    process.env.GEMINI_API_KEY ||
    process.env.GEMIENI_API_KEY ||
    process.env.Gemini_API_Key ||
    process.env.GOOGLE_AI_API_KEY ||
    ''
  ).trim();
}

export function wrapPcm16MonoAsWav(pcm: Buffer, sampleRate = 24000): Buffer {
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
  header.writeUInt16LE(1, 20);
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

  const directAudio = obj.output_audio as Record<string, unknown> | undefined;
  if (directAudio && typeof directAudio.data === 'string' && directAudio.data.length > 100) {
    return directAudio.data;
  }

  let found: string | null = null;
  for (const list of [obj.steps, obj.outputs]) {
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

async function synthesizeWithGemini38(
  transcriptWithTags: string,
  apiKey: string,
  stylePrompt: string,
  timeoutMs: number,
): Promise<SynthesizedVoiceResult | null> {
  const models = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'];
  for (const model of models) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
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
                  annotations: [{ type: 'speech_metadata', style: stylePrompt }],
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
      clearTimeout(timer);

      if (res.status === 404 || res.status === 400) return null; // evita desperdiçar tempo se endpoint 3.8 não estiver liberado na chave
      if (!res.ok) continue;
      const data = await res.json();
      const b64 = extractInteractionsAudioBase64(data);
      if (!b64) continue;
      const rawBuf = Buffer.from(b64, 'base64');
      if (rawBuf.length < 1000) continue;

      const isWav = rawBuf.subarray(0, 4).toString('ascii') === 'RIFF';
      cachedWorkingTier = 'g38';
      return {
        buffer: isWav ? rawBuf : wrapPcm16MonoAsWav(rawBuf, 24000),
        contentType: 'audio/wav',
        engine: `${model}:Enceladus`,
      };
    } catch {
      // tenta próximo
    }
  }
  return null;
}

async function synthesizeWithGeminiGenerateContent(
  plainText: string,
  apiKey: string,
  timeoutMs: number,
): Promise<SynthesizedVoiceResult | null> {
  const models = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts', 'gemini-2.5-flash-preview-tts'];
  const prompt = `Fale em português brasileiro natural de São Paulo, com voz masculina grave, calorosa e relaxada, como um amigo próximo conversando com fluidez e pausas naturais: ${plainText}`;

  for (const model of models) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), Math.min(timeoutMs, 8000));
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
      clearTimeout(timer);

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
      cachedWorkingTier = 'g25';
      return {
        buffer: isWav ? rawBuf : wrapPcm16MonoAsWav(rawBuf, 24000),
        contentType: 'audio/wav',
        engine: `${model}:Enceladus`,
      };
    } catch {
      // tenta próximo modelo
    }
  }
  return null;
}

async function synthesizeWithHttpFallback(plainText: string, lang = 'pt-BR'): Promise<SynthesizedVoiceResult | null> {
  // Fallback HTTP puro (sem WebSocket — imune a corte 'no turn.end received' em serverless)
  const words = plainText.split(/\s+/);
  const chunks: string[] = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > 175) {
      if (cur) chunks.push(cur.trim());
      cur = w;
    } else {
      cur = (cur + ' ' + w).trim();
    }
  }
  if (cur) chunks.push(cur.trim());

  const buffers: Buffer[] = [];
  for (const piece of chunks.slice(0, 4)) {
    try {
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(piece)}`;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(6000),
      });
      if (!res.ok) return null;
      const ab = await res.arrayBuffer();
      if (ab.byteLength < 100) return null;
      buffers.push(Buffer.from(ab));
    } catch {
      return null;
    }
  }
  if (buffers.length === 0) return null;
  return {
    buffer: Buffer.concat(buffers),
    contentType: 'audio/mpeg',
    engine: `http-tts:${lang}`,
  };
}

async function synthesizeWithEdgeFallback(plainText: string): Promise<SynthesizedVoiceResult> {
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

export async function synthesizeMedusaVoice(
  transcriptWithTags: string,
  options?: MedusaVoiceOptions,
): Promise<SynthesizedVoiceResult> {
  const plainText = transcriptWithTags.replace(/<[^>]+>/g, '').replace(/\s{2,}/g, ' ').trim();
  const stylePrompt = options?.styleHint
    ? `${DEFAULT_BR_MALE_STYLE} ${options.styleHint}`
    : DEFAULT_BR_MALE_STYLE;

  const cacheKey = crypto.createHash('sha256').update(`${plainText}|${stylePrompt}`).digest('hex');
  const hit = voiceBufferCache.get(cacheKey);
  if (hit && hit.expiresAt > Date.now()) {
    return hit.result;
  }

  const apiKey = getGeminiApiKey();
  const timeoutMs = options?.timeoutMs ?? 11_000;

  let result: SynthesizedVoiceResult | null = null;
  if (apiKey) {
    if (cachedWorkingTier === 'g25') {
      result = await synthesizeWithGeminiGenerateContent(plainText, apiKey, timeoutMs);
      if (!result) result = await synthesizeWithGemini38(transcriptWithTags, apiKey, stylePrompt, timeoutMs);
    } else {
      result = await synthesizeWithGemini38(transcriptWithTags, apiKey, stylePrompt, Math.min(timeoutMs, 7000));
      if (!result) result = await synthesizeWithGeminiGenerateContent(plainText, apiKey, timeoutMs);
    }
  }

  if (!result) {
    try {
      result = await synthesizeWithEdgeFallback(plainText);
    } catch {
      result = await synthesizeWithHttpFallback(plainText, 'pt-BR');
    }
  }

  if (!result) {
    throw new Error('Síntese de voz temporariamente indisponível.');
  }

  if (voiceBufferCache.size > 25) {
    const oldest = voiceBufferCache.keys().next().value;
    if (oldest) voiceBufferCache.delete(oldest);
  }
  voiceBufferCache.set(cacheKey, { result, expiresAt: Date.now() + VOICE_CACHE_TTL_MS });
  return result;
}
