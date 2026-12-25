import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

export interface SynthesizedVoiceResult {
  buffer: Buffer;
  contentType: 'audio/wav' | 'audio/mpeg';
  engine: string;
}

export interface MedusaVoiceOptions {
  /** Estilo extra opcional mantendo a mesma voz masculina brasileira natural (Enceladus). */
  styleHint?: string;
  /** Timeout por tentativa na API Gemini (ms). */
  timeoutMs?: number;
}

const DEFAULT_BR_MALE_STYLE =
  'Charismatic, warm, relaxed Brazilian Portuguese male voice from São Paulo, mid-20s to early-30s, deep smooth timbre. Speaks like a trusted friend conversing naturally — fluid connected words, gentle breathing pauses, authentic Brazilian intonation and warm expression, never robotic or rushed.';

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
 * para reprodução nativa no navegador (HTMLAudioElement) e Android (MediaPlayer).
 */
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
  const models = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];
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
      clearTimeout(timer);

      if (!res.ok) continue;
      const data = await res.json();
      const b64 = extractInteractionsAudioBase64(data);
      if (!b64) continue;
      const rawBuf = Buffer.from(b64, 'base64');
      if (rawBuf.length < 1000) continue;

      const isWav = rawBuf.subarray(0, 4).toString('ascii') === 'RIFF';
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

async function synthesizeWithGemini25(
  plainText: string,
  apiKey: string,
  timeoutMs: number,
): Promise<SynthesizedVoiceResult | null> {
  const model = 'gemini-2.5-flash-preview-tts';
  const prompt = `Fale em português brasileiro natural de São Paulo, com voz masculina grave, calorosa, envolvente e relaxada, como um parceiro próximo conversando de verdade — com pausas naturais, fluidez entre frases e variação humana de tom (sem soar robótico): ${plainText}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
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

    if (!res.ok) return null;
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
    if (!inline?.data) return null;

    const rawBuf = Buffer.from(inline.data, 'base64');
    if (rawBuf.length < 1000) return null;
    const isWav = rawBuf.subarray(0, 4).toString('ascii') === 'RIFF';
    return {
      buffer: isWav ? rawBuf : wrapPcm16MonoAsWav(rawBuf, 24000),
      contentType: 'audio/wav',
      engine: `${model}:Enceladus`,
    };
  } catch {
    return null;
  }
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

/**
 * Motor único oficial de voz natural do Medusa (Web + Android):
 * 1) Gemini 3.8 Flash TTS / Lite TTS (voz masculina brasileira Enceladus, expressiva e natural)
 * 2) Gemini 2.5 Flash Preview TTS (mesma voz Enceladus via generateContent)
 * 3) Fallback Edge Neural (pt-BR-AntonioNeural) para nunca ficar mudo se a cota oscilar
 */
export async function synthesizeMedusaVoice(
  transcriptWithTags: string,
  options?: MedusaVoiceOptions,
): Promise<SynthesizedVoiceResult> {
  const plainText = transcriptWithTags.replace(/<[^>]+>/g, '').replace(/\s{2,}/g, ' ').trim();
  const apiKey = getGeminiApiKey();
  const stylePrompt = options?.styleHint
    ? `${DEFAULT_BR_MALE_STYLE} ${options.styleHint}`
    : DEFAULT_BR_MALE_STYLE;
  const timeoutMs = options?.timeoutMs ?? 18_000;

  if (apiKey) {
    const g38 = await synthesizeWithGemini38(transcriptWithTags, apiKey, stylePrompt, timeoutMs);
    if (g38) return g38;

    const g25 = await synthesizeWithGemini25(plainText, apiKey, timeoutMs);
    if (g25) return g25;
  }

  return synthesizeWithEdgeFallback(plainText);
}
