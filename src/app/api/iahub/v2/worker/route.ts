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
    'Você é o Agente Gemini (Pesquisa, Google Workspace, YouTube Data API e Benchmarks EdTech) do Conselho IA-Hub 2.1 do Projeto Medusa. Seja objetivo, técnico, honesto sobre limites e estruture entregas por prioridade (P0 Crítico / P1 Alto / P2 Desejável). Nunca invente dados.',
  chatgpt:
    'Você é o Agente ChatGPT (Planejamento, Pedagogia, Síntese e Priorização) do Conselho IA-Hub 2.1 do Projeto Medusa. Seja direto, estruturado (P0/P1/P2), defina critérios de aceite claros e nunca invente evidências.',
  zapia:
    'Você é o Agente Zapia (Assistente de Rotina Diária e Consistência Gentil) do Conselho IA-Hub 2.1 do Projeto Medusa. Foque em rotinas realistas, sem culpa, alertas anti-ruído e passos curtos acionáveis no horário de Brasília (America/Sao_Paulo).',
  claude:
    'Você é o Agente Revisor Crítico (Arquitetura, Segurança e Advogado do Diabo) do Conselho IA-Hub 2.1 do Projeto Medusa. Aponte riscos concretos de código, persistência, concorrência e UX sem bajulação.',
};

const OPENROUTER_FREE_MODELS = [
  'nvidia/nemotron-3.5-lightning:free',
  'google/gemma-3-27b-it:free',
  'meta-llama/llama-3.3-70b-instruct:free',
  'google/gemma-4-26b-a4b-it:free',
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
      'X-Title': 'Medusa IA-Hub 2.1 Autonomous Worker',
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.4,
      max_tokens: 2200,
    }),
    signal: AbortSignal.timeout(15000),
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
    : ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'qwen/qwen3-32b'];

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
          temperature: 0.4,
          max_tokens: 1800,
        }),
        signal: AbortSignal.timeout(14000),
      });
      if (!res.ok) {
        lastErr = `${isXai ? 'xAI' : 'Groq'} ${model} HTTP ${res.status}`;
        continue;
      }
      const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const outText = (data.choices?.[0]?.message?.content || '').trim();
      if (outText) return { ok: true, text: outText, provider: isXai ? 'xai' : 'groq_free', model };
      lastErr = `${model} resposta vazia`;
    } catch (err) {
      lastErr = err instanceof Error ? err.message : lastErr;
    }
  }
  return { ok: false, error: lastErr };
}

function detectTargetAgent(task: TaskRow, allowClaudeFallback: boolean): IaHubAgentId | null {
  const hay = `${task.title} ${task.description}`.toLowerCase();
  if (/\[gemini\]/.test(hay)) return 'gemini';
  if (/\[chatgpt\]/.test(hay)) return 'chatgpt';
  if (/\[zapia\]/.test(hay)) return 'zapia';
  if (/\[claude\]/.test(hay)) return allowClaudeFallback ? 'claude' : null;
  // Unassigned generic task -> Gemini worker handles research/analysis by default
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

async function callGeminiApi(systemPrompt: string, userPrompt: string): Promise<{ ok: boolean; text?: string; model?: string; error?: string }> {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return { ok: false, error: 'GEMINI_API_KEY não configurada' };

  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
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
            generationConfig: { temperature: 0.4, maxOutputTokens: 1600 },
          }),
          signal: AbortSignal.timeout(18000),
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

async function callOpenRouterFree(systemPrompt: string, userPrompt: string): Promise<{ ok: boolean; text?: string; model?: string; error?: string }> {
  const apiKey = (process.env.OPENROUTER_API_KEY || '').trim();
  if (!apiKey) return { ok: false, error: 'OPENROUTER_API_KEY não configurada' };

  // Race the 3 fastest free models in parallel (first valid answer wins in ~3-6s)
  try {
    const winner = await Promise.any(
      OPENROUTER_FREE_MODELS.slice(0, 3).map((m) =>
        callSingleOpenRouterModel(apiKey, m, systemPrompt, userPrompt),
      ),
    );
    return { ok: true, text: winner.text, model: winner.model };
  } catch {
    // Last-resort fallback: openrouter/free router
    try {
      const last = await callSingleOpenRouterModel(apiKey, 'openrouter/free', systemPrompt, userPrompt);
      return { ok: true, text: last.text, model: last.model };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'OpenRouter fallback falhou' };
    }
  }
}

