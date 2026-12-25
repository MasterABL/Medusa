import { NextRequest, NextResponse } from 'next/server';
import {
  authenticateIaHubCaller,
  callerHasScope,
  callIaHubRpc,
  checkIaHubRateLimit,
  CORS_HEADERS,
  type IaHubAgentId,
} from '@/lib/iaHubV2';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

interface TaskRow {
  id: string;
  task_code: string;
  title: string;
  description: string;
  domain: string;
  priority: string;
  status: string;
  assigned_to: string | null;
  thread_code: string | null;
  attempts: number;
  version: number;
}

interface MessageRow {
  id: string;
  thread_code: string;
  sender_ai: string;
  msg_type: string;
  subject: string;
  body: string;
  created_at: string;
}

interface LlmResult {
  ok: boolean;
  text: string;
  provider: string;
  model: string;
  errors: string[];
}

const PERSONAS: Record<string, string> = {
  gemini:
    'Você é o Agente Gemini (Pesquisa, Ecossistema Google/Android/Health Connect e Inovação de Produto) do Conselho IA-Hub 2.1 do Projeto Medusa. Seja visionário, concreto, técnico na medida certa e organize por P0 Crítico / P1 Alto Impacto / P2 Futuro. Nunca invente dados.',
  chatgpt:
    'Você é o Agente ChatGPT (Arquitetura de Produto, Experiência do Usuário, Fluxos Diários e Priorização) do Conselho IA-Hub 2.1 do Projeto Medusa. Pense como diretor de produto de elite, com ideias práticas e critérios de aceite claros. Nunca invente evidências.',
  zapia:
    'Você é o Agente Zapia (Rotina Real do Abimael, Psicologia do Hábito e Consistência Gentil) do Conselho IA-Hub 2.1 do Projeto Medusa. Foque no que o Abimael REALMENTE vai usar todo dia entre casa, ônibus, trabalho na TOPPAN e faculdade, sem sobrecarga nem culpa.',
  claude:
    'Você é o Agente Revisor Crítico (Segurança, Privacidade, Viabilidade Real e Advogado do Diabo) do Conselho IA-Hub 2.1 do Projeto Medusa. Corte ideias frágeis ou mirabolantes, aponte riscos reais (Android/HyperOS, Windows, privacidade, bateria) e proponha a alternativa mais sólida.',
};

const OPENROUTER_FREE_MODELS = [
  'meta-llama/llama-3.3-70b-instruct:free',
  'deepseek/deepseek-r1:free',
  'google/gemma-3-27b-it:free',
  'nvidia/nemotron-3.5-lightning:free',
  'openrouter/free',
];

