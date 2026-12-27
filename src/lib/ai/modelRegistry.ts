/**
 * Registro central de modelos de IA ativos (Medusa OS — dez/2026)
 * - Substitui modelos descontinuados (gemini-2.5-flash, llama-3.1-8b-instant, etc.) que geravam HTTP 404.
 * - Auto-descoberta dinâmica com cache para Groq (/openai/v1/models), evitando 404 quando provedores giram catálogo.
 */

export const GEMINI_FAST_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.6-flash',
  'gemini-3.8-flash',
  'gemini-flash-latest',
] as const;

export const GEMINI_VISION_MODELS = [
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-flash-latest',
] as const;

export const OPENROUTER_FREE_MODELS = [
  'openrouter/free',
  'google/gemma-3-27b-it:free',
  'nvidia/nemotron-3.5-lightning:free',
  'meta-llama/llama-3.3-70b-instruct:free',
] as const;

export const GROQ_DEFAULT_MODELS = [
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'meta-llama/llama-4-scout-17b-16e-instruct',
  'qwen/qwen3-32b',
] as const;

export const XAI_DEFAULT_MODELS = ['grok-3-mini', 'grok-2-latest'] as const;

export function getGeminiApiKeyFromEnv(): string {
  return (
    process.env.GEMINI_API_KEY ||
    process.env.GEMIENI_API_KEY ||
    process.env.Gemini_API_Key ||
    process.env.GOOGLE_AI_API_KEY ||
    ''
  ).trim();
}

const GROQ_CACHE_TTL_MS = 30 * 60 * 1000;
let cachedGroqModels: { models: string[]; expiresAt: number } | null = null;

/**
 * Descobre dinamicamente os modelos de chat ativos na conta Groq do usuário.
 * Evita HTTP 404 permanentes quando a Groq aposenta IDs de modelos antigos.
 */
export async function resolveGroqChatModels(apiKey: string): Promise<string[]> {
  if (cachedGroqModels && cachedGroqModels.expiresAt > Date.now() && cachedGroqModels.models.length > 0) {
    return cachedGroqModels.models;
  }

  try {
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(4500),
    });
    if (res.ok) {
      const data = (await res.json()) as { data?: Array<{ id?: string; active?: boolean }> };
      const available = (data.data || [])
        .filter((m) => m?.id && m.active !== false)
        .map((m) => String(m.id))
        .filter(
          (id) =>
            !/whisper|tts|playai|guard|safeguard|embed|moderation|distil-whisper|orpheus|allam/i.test(id),
        );

      if (available.length > 0) {
        // Prioriza modelos da nossa lista preferida que realmente existem na conta, seguidos pelos demais ativos
        const preferred = GROQ_DEFAULT_MODELS.filter((m) => available.includes(m));
        const others = available.filter((id) => !preferred.includes(id as (typeof GROQ_DEFAULT_MODELS)[number]));
        const ordered = [...preferred, ...others].slice(0, 4);
        cachedGroqModels = { models: ordered, expiresAt: Date.now() + GROQ_CACHE_TTL_MS };
        return ordered;
      }
    }
  } catch {
    // Fallback silencioso para lista estática
  }

  return [...GROQ_DEFAULT_MODELS];
}
