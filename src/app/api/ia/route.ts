import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

type ProviderId = 'openrouter' | 'gemini' | 'groq' | 'openai';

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

const DEFAULT_GAS_URL =
  'https://script.google.com/macros/s/AKfycbzQObom33aUy71Xf-klh7MzKS-NZdFpwaI1U4tlreqp5AsASj2mFvObPMQXUJ61thqu/exec';

function getKeys() {
  return {
    gemini: (process.env.GEMINI_API_KEY || process.env.Gemini_API_Key || '').trim(),
    openai: (process.env.OPENAI_API_KEY || process.env.OpenAI_api_key || '').trim(),
    groqOrGrok: (process.env.GROQ_API_KEY || process.env.GROK_API_KEY || '').trim(),
    openrouter: (process.env.OPENROUTER_API_KEY || '').trim(),
    gasUrl: (process.env.IAHUB_GAS_URL || DEFAULT_GAS_URL).trim(),
    bridgeSecret: (process.env.IAHUB_BRIDGE_SECRET || '').trim(),
  };
}

async function callGemini(
  apiKey: string,
  system: string,
  prompt: string,
  attachments?: IaAttachment[],
): Promise<{ text: string; model: string }> {
  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  let lastErr = 'Gemini erro';
  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const parts: Array<Record<string, unknown>> = [{ text: prompt }];
    if (Array.isArray(attachments)) {
      for (const att of attachments.slice(0, 4)) {
        if (att?.base64 && att?.mimeType) {
          parts.push({ inline_data: { mime_type: att.mimeType, data: att.base64 } });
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
      signal: AbortSignal.timeout(22000),
    });
    if (res.ok) {
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return { text: String(text).trim(), model };
    } else {
      lastErr = `Gemini ${model} HTTP ${res.status}`;
    }
  }
  throw new Error(lastErr);
}

async function callOpenAICompatible(
  endpoint: string,
  apiKey: string,
  models: string[],
  system: string,
  prompt: string,
  extraHeaders?: Record<string, string>,
  attachments?: IaAttachment[],
): Promise<{ text: string; model: string }> {
  let lastErr = 'Erro OpenAI-compatible';
  for (const model of models) {
    const userContent: unknown =
      attachments && attachments.length > 0 && attachments.some((a) => a.mimeType.startsWith('image/'))
        ? [
            { type: 'text', text: prompt },
            ...attachments
              .filter((a) => a.mimeType.startsWith('image/'))
              .slice(0, 2)
              .map((a) => ({
                type: 'image_url',
                image_url: { url: `data:${a.mimeType};base64,${a.base64}` },
              })),
          ]
        : prompt;

    const messages = [
      ...(system ? [{ role: 'system', content: system }] : []),
      { role: 'user', content: userContent },
    ];
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        ...(extraHeaders || {}),
      },
      body: JSON.stringify({ model, messages, temperature: 0.4, max_tokens: 1400 }),
      signal: AbortSignal.timeout(22000),
    });
    if (res.ok) {
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content;
      if (text) return { text: String(text).trim(), model };
    } else {
      lastErr = `${model} HTTP ${res.status}`;
    }
  }
  throw new Error(lastErr);
}

async function callGasFallback(gasUrl: string, secret: string, prompt: string): Promise<string> {
  if (!gasUrl || !secret) throw new Error('GAS fallback sem credencial');
  const res = await fetch(gasUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      secret,
      action: 'modulo_acao_ia',
      modulo: 'chat',
      acao: 'chat_direto',
      prompt,
    }),
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`GAS HTTP ${res.status}`);
  const data = await res.json();
  const txt = data?.resposta || data?.analise || data?.text;
  if (!txt) throw new Error('GAS resposta vazia');
  return String(txt).trim();
}

export async function GET() {
  const keys = getKeys();
  return NextResponse.json({
    ok: true,
    providers: {
      openrouter: Boolean(keys.openrouter),
      gemini: Boolean(keys.gemini),
      groq: Boolean(keys.groqOrGrok),
      openai: Boolean(keys.openai),
      iahub_cloud: Boolean(keys.gasUrl && keys.bridgeSecret),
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
      'Você é o Conselho IA do Medusa (assistente pessoal do Abimael em Jundiaí-SP). Responda em português do Brasil, de forma direta, prática, reativa e sem inventar dados.';
    const fullPrompt = body.context ? `Contexto atual:\n${body.context}\n\nPedido:\n${prompt}` : prompt;

    const keys = getKeys();
    const defaultOrder: ProviderId[] = body.attachments?.length
      ? ['gemini', 'openrouter', 'openai', 'groq']
      : ['openrouter', 'gemini', 'groq', 'openai'];

    const order: ProviderId[] =
      body.provider && body.provider !== 'auto'
        ? [body.provider, ...defaultOrder.filter((p) => p !== body.provider)]
        : defaultOrder;

    const errors: string[] = [];

    for (const provider of order) {
      try {
        if (provider === 'openrouter' && keys.openrouter) {
          const out = await callOpenAICompatible(
            'https://openrouter.ai/api/v1/chat/completions',
            keys.openrouter,
            ['openrouter/free', 'google/gemma-4-26b-a4b-it:free', 'nvidia/nemotron-3.5-lightning:free'],
            system,
            fullPrompt,
            { 'HTTP-Referer': 'https://medusa-livid-iota.vercel.app', 'X-Title': 'Medusa Life OS' },
            body.attachments,
          );
          return NextResponse.json({ ok: true, provider: 'openrouter', model: out.model, text: out.text });
        }
        if (provider === 'gemini' && keys.gemini) {
          const out = await callGemini(keys.gemini, system, fullPrompt, body.attachments);
          return NextResponse.json({ ok: true, provider: 'gemini', model: out.model, text: out.text });
        }
        if (provider === 'groq' && keys.groqOrGrok) {
          const isXai = keys.groqOrGrok.startsWith('xai-');
          const endpoint = isXai
            ? 'https://api.x.ai/v1/chat/completions'
            : 'https://api.groq.com/openai/v1/chat/completions';
          const models = isXai
            ? ['grok-3-mini', 'grok-2-latest']
            : ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'qwen/qwen3-32b'];
          const out = await callOpenAICompatible(endpoint, keys.groqOrGrok, models, system, fullPrompt);
          return NextResponse.json({ ok: true, provider: isXai ? 'xai' : 'groq', model: out.model, text: out.text });
        }
        if (provider === 'openai' && keys.openai) {
          const out = await callOpenAICompatible(
            'https://api.openai.com/v1/chat/completions',
            keys.openai,
            ['gpt-4o-mini', 'gpt-4.1-mini'],
            system,
            fullPrompt,
            undefined,
            body.attachments,
          );
          return NextResponse.json({ ok: true, provider: 'openai', model: out.model, text: out.text });
        }
      } catch (err) {
        errors.push(`${provider}: ${err instanceof Error ? err.message : 'erro'}`);
      }
    }

    // Última linha de defesa: ponte Google Apps Script (Super Agente 24h)
    try {
      const text = await callGasFallback(keys.gasUrl, keys.bridgeSecret, fullPrompt);
      return NextResponse.json({ ok: true, provider: 'iahub-cloud', model: 'conselho-nuvem', text });
    } catch (err) {
      errors.push(`iahub-cloud: ${err instanceof Error ? err.message : 'erro'}`);
    }

    return NextResponse.json(
      { ok: false, error: 'Nenhum provedor de IA respondeu nesta tentativa.', details: errors },
      { status: 503 },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro interno em /api/ia' },
      { status: 500 },
    );
  }
}