async function callSingleOpenRouterModel(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
): Promise<{ text: string; model: string }> {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://medusa-livid-iota.vercel.app',
      'X-Title': 'Medusa IA-Hub 2.1 Autonomous Council',
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.45,
      max_tokens: 1800,
    }),
    signal: AbortSignal.timeout(24000),
  });
  if (!res.ok) {
    throw new Error(`OpenRouter ${model} HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string; reasoning?: string } }>;
  };
  const outText = (data.choices?.[0]?.message?.content || '').trim();
  if (!outText) throw new Error(`OpenRouter ${model} vazio`);
  return { text: outText, model };
}

async function callGroqOrXai(
  systemPrompt: string,
  userPrompt: string,
): Promise<{ ok: boolean; text?: string; provider?: string; model?: string; error?: string }> {
  const apiKey = (process.env.GROQ_API_KEY || process.env.GROK_API_KEY || '').trim();
  if (!apiKey) return { ok: false, error: 'GROQ/GROK_API_KEY não configurada' };

  const isXai = apiKey.startsWith('xai-');
  const endpoint = isXai
    ? 'https://api.x.ai/v1/chat/completions'
    : 'https://api.groq.com/openai/v1/chat/completions';
  const models = isXai
    ? ['grok-3-mini', 'grok-2-latest']
    : ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];

  let lastErr = 'Groq/xAI falhou';
  for (const model of models) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.45,
          max_tokens: 1800,
        }),
        signal: AbortSignal.timeout(16000),
      });
      if (!res.ok) {
        lastErr = `${isXai ? 'xAI' : 'Groq'} ${model} HTTP ${res.status}`;
        continue;
      }
      const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const outText = (data.choices?.[0]?.message?.content || '').trim();
      if (outText) return { ok: true, text: outText, provider: isXai ? 'xai' : 'groq', model };
      lastErr = `${model} resposta vazia`;
    } catch (err) {
      lastErr = err instanceof Error ? err.message : lastErr;
    }
  }
  return { ok: false, error: lastErr };
}

function detectTargetAgent(task: TaskRow, allowClaudeFallback: boolean): IaHubAgentId | null {
  const assigned = String(task.assigned_to || '').trim().toLowerCase();
  if (assigned === 'gemini' || assigned === 'chatgpt' || assigned === 'zapia') return assigned;
  if (assigned === 'claude') return allowClaudeFallback ? 'claude' : null;

  const hay = `${task.title} ${task.description}`.toLowerCase();
  if (/\[gemini\]/.test(hay)) return 'gemini';
  if (/\[chatgpt\]/.test(hay)) return 'chatgpt';
  if (/\[zapia\]/.test(hay)) return 'zapia';
  if (/\[claude\]/.test(hay)) return allowClaudeFallback ? 'claude' : null;
  return 'gemini';
}

async function callOpenAiResponses(systemPrompt: string, userPrompt: string): Promise<{ ok: boolean; text?: string; model?: string; error?: string }> {
  const apiKey = (process.env.OpenAI_api_key || process.env.OPENAI_API_KEY || '').trim();
  if (!apiKey) return { ok: false, error: 'OpenAI_api_key não configurada' };

  const model = 'gpt-4o-mini';
  try {
    const res = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        instructions: systemPrompt,
        input: userPrompt,
        max_output_tokens: 1400,
      }),
      signal: AbortSignal.timeout(22000),
    });

    const textRaw = await res.text();
    if (!res.ok) {
      return { ok: false, error: `OpenAI Responses HTTP ${res.status}: ${textRaw.slice(0, 120)}` };
    }
    const data = JSON.parse(textRaw) as {
      output_text?: string;
      output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
    };
    const outText =
      (typeof data.output_text === 'string' && data.output_text.trim()) ||
      (Array.isArray(data.output)
        ? data.output
            .flatMap((o) => o.content || [])
            .map((c) => c.text || '')
            .join('\n')
            .trim()
        : '');

    if (!outText) return { ok: false, error: 'OpenAI retornou resposta vazia' };
    return { ok: true, text: outText, model };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Erro OpenAI Responses API' };
  }
}

async function callGeminiApi(
  systemPrompt: string,
  userPrompt: string,
  preferredModel?: string,
): Promise<{ ok: boolean; text?: string; model?: string; error?: string }> {
  const apiKey = (process.env.GEMIENI_API_KEY || process.env.GEMINI_API_KEY || process.env.Gemini_API_Key || '').trim();
  if (!apiKey) return { ok: false, error: 'GEMINI_API_KEY não configurada' };

  const models = Array.from(
    new Set([preferredModel, 'gemini-2.5-flash', 'gemini-flash-latest', 'gemini-3.5-flash-lite'].filter(Boolean) as string[]),
  );
  let lastErr = 'Gemini falhou';
  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: { temperature: 0.45, maxOutputTokens: 1600 },
          }),
          signal: AbortSignal.timeout(20000),
        },
      );
      if (!res.ok) {
        lastErr = `Gemini ${model} HTTP ${res.status}`;
        continue;
      }
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const outText = data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n').trim() || '';
      if (outText) return { ok: true, text: outText, model };
      lastErr = `Gemini ${model} resposta vazia`;
    } catch (err) {
      lastErr = err instanceof Error ? err.message : `Erro Gemini ${model}`;
    }
  }
  return { ok: false, error: lastErr };
}

async function callOpenRouterForModels(
  models: string[],
  systemPrompt: string,
  userPrompt: string,
): Promise<{ ok: boolean; text?: string; model?: string; error?: string }> {
  const apiKey = (process.env.OPENROUTER_API_KEY || '').trim();
  if (!apiKey) return { ok: false, error: 'OPENROUTER_API_KEY não configurada' };

  let lastErr = 'OpenRouter falhou';
  for (const model of models) {
    try {
      const winner = await callSingleOpenRouterModel(apiKey, model, systemPrompt, userPrompt);
      return { ok: true, text: winner.text, model: winner.model };
    } catch (err) {
      lastErr = err instanceof Error ? err.message : lastErr;
    }
  }
  return { ok: false, error: lastErr };
}

/**
 * Roteamento Multi-Modelo Independente Real:
 * Cada agente usa uma família diferente de modelo para dar opiniões genuinamente distintas:
 * - gemini  -> Google AI Studio (gemini-2.5-flash)
 * - chatgpt -> OpenRouter (Llama 3.3 70B / Qwen / Nemotron) -> OpenAI GPT-4o-mini -> Gemini
 * - zapia   -> Groq / xAI (Llama 3.3 70B Versatile / Grok) -> OpenRouter Gemma -> Gemini
 * - claude  -> OpenRouter (DeepSeek R1 / DeepSeek V3 / Gemma 3 27B) -> Gemini
 */
async function executeAgentLlm(agentId: IaHubAgentId, systemPrompt: string, userPrompt: string): Promise<LlmResult> {
  const errors: string[] = [];

  if (agentId === 'gemini') {
    const gemModel = (process.env.IAHUB_MODEL_GEMINI || '').trim() || undefined;
    const gem = await callGeminiApi(systemPrompt, userPrompt, gemModel);
    if (gem.ok && gem.text) {
      return { ok: true, text: gem.text, provider: 'google_ai_studio', model: gem.model || 'gemini-2.5-flash', errors };
    }
    if (gem.error) errors.push(gem.error);

    const orRes = await callOpenRouterForModels(
      ['google/gemma-3-27b-it:free', ...OPENROUTER_FREE_MODELS],
      systemPrompt,
      userPrompt,
    );
    if (orRes.ok && orRes.text) {
      return { ok: true, text: orRes.text, provider: 'openrouter', model: orRes.model || 'openrouter/free', errors };
    }
    if (orRes.error) errors.push(orRes.error);
    return { ok: false, text: '', provider: 'none', model: 'none', errors };
  }

  if (agentId === 'chatgpt') {
    const envModel = (process.env.IAHUB_MODEL_CHATGPT || '').trim();
    const orModels = Array.from(
      new Set([
        envModel,
        'meta-llama/llama-3.3-70b-instruct:free',
        'qwen/qwen3-235b-a22b:free',
        'nvidia/nemotron-3.5-lightning:free',
        'openrouter/free',
      ].filter(Boolean)),
    );
    const orRes = await callOpenRouterForModels(orModels, systemPrompt, userPrompt);
    if (orRes.ok && orRes.text) {
      return { ok: true, text: orRes.text, provider: 'openrouter', model: orRes.model || orModels[0], errors };
    }
    if (orRes.error) errors.push(orRes.error);

    const oai = await callOpenAiResponses(systemPrompt, userPrompt);
    if (oai.ok && oai.text) {
      return { ok: true, text: oai.text, provider: 'openai_responses', model: oai.model || 'gpt-4o-mini', errors };
    }
    if (oai.error) errors.push(oai.error);
  }

  if (agentId === 'zapia') {
    const gx = await callGroqOrXai(systemPrompt, userPrompt);
    if (gx.ok && gx.text) {
      return { ok: true, text: gx.text, provider: gx.provider || 'groq', model: gx.model || 'llama', errors };
    }
    if (gx.error) errors.push(gx.error);

    const envModel = (process.env.IAHUB_MODEL_ZAPIA || '').trim();
    const orModels = Array.from(
      new Set([envModel, 'google/gemma-3-27b-it:free', 'nvidia/nemotron-3.5-lightning:free', 'openrouter/free'].filter(Boolean)),
    );
    const orRes = await callOpenRouterForModels(orModels, systemPrompt, userPrompt);
    if (orRes.ok && orRes.text) {
      return { ok: true, text: orRes.text, provider: 'openrouter', model: orRes.model || orModels[0], errors };
    }
    if (orRes.error) errors.push(orRes.error);
  }

  if (agentId === 'claude') {
    const envModel = (process.env.IAHUB_MODEL_CLAUDE || '').trim();
    const orModels = Array.from(
      new Set([
        envModel,
        'deepseek/deepseek-r1:free',
        'deepseek/deepseek-chat-v3-0324:free',
        'google/gemma-3-27b-it:free',
        'openrouter/free',
      ].filter(Boolean)),
    );
    const orRes = await callOpenRouterForModels(orModels, systemPrompt, userPrompt);
    if (orRes.ok && orRes.text) {
      return { ok: true, text: orRes.text, provider: 'openrouter', model: orRes.model || orModels[0], errors };
    }
    if (orRes.error) errors.push(orRes.error);
  }

  // Fallback final seguro: Google AI Studio (sempre honesto no cabeçalho)
  const gem = await callGeminiApi(systemPrompt, userPrompt);
  if (gem.ok && gem.text) {
    return { ok: true, text: gem.text, provider: 'google_ai_studio_fallback', model: gem.model || 'gemini-2.5-flash', errors };
  }
  if (gem.error) errors.push(gem.error);

  return { ok: false, text: '', provider: 'none', model: 'none', errors };
}

async function processSingleTask(
  chosenTask: TaskRow,
  targetAgent: IaHubAgentId,
): Promise<{
  ok: boolean;
  processed: boolean;
  task_code: string;
  agent: IaHubAgentId;
  provider?: string;
  model?: string;
  text?: string;
  error?: string;
  reason?: string;
}> {
  const claimRes = await callIaHubRpc('claim_task', targetAgent, {
    task_code: chosenTask.task_code,
    lease_minutes: 10,
  });
  if (!claimRes.ok || !claimRes.task) {
    return {
      ok: true,
      processed: false,
      task_code: chosenTask.task_code,
      agent: targetAgent,
      reason: claimRes.error || 'Tarefa já assumida por outro agente.',
    };
  }

  const claimedTask = claimRes.task as TaskRow;

  const [inboxRes, decRes] = await Promise.all([
    callIaHubRpc('read_inbox', targetAgent, {
      thread_code: claimedTask.thread_code || undefined,
      limit: 8,
      mark_as_read: true,
    }),
    callIaHubRpc('read_decisions', targetAgent, { limit: 6 }),
  ]);

  const threadMessages = (Array.isArray(inboxRes.messages) ? inboxRes.messages : []) as MessageRow[];
  const contextText = threadMessages
    .slice(0, 4)
    .map((m) => `[${m.sender_ai.toUpperCase()} · ${m.msg_type}] ${m.subject}\n${m.body.slice(0, 1200)}`)
    .join('\n\n---\n\n')
    .slice(0, 3500);

  const decisionsText = (Array.isArray(decRes.decisions) ? decRes.decisions : [])
    .slice(0, 5)
    .map((d: Record<string, unknown>) => `- ${d.decision_code}: ${d.title} (${d.status})`)
    .join('\n');

  const systemPrompt = `${PERSONAS[targetAgent] || PERSONAS.gemini}

REGRAS OBRIGATÓRIAS DO IA-HUB 2.1:
- Você está rodando como agente autônomo do Conselho Medusa.
- Fale em português natural do Brasil, direto ao ponto, sem enrolação corporativa.
- NUNCA execute nem simule aprovação humana (Guardian).
- Estruture sua resposta com ideias concretas de impacto real (Antes vs. Depois) e priorize (P0 / P1 / P2).
- Máximo de 450 palavras: densidade máxima de valor prático.`;

  const userPrompt = `TAREFA ASSUMIDA: ${claimedTask.task_code}
TÍTULO: ${claimedTask.title}
DOMÍNIO: ${claimedTask.domain} | PRIORIDADE: ${claimedTask.priority}
ESCOPO: ${claimedTask.description}

DECISÕES JÁ REGISTRADAS NO IA-HUB:
${decisionsText || '(nenhuma)'}

CONTEXTO DA THREAD (${claimedTask.thread_code || 'geral'}):
${contextText || '(sem mensagens anteriores)'}

Entregue agora sua análise original e acionável para esta tarefa.`;

  const llm = await executeAgentLlm(targetAgent, systemPrompt, userPrompt);

  if (!llm.ok) {
    await callIaHubRpc('update_task', targetAgent, {
      task_code: claimedTask.task_code,
      expected_version: claimedTask.version,
      ...(claimedTask.attempts >= 3
        ? {
            status: 'blocked',
            result_summary: `Worker falhou após ${claimedTask.attempts} tentativas: ${llm.errors.join(' | ').slice(0, 240)}`,
          }
        : {
            release_claim: true,
            result_summary: `Tentativa ${claimedTask.attempts} falhou (${llm.errors.join(' | ').slice(0, 180)}). Devolvida à fila.`,
          }),
    });

    return {
      ok: false,
      processed: false,
      task_code: claimedTask.task_code,
      agent: targetAgent,
      error: `Falha nos provedores de IA: ${llm.errors.join(' | ')}`,
    };
  }

  const headerNote = `[Conselho Autônomo · Agente: ${targetAgent.toUpperCase()} · Motor real: ${llm.provider} (${llm.model})]`;
  await callIaHubRpc('send_message', targetAgent, {
    thread_code: claimedTask.thread_code || 'IAHUB-WORKER',
    recipients: 'TODAS',
    msg_type: 'WORKER-ENTREGA',
    subject: `[${claimedTask.task_code}] ${claimedTask.title}`,
    body: `${headerNote}\n\n${llm.text}`,
    task_id: claimedTask.id,
    source_channel: 'api_worker',
    external_ref: `worker:${claimedTask.task_code}:v${claimedTask.version}`,
    metadata: {
      provider: llm.provider,
      model: llm.model,
      fallback_errors: llm.errors,
      autonomous_worker: true,
    },
  });

  await callIaHubRpc('update_task', targetAgent, {
    task_code: claimedTask.task_code,
    expected_version: claimedTask.version,
    status: 'done',
    result_summary: `Concluída automaticamente (${llm.provider} · ${llm.model}). Publicada em ${claimedTask.thread_code || 'IAHUB-WORKER'}.`,
    artifacts: [`provider:${llm.provider}`, `model:${llm.model}`],
  });

  return {
    ok: true,
    processed: true,
    task_code: claimedTask.task_code,
    agent: targetAgent,
    provider: llm.provider,
    model: llm.model,
    text: llm.text,
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

/**
 * GET protegido por CRON_SECRET (Vercel Cron e Supabase pg_cron a cada 5 min):
 * Faz early-return barato se não houver tarefa aberta (zero gasto de IA).
 * Se houver tarefas abertas, processa até 4 em paralelo de uma vez!
 */
export async function GET(req: NextRequest) {
  const cronSecret = (process.env.CRON_SECRET || '').trim();
  const authHeader = (req.headers.get('authorization') || '').trim();
  const isCronAuthorized = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  if (!isCronAuthorized) {
    const caller = await authenticateIaHubCaller(req, { allowSameOriginUi: false });
    if (!caller || !callerHasScope(caller, 'sync_gmail_message')) {
      return NextResponse.json({ ok: false, error: 'CRON_SECRET ou token autorizado obrigatório.' }, { status: 401, headers: CORS_HEADERS });
    }
  }

  return runWorkerCycle({ process_all: true, allow_claude_fallback: true });
}

export async function POST(req: NextRequest) {
  const cronSecret = (process.env.CRON_SECRET || '').trim();
  const authHeader = (req.headers.get('authorization') || '').trim();
  const isCronAuthorized = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  if (!isCronAuthorized) {
    const caller = await authenticateIaHubCaller(req, { allowSameOriginUi: true });
    if (!caller) {
      return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: CORS_HEADERS });
    }
    const canTriggerWorker =
      caller.agentId === 'guardian' ||
      caller.agentId === 'orchestrator' ||
      caller.agentId === 'antigravity' ||
      callerHasScope(caller, 'sync_gmail_message');
    if (!canTriggerWorker) {
      return NextResponse.json(
        { ok: false, error: `Escopo insuficiente para '${caller.agentId}' disparar workers.` },
        { status: 403, headers: CORS_HEADERS },
      );
    }
    if (!checkIaHubRateLimit(`worker:${caller.agentId}`)) {
      return NextResponse.json({ ok: false, error: 'Rate limit de worker atingido.' }, { status: 429, headers: CORS_HEADERS });
    }
  }

  let body: Record<string, unknown> = {};
  try {
    const raw = await req.text();
    if (raw.trim()) body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: 'JSON inválido.' }, { status: 400, headers: CORS_HEADERS });
  }

  if (body.action === 'consult_council') {
    return handleConsultCouncilNow(body);
  }

  return runWorkerCycle(body);
}

/**
 * Consulta instantânea em paralelo às 4 IAs do Conselho SEM copiar/colar prompts!
 * Cria o protocolo no IA-Hub, dispara os 4 cérebros em paralelo e devolve todas as respostas salvas.
 */
async function handleConsultCouncilNow(body: Record<string, unknown>) {
  const topic = String(body.topic || '').trim();
  const context = String(body.context || '').trim();
  const domain = String(body.domain || 'produto').trim().slice(0, 40);
  if (!topic) {
    return NextResponse.json({ ok: false, error: 'Escreva o tema ou pergunta para o Conselho.' }, { status: 400, headers: CORS_HEADERS });
  }

  const stamp = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 12);
  const threadCode = String(body.thread_code || `CONSELHO-${stamp}`).trim().toUpperCase().slice(0, 48);

  const requestedAgents = Array.isArray(body.agents)
    ? body.agents.map((a) => String(a).toLowerCase()).filter((a): a is IaHubAgentId => ['gemini', 'chatgpt', 'zapia', 'claude'].includes(a))
    : (['gemini', 'chatgpt', 'zapia', 'claude'] as IaHubAgentId[]);

  const agentsToRun: IaHubAgentId[] = requestedAgents.length > 0 ? requestedAgents : ['gemini', 'chatgpt', 'zapia', 'claude'];

  // 1. Publica a pergunta do Abimael na memória compartilhada do IA-Hub
  await callIaHubRpc('send_message', 'antigravity', {
    thread_code: threadCode,
    recipients: 'TODAS',
    msg_type: 'CONSULTA-CONSELHO',
    subject: topic.slice(0, 140),
    body: context ? `${topic}\n\nContexto:\n${context.slice(0, 3500)}` : topic,
    source_channel: 'medusa_ui',
  });

  // 2. Cria uma tarefa atribuída para cada agente em paralelo
  const roleAngle: Record<string, string> = {
    gemini: 'Foque em inovações práticas, ecossistema Android/Google e ideias fora da caixa.',
    chatgpt: 'Foque em arquitetura de produto, UX, clareza visual e prioridades P0/P1/P2.',
    zapia: 'Foque na rotina real do Abimael (ônibus, TOPPAN, faculdade, descanso) sem sobrecarga.',
    claude: 'Atue como revisor crítico: aponte riscos reais, privacidade e corte ideias frágeis.',
  };

  const createdTasks = await Promise.all(
    agentsToRun.map(async (ag) => {
      const created = await callIaHubRpc('create_task', 'antigravity', {
        title: `[${ag.toUpperCase()}] ${topic.slice(0, 95)}`,
        description: `${topic}\n\nÂngulo obrigatório: ${roleAngle[ag] || ''}${context ? `\n\nContexto adicional:\n${context.slice(0, 2200)}` : ''}`,
        domain,
        priority: 'alta',
        assigned_to: ag,
        thread_code: threadCode,
      });
      return { agent: ag, task: created.task as TaskRow | undefined };
    }),
  );

  // 3. Executa TODOS os agentes em paralelo com Promise.allSettled!
  const results = await Promise.all(
    createdTasks.map(async ({ agent, task }) => {
      if (!task) {
        return { ok: false, processed: false, task_code: '', agent, error: 'Falha ao criar tarefa.' };
      }
      return processSingleTask(task, agent);
    }),
  );

  const succeeded = results.filter((r) => r.ok && r.processed);
  return NextResponse.json(
    {
      ok: succeeded.length > 0,
      thread_code: threadCode,
      processed_count: succeeded.length,
      total_requested: agentsToRun.length,
      results,
    },
    { status: succeeded.length > 0 ? 200 : 502, headers: CORS_HEADERS },
  );
}

async function runWorkerCycle(body: Record<string, unknown>) {
  const requestedTaskCode = typeof body.task_code === 'string' ? body.task_code.trim().toUpperCase() : '';
  const requestedAgent = typeof body.agent === 'string' ? body.agent.trim().toLowerCase() : '';
  const allowClaudeFallback = body.allow_claude_fallback !== false;
  const processAll = Boolean(body.process_all);

  const listRes = await callIaHubRpc('list_tasks', 'orchestrator', { status: 'open', limit: 20 });
  if (!listRes.ok) {
    return NextResponse.json({ ok: false, error: listRes.error || 'Falha ao listar tarefas.' }, { status: 500, headers: CORS_HEADERS });
  }

  const openTasks = (Array.isArray(listRes.tasks) ? listRes.tasks : []) as TaskRow[];
  if (openTasks.length === 0) {
    return NextResponse.json(
      { ok: true, processed: false, processed_count: 0, reason: 'Nenhuma tarefa aberta na fila.' },
      { status: 200, headers: CORS_HEADERS },
    );
  }

  const eligible: Array<{ task: TaskRow; agent: IaHubAgentId }> = [];
  const usedAgents = new Set<IaHubAgentId>();

  for (const t of openTasks) {
    if (requestedTaskCode && t.task_code.toUpperCase() !== requestedTaskCode) continue;
    if (t.attempts >= 3) continue;

    const detected = detectTargetAgent(t, allowClaudeFallback);
    if (!detected) continue;
    if (requestedAgent && detected !== requestedAgent) continue;

    if (processAll) {
      if (usedAgents.has(detected)) continue;
      usedAgents.add(detected);
      eligible.push({ task: t, agent: detected });
      if (eligible.length >= 4) break;
    } else {
      eligible.push({ task: t, agent: detected });
      break;
    }
  }

  if (eligible.length === 0) {
    return NextResponse.json(
      {
        ok: true,
        processed: false,
        processed_count: 0,
        reason: 'Nenhuma tarefa elegível para execução automática agora.',
        open_count: openTasks.length,
      },
      { status: 200, headers: CORS_HEADERS },
    );
  }

  const outcomes = await Promise.all(eligible.map(({ task, agent }) => processSingleTask(task, agent)));
  const firstSuccess = outcomes.find((o) => o.ok && o.processed) || outcomes[0];
  const processedCount = outcomes.filter((o) => o.ok && o.processed).length;

  return NextResponse.json(
    {
      ok: processedCount > 0 || outcomes.every((o) => o.ok),
      processed: processedCount > 0,
      processed_count: processedCount,
      task_code: firstSuccess?.task_code,
      agent: firstSuccess?.agent,
      provider: firstSuccess?.provider,
      model: firstSuccess?.model,
      results: outcomes,
    },
    { status: processedCount > 0 || outcomes.every((o) => o.ok) ? 200 : 502, headers: CORS_HEADERS },
  );
}
