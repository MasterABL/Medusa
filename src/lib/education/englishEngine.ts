/**
 * Conector Inglês A2/B1: FreeDictionaryAPI.com + Tatoeba (frases reais com tradução PT e áudio p/ Shadowing).
 */

export interface EnglishLookupResult {
  word: string;
  phonetic: string | null;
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
    return { word: '', phonetic: null, definitions: [], tatoebaSentences: [] };
  }

  const [dictRes, tatoebaRes] = await Promise.allSettled([
    fetch(`https://freedictionaryapi.com/api/v1/entries/en/${encodeURIComponent(word)}`, {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(5000),
    }),
    fetch(
      `https://tatoeba.org/en/api_v0/search?from=eng&to=por&has_audio=yes&query=${encodeURIComponent(word)}`,
      {
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(5000),
      },
    ),
  ]);

  let phonetic: string | null = null;
  const definitions: EnglishLookupResult['definitions'] = [];

  if (dictRes.status === 'fulfilled' && dictRes.value.ok) {
    try {
      const data = (await dictRes.value.json()) as {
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
    definitions: definitions.slice(0, 6),
    tatoebaSentences,
  };
}
