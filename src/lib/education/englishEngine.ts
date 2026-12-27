/**
 * Conector Inglês A2/B1:
 * - DictionaryAPI.dev (definições + IPA + MP3 nativo real da palavra)
 * - FreeDictionaryAPI.com (fallback complementar)
 * - Tatoeba (frases reais com tradução PT-BR)
 * - Síntese neural EN-US (Edge TTS en-US-AndrewMultilingualNeural) para pronúncia limpa de qualquer palavra ou frase.
 */

import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

export interface EnglishLookupResult {
  word: string;
  phonetic: string | null;
  wordAudioUrl: string | null;
  definitions: Array<{
    partOfSpeech: string;
    definition: string;
    example?: string;
  }>;
  tatoebaSentences: Array<{
    id: number;
    english: string;
    portuguese: string | null;
    audioUrl: string | null;
  }>;
}

export async function lookupEnglishWordAndAudio(rawWord: string): Promise<EnglishLookupResult> {
  const word = String(rawWord || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z\s'-]/g, '')
    .slice(0, 48);

  if (!word) {
    return { word: '', phonetic: null, wordAudioUrl: null, definitions: [], tatoebaSentences: [] };
  }

  const [devDictRes, freeDictRes, tatoebaRes] = await Promise.allSettled([
    fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(5500),
    }),
    fetch(`https://freedictionaryapi.com/api/v1/entries/en/${encodeURIComponent(word)}`, {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(5500),
    }),
    fetch(
      `https://tatoeba.org/en/api_v0/search?from=eng&to=por&has_audio=yes&query=${encodeURIComponent(word)}`,
      {
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(5500),
      },
    ),
  ]);

  let phonetic: string | null = null;
  let wordAudioUrl: string | null = null;
  const definitions: EnglishLookupResult['definitions'] = [];

  // 1) Fonte primária: api.dictionaryapi.dev (traz IPA + MP3 nativo real)
  if (devDictRes.status === 'fulfilled' && devDictRes.value.ok) {
    try {
      const entries = (await devDictRes.value.json()) as Array<{
        phonetic?: string;
        phonetics?: Array<{ text?: string; audio?: string }>;
        meanings?: Array<{
          partOfSpeech?: string;
          definitions?: Array<{ definition?: string; example?: string }>;
        }>;
      }>;
      for (const entry of (Array.isArray(entries) ? entries : []).slice(0, 2)) {
        if (!phonetic && entry.phonetic) phonetic = entry.phonetic;
        for (const ph of entry.phonetics || []) {
          if (!phonetic && ph.text) phonetic = ph.text;
          if (ph.audio && /^https?:\/\//i.test(ph.audio)) {
            // Prefere pronúncia US quando disponível
            if (!wordAudioUrl || /-us\.mp3/i.test(ph.audio)) {
              wordAudioUrl = ph.audio;
            }
          }
        }
        for (const meaning of (entry.meanings || []).slice(0, 3)) {
          for (const def of (meaning.definitions || []).slice(0, 2)) {
            if (def.definition) {
              definitions.push({
                partOfSpeech: meaning.partOfSpeech || 'word',
                definition: def.definition,
                example: def.example,
              });
            }
          }
        }
      }
    } catch {
      // fallback para freedictionaryapi
    }
  }

  // 2) Complemento / fallback: freedictionaryapi.com
  if (freeDictRes.status === 'fulfilled' && freeDictRes.value.ok && definitions.length === 0) {
    try {
      const data = (await freeDictRes.value.json()) as {
        entries?: Array<{
          partOfSpeech?: string;
          pronunciations?: Array<{ text?: string }>;
          senses?: Array<{ definition?: string; examples?: string[] }>;
        }>;
      };
      for (const entry of (data.entries || []).slice(0, 3)) {
        if (!phonetic && entry.pronunciations?.[0]?.text) {
          phonetic = entry.pronunciations[0].text;
        }
        for (const sense of (entry.senses || []).slice(0, 2)) {
          if (sense.definition) {
            definitions.push({
              partOfSpeech: entry.partOfSpeech || 'word',
              definition: sense.definition,
              example: sense.examples?.[0],
            });
          }
        }
      }
    } catch {
      // ignore parse error
    }
  }

  // 3) Frases reais com tradução PT-BR no Tatoeba
  const tatoebaSentences: EnglishLookupResult['tatoebaSentences'] = [];
  if (tatoebaRes.status === 'fulfilled' && tatoebaRes.value.ok) {
    try {
      const data = (await tatoebaRes.value.json()) as {
        results?: Array<{
          id?: number;
          text?: string;
          audios?: Array<{ id?: number }>;
          translations?: Array<Array<{ text?: string; lang?: string }>>;
        }>;
      };
      for (const r of (data.results || []).slice(0, 5)) {
        if (!r.id || !r.text) continue;
        const audioId = r.audios?.[0]?.id;
        const ptTranslation =
          r.translations?.flat()?.find((t) => t?.lang === 'por' && t?.text)?.text || null;
        tatoebaSentences.push({
          id: r.id,
          english: r.text,
          portuguese: ptTranslation,
          audioUrl: audioId ? `https://tatoeba.org/audio/download/${audioId}` : null,
        });
      }
    } catch {
      // ignore parse error
    }
  }

  return {
    word,
    phonetic,
    wordAudioUrl,
    definitions: definitions.slice(0, 6),
    tatoebaSentences,
  };
}

/**
 * Gera MP3 com voz neural americana natural (Edge Neural — zero custo de API)
 * para pronúncia de palavras e frases do Dicionário e Shadowing.
 */
export async function synthesizeEnglishPronunciation(rawText: string, slow = false): Promise<Buffer> {
  const clean = String(rawText || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 240);

  if (!clean) throw new Error('Texto vazio para pronúncia.');

  const candidates = [
    { voice: 'en-US-AndrewMultilingualNeural', rate: slow ? '-22%' : '0%' },
    { voice: 'en-US-GuyNeural', rate: slow ? '-22%' : '0%' },
  ];

  let lastErr: unknown = null;
  for (const cfg of candidates) {
    const tts = new MsEdgeTTS();
    try {
      await tts.setMetadata(cfg.voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(clean, { rate: cfg.rate });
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

  // Fallback HTTP puro EN-US (imune a corte WebSocket em datacenter serverless)
  try {
    const piece = clean.slice(0, 180);
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en-US&ttsspeed=${slow ? '0.65' : '1'}&q=${encodeURIComponent(piece)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(6000),
    });
    if (res.ok) {
      const ab = await res.arrayBuffer();
      if (ab.byteLength >= 200) return Buffer.from(ab);
    }
  } catch (err) {
    lastErr = err;
  }

  throw lastErr instanceof Error ? lastErr : new Error('Falha ao gerar pronúncia em inglês.');
}