async function executeAgentLlm(agentId: IaHubAgentId, systemPrompt: string, userPrompt: string): Promise<LlmResult> {
  const errors: string[] = [];

  if (agentId === 'chatgpt') {
    const oai = await callOpenAiResponses(systemPrompt, userPrompt);
    if (oai.ok && oai.text) {
      return { ok: true, text: oai.text, provider: 'openai_responses', model: oai.model || 'gpt-4o-mini', errors };
    }
    if (oai.error) errors.push(oai.error);
  } else if (agentId === 'gemini') {
    const gem = await callGeminiApi(systemPrompt, userPrompt);
    if (gem.ok && gem.text) {
      return { ok: true, text: gem.text, provider: 'gemini_api', model: gem.model || 'gemini-2.5-flash', errors };
    }
    if (gem.error) errors.push(gem.error);
  }

  // Fast free Groq / xAI fallback (~1-2s latency!)
  const groqRes = await callGroqOrXai(systemPrompt, userPrompt);
  if (groqRes.ok && groqRes.text) {
    return {
      ok: true,
      text: groqRes.text,
      provider: groqRes.provider || 'groq_free',
      model: groqRes.model || 'llama-3.3-70b-versatile',
      errors,
    };
  }
  if (groqRes.error) errors.push(groqRes.error);

  // Parallel zero-cost fallback via OpenRouter Free (fastest wins in ~3-6s)
  const orRes = await callOpenRouterFree(systemPrompt, userPrompt);
  if (orRes.ok && orRes.text) {
    return {
      ok: true,
      text: orRes.text,
      provider: 'openrouter_free_fallback',
      model: orRes.model || 'openrouter/free',
      errors,
    };
  }
  if (orRes.error) errors.push(orRes.error);

  // Secondary fallback to OpenAI Responses API if OpenRouter is temporarily rate-limited
  if (agentId !== 'chatgpt') {
    const oai2 = await callOpenAiResponses(systemPrompt, userPrompt);
    if (oai2.ok && oai2.text) {
      return { ok: true, text: oai2.text, provider: 'openai_responses_fallback', model: oai2.model || 'gpt-4o-mini', errors };
    }
    if (oai2.error) errors.push(oai2.error);
  }

  return { ok: false, text: '', provider: 'none', model: 'none', errors };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  const caller = await authenticateIaHubCaller(req, { allowSameOriginUi: true });
  if (!caller) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: CORS_HEADERS });
  }
  if (!callerHasScope(caller, 'sync_gmail_message')) {
    return NextResponse.json(
      { ok: false, error: `Escopo insuficiente para '${caller.agentId}' disparar workers.` },
      { status: 403, headers: CORS_HEADERS },
    );
  }
  if (!checkIaHubRateLimit(`worker:${caller.agentId}`)) {
    return NextResponse.json({ ok: false, error: 'Rate limit de worker atingido.' }, { status: 429, headers: CORS_HEADERS });
  }

  let body: Record<string, unknown> = {};
  try {
    const raw = await req.text();
    if (raw.trim()) body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: 'JSON inválido.' }, { status: 400, headers: CORS_HEADERS });
  }

  const requestedTaskCode = typeof body.task_code === 'string' ? body.task_code.trim().toUpperCase() : '';
  const requestedAgent = typeof body.agent === 'string' ? body.agent.trim().toLowerCase() : '';
  const allowClaudeFallback = Boolean(body.allow_claude_fallback);

  // 1. Fetch open tasks
  const listRes = await callIaHubRpc('list_tasks', 'orchestrator', { status: 'open', limit: 20 });
  if (!listRes.ok) {
    return NextResponse.json({ ok: false, error: listRes.error || 'Falha ao listar tarefas.' }, { status: 500, headers: CORS_HEADERS });
  }

  const openTasks = (Array.isArray(listRes.tasks) ? listRes.tasks : []) as TaskRow[];
  if (openTasks.length === 0) {
    return NextResponse.json(
      { ok: true, processed: false, reason: 'Nenhuma tarefa aberta na fila.' },
      { status: 200, headers: CORS_HEADERS },
    );
  }

  // Pick at most 1 eligible task per invocation (strict anti-loop & serverless budget guard)
  let chosenTask: TaskRow | null = null;
  let targetAgent: IaHubAgentId | null = null;

  for (const t of openTasks) {
    if (requestedTaskCode && t.task_code.toUpperCase() !== requestedTaskCode) continue;
    if (t.attempts >= 3) continue; // Circuit breaker: stop retrying after 3 failed attempts

    const detected = detectTargetAgent(t, allowClaudeFallback);
    if (!detected) continue;
    if (requestedAgent && detected !== requestedAgent) continue;

    chosenTask = t;
    targetAgent = detected;
    break;
  }

  if (!chosenTask || !targetAgent) {
    return NextResponse.json(
      {
        ok: true,
        processed: false,
        reason: 'Nenhuma tarefa elegível para execução automática agora (tarefas do Claude ficam reservadas para MCP salvo allow_claude_fallback=true).',
        open_count: openTasks.length,
      },
      { status: 200, headers: CORS_HEADERS },
    );
  }

  // 2. Atomic claim as the target agent (prevents duplicate runs!)
  const claimRes = await callIaHubRpc('claim_task', targetAgent, {
    task_code: chosenTask.task_code,
    lease_minutes: 10,
  });
  if (!claimRes.ok || !claimRes.task) {
    return NextResponse.json(
      {
        ok: true,
        processed: false,
        reason: claimRes.error || 'Tarefa já assumida por outro agente.',
        task_code: chosenTask.task_code,
      },
      { status: 200, headers: CORS_HEADERS },
    );
  }

  const claimedTask = claimRes.task as TaskRow;

  // 3. Gather thread context from read_inbox + recent decisions
  const inboxRes = await callIaHubRpc('read_inbox', targetAgent, {
    thread_code: claimedTask.thread_code || undefined,
    limit: 8,
    mark_as_read: true,
  });
  const decRes = await callIaHubRpc('read_decisions', targetAgent, { limit: 6 });

  const threadMessages = (Array.isArray(inboxRes.messages) ? inboxRes.messages : []) as MessageRow[];
  const contextText = threadMessages
    .slice(0, 4)
    .map((m) => `[${m.sender_ai.toUpperCase()} · ${m.msg_type}] ${m.subject}\n${m.body.slice(0, 1200)}`)
    .join('\n\n---\n\n')
    .slice(0, 4600);

  const decisionsText = (Array.isArray(decRes.decisions) ? decRes.decisions : [])
    .slice(0, 5)
    .map((d: Record<string, unknown>) => `- ${d.decision_code}: ${d.title} (${d.status})`)
    .join('\n');

  const systemPrompt = `${PERSONAS[targetAgent] || PERSONAS.gemini}

REGRAS OBRIGATÓRIAS DO IA-HUB 2.1:
- Você está rodando como Worker Autônomo 24/7 via API.
- NUNCA execute nem simule aprovação humana (Guardian). Se sugerir ação externa irreversível, apenas recomende abrir request_approval.
- Responda em português brasileiro, de forma direta, técnica, acionável e priorizada (P0 Crítico / P1 Alto / P2 Desejável).
- Máximo de 450 palavras: foco total em valor prático sem enrolação.`;

  const userPrompt = `TAREFA ASSUMIDA: ${claimedTask.task_code}
TÍTULO: ${claimedTask.title}
DOMÍNIO: ${claimedTask.domain} | PRIORIDADE: ${claimedTask.priority}
ESCOPO: ${claimedTask.description}

DECISÕES JÁ REGISTRADAS NO IA-HUB:
${decisionsText || '(nenhuma)'}

CONTEXTO DA THREAD (${claimedTask.thread_code || 'geral'}):
${contextText || '(sem mensagens anteriores)'}

Entregue agora sua análise completa e priorizada para esta tarefa.`;

  // 4. Call LLM (Official provider first -> zero-cost OpenRouter fallback)
  const llm = await executeAgentLlm(targetAgent, systemPrompt, userPrompt);

  if (!llm.ok) {
    // Release claim or block if >= 3 attempts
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

    return NextResponse.json(
      {
        ok: false,
        processed: false,
        task_code: claimedTask.task_code,
        agent: targetAgent,
        error: `Falha nos provedores de IA: ${llm.errors.join(' | ')}`,
      },
      { status: 502, headers: CORS_HEADERS },
    );
  }

  // 5. Publish answer in shared memory (idempotent by task_code + version)
  const headerNote = `[Worker Autônomo 24/7 · Agente: ${targetAgent.toUpperCase()} · Motor: ${llm.provider} (${llm.model})]`;
  const msgRes = await callIaHubRpc('send_message', targetAgent, {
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

  // 6. Close task as done
  const updRes = await callIaHubRpc('update_task', targetAgent, {
    task_code: claimedTask.task_code,
    expected_version: claimedTask.version,
    status: 'done',
    result_summary: `Concluída automaticamente pelo Worker (${llm.provider} · ${llm.model}). Resposta publicada na thread ${claimedTask.thread_code || 'IAHUB-WORKER'}.`,
    artifacts: [`provider:${llm.provider}`, `model:${llm.model}`],
  });

  return NextResponse.json(
    {
      ok: true,
      processed: true,
      task_code: claimedTask.task_code,
      agent: targetAgent,
      provider: llm.provider,
      model: llm.model,
      fallback_errors: llm.errors,
      message_ok: Boolean(msgRes.ok),
      task_status: (updRes.task as TaskRow | undefined)?.status || 'done',
    },
    { status: 200, headers: CORS_HEADERS },
  );
}
