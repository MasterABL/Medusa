import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

type ProviderId = 'gemini' | 'openai' | 'groq' | 'openrouter';

interface IaAttachment {
  name: string;
  mimeType: string;
  base64: string;
}

interface IaRequestBody {
  prompt?: string;
  system?: string;
  provider?: ProviderId | 'auto';
  context?: string;
  attachments?: IaAttachment[];
}

function getKeys() {
  return {
    gemini: (process.env.GEMINI_API_KEY || process.env.Gemini_API_Key || '').trim(),
    openai: (process.env.OPENAI_API_KEY || process.env.OpenAI_api_key || '').trim(),
    groqOrGrok: (process.env.GROQ_API_KEY || process.env.GROK_API_KEY || '').trim(),
    openrouter: (process.env.OPENROUTER_API_KEY || '').trim(),
  };
}

async function callGemini(
  apiKey: string,
  system: string,
  prompt: string,
  attachments?: IaAttachment[],
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const parts: Array<Record<string, unknown>> = [{ text: prompt }];
  if (Array.isArray(attachments)) {
    for (const att of attachments.slice(0, 4)) {
      if (att?.base64 && att?.mimeType) {
        parts.push({
          inline_data: {
            mime_type: att.mimeType,
            data: att.base64,
          },
        });
      }
    }
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: system ? { parts: [{ text: system }] } : undefined,
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0.4, maxOutputTokens: 1600 },
    }),
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Gemini empty response');
  return String(text).trim();
}

async function callOpenAICompatible(
  endpoint: string,
  apiKey: string,
  model: string,
  system: string,
  prompt: string,
  extraHeaders?: Record<string, string>,
): Promise<string> {
  const messages = [
    ...(system ? [{ role: 'system', content: system }] : []),
    { role: 'user', content: prompt },
  ];
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...(extraHeaders || {}),
    },
    body: JSON.stringify({ model, messages, temperature: 0.4, max_tokens: 1200 }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`${model} HTTP ${res.status}`);
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error(`${model} empty response`);
  return String(text).trim();
}

export async function GET() {
  const keys = getKeys();
  return NextResponse.json({
    ok: true,
    providers: {
      gemini: Boolean(keys.gemini),
      openai: Boolean(keys.openai),
      groq: Boolean(keys.groqOrGrok),
      openrouter: Boolean(keys.openrouter),
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as IaRequestBody;
    const prompt = (body.prompt || '').trim();
    if (!prompt) {
      return NextResponse.json({ ok: false, error: 'Prompt obrigatório' }, { status: 400 });
    }
    const system =
      (body.system || '').trim() ||
      'Você é o Conselho IA do Medusa (assistente pessoal do Abimael em Jundiaí-SP). Responda em português do Brasil, de forma direta, prática e sem inventar dados.';
    const fullPrompt = body.context ? `Contexto atual:\n${body.context}\n\nPedido:\n${prompt}` : prompt;

    const keys = getKeys();
    const order: ProviderId[] =
      body.provider && body.provider !== 'auto'
        ? [body.provider, ...(['gemini', 'groq', 'openai', 'openrouter'] as ProviderId[]).filter((p) => p !== body.provider)]
        : ['gemini', 'groq', 'openai', 'openrouter'];

    const errors: string[] = [];

    for (const provider of order) {
      try {
        if (provider === 'gemini' && keys.gemini) {
          const text = await callGemini(keys.gemini, system, fullPrompt, body.attachments);
          return NextResponse.json({ ok: true, provider: 'gemini', model: 'gemini-2.5-flash', text });
        }
        if (provider === 'groq' && keys.groqOrGrok) {
          const isXai = keys.groqOrGrok.startsWith('xai-');
          const endpoint = isXai
            ? 'https://api.x.ai/v1/chat/completions'
            : 'https://api.groq.com/openai/v1/chat/completions';
          const model = isXai ? 'grok-2-latest' : 'llama-3.3-70b-versatile';
          const text = await callOpenAICompatible(endpoint, keys.groqOrGrok, model, system, fullPrompt);
          return NextResponse.json({ ok: true, provider: isXai ? 'xai' : 'groq', model, text });
        }
        if (provider === 'openai' && keys.openai) {
          const text = await callOpenAICompatible(
            'https://api.openai.com/v1/chat/completions',
            keys.openai,
            'gpt-4o-mini',
            system,
            fullPrompt,
          );
          return NextResponse.json({ ok: true, provider: 'openai', model: 'gpt-4o-mini', text });
        }
        if (provider === 'openrouter' && keys.openrouter) {
          const text = await callOpenAICompatible(
            'https://openrouter.ai/api/v1/chat/completions',
            keys.openrouter,
            'meta-llama/llama-3.3-70b-instruct:free',
            system,
            fullPrompt,
            { 'HTTP-Referer': 'https://medusa-livid-iota.vercel.app', 'X-Title': 'Medusa Life OS' },
          );
          return NextResponse.json({ ok: true, provider: 'openrouter', model: 'llama-3.3-70b:free', text });
        }
      } catch (err) {
        errors.push(`${provider}: ${err instanceof Error ? err.message : 'erro'}`);
      }
    }

    return NextResponse.json(
      { ok: false, error: 'Nenhum provedor de IA disponível ou todos falharam.', details: errors },
      { status: 503 },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro interno em /api/ia' },
      { status: 500 },
    );
  }
}
