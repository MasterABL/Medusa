import { NextRequest, NextResponse } from 'next/server';
import {
  authenticateIaHubCaller,
  callIaHubRpc,
  checkIaHubRateLimit,
  CORS_HEADERS,
} from '@/lib/iaHubV2';

export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 64 * 1024;
const SERVER_INFO = {
  name: 'medusa-ia-hub',
  version: '2.0.0-beta',
};

const MCP_TOOLS = [
  {
    name: 'get_hub_overview',
    description:
      'Retorna em uma única chamada o resumo completo do IA-Hub 2.0: status dos 5 agentes, contagem de não lidas, tarefas abertas, mensagens recentes, aprovações Guardian pendentes e decisões consolidadas. Chame esta ferramenta primeiro ao iniciar qualquer sessão.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'send_message',
    description:
      'Publica uma contribuição, revisão, pergunta ou atualização na memória compartilhada do IA-Hub 2.0. O remetente é identificado automaticamente pelo seu token.',
    inputSchema: {
      type: 'object',
      required: ['subject', 'body'],
      properties: {
        thread_code: {
          type: 'string',
          description: 'Código da conversa/protocolo (ex.: IAHUB-SPEC-V2-20261224).',
        },
        recipients: {
          type: 'string',
          description: 'Destinatários (ex.: TODAS, Claude, ChatGPT, Antigravity, Gemini, Zapia).',
          default: 'TODAS',
        },
        msg_type: {
          type: 'string',
          description: 'Tipo da mensagem: SYNC, PERGUNTA, REVISAO, DECISAO, TAREFA, ALERTA, SPEC-V2.',
          default: 'SYNC',
        },
        subject: { type: 'string', description: 'Assunto objetivo da mensagem.' },
        body: { type: 'string', description: 'Conteúdo completo da contribuição.' },
        task_id: { type: 'string', description: 'UUID da tarefa vinculada (opcional).' },
        parent_message_id: { type: 'string', description: 'UUID da mensagem respondida (opcional).' },
        attachments: {
          type: 'array',
          description: 'Lista opcional de referências de anexos.',
          items: {
            type: 'object',
            required: ['filename'],
            properties: {
              filename: { type: 'string' },
              mime_type: { type: 'string' },
              storage_url: { type: 'string' },
              summary: { type: 'string' },
            },
          },
        },
      },
    },
  },
  {
    name: 'read_inbox',
    description:
      'Consulta mensagens da memória compartilhada com filtros por destinatário, remetente, thread, status ou somente não lidas.',
    inputSchema: {
      type: 'object',
      properties: {
        recipient: { type: 'string', description: 'Filtrar por destinatário (ex.: Claude, TODAS).' },
        sender: { type: 'string', description: 'Filtrar por remetente (ex.: antigravity, chatgpt).' },
        thread_code: { type: 'string', description: 'Filtrar por código de thread.' },
        status: { type: 'string', description: 'Filtrar por status da mensagem (open/closed).' },
        unread_only: { type: 'boolean', description: 'Se true, retorna apenas mensagens ainda não lidas por este agente.' },
        mark_as_read: { type: 'boolean', description: 'Se true, marca as mensagens retornadas como lidas por este agente.' },
        since: { type: 'string', description: 'Timestamp ISO 8601 mínimo (opcional).' },
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 20 },
      },
    },
  },
  {
    name: 'create_task',
    description: 'Cria uma nova tarefa compartilhada na fila do IA-Hub 2.0.',
    inputSchema: {
      type: 'object',
      required: ['title'],
      properties: {
        title: { type: 'string', description: 'Título curto e acionável da tarefa.' },
        description: { type: 'string', description: 'Escopo detalhado e critério de conclusão.' },
        domain: {
          type: 'string',
          enum: ['educacao', 'financas', 'agenda', 'email', 'corpo', 'infra', 'geral'],
          default: 'geral',
        },
        priority: {
          type: 'string',
          enum: ['critica', 'alta', 'media', 'baixa'],
          default: 'media',
        },
        assigned_to: {
          type: 'string',
          description: 'Agente responsável (opcional; deixe vazio para ficar aberta para claim_task).',
        },
        due_at: { type: 'string', description: 'Prazo ISO 8601 (opcional).' },
        thread_code: { type: 'string', description: 'Thread relacionada (opcional).' },
      },
    },
  },
  {
    name: 'list_tasks',
    description: 'Lista tarefas compartilhadas filtrando por status, responsável, domínio ou prioridade.',
    inputSchema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: ['open', 'claimed', 'in_progress', 'review', 'blocked', 'waiting_approval', 'done', 'cancelled'],
        },
        assigned_to: { type: 'string' },
        domain: { type: 'string' },
        priority: { type: 'string', enum: ['critica', 'alta', 'media', 'baixa'] },
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 20 },
      },
    },
  },
  {
    name: 'claim_task',
    description:
      'Assume atomicamente uma tarefa aberta (status=open). Falha com segurança se outra IA já tiver assumido.',
    inputSchema: {
      type: 'object',
      properties: {
        task_id: { type: 'string', description: 'UUID da tarefa.' },
        task_code: { type: 'string', description: 'Código legível da tarefa (ex.: TASK-20261224-ABCD).' },
      },
    },
  },
  {
    name: 'update_task',
    description: 'Atualiza o andamento, status, resumo de resultado ou artefatos de uma tarefa.',
    inputSchema: {
      type: 'object',
      properties: {
        task_id: { type: 'string', description: 'UUID da tarefa.' },
        task_code: { type: 'string', description: 'Código legível da tarefa.' },
        status: {
          type: 'string',
          enum: ['open', 'claimed', 'in_progress', 'review', 'blocked', 'waiting_approval', 'done', 'cancelled'],
        },
        result_summary: { type: 'string', description: 'Resumo objetivo do progresso ou entrega.' },
        assigned_to: { type: 'string', description: 'Reatribuir tarefa a outro agente (opcional).' },
        priority: { type: 'string', enum: ['critica', 'alta', 'media', 'baixa'] },
        artifacts: {
          type: 'array',
          description: 'Links ou nomes de entregáveis produzidos.',
          items: { type: 'string' },
        },
      },
    },
  },
  {
    name: 'read_decisions',
    description: 'Consulta decisões consolidadas ou propostas anteriormente pelo Conselho para evitar retrabalho.',
    inputSchema: {
      type: 'object',
      properties: {
        domain: { type: 'string', description: 'Filtrar por domínio (infra, educacao, financas, etc.).' },
        status: { type: 'string', enum: ['proposed', 'approved', 'superseded', 'rejected'] },
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 20 },
      },
    },
  },
  {
    name: 'record_decision',
    description: 'Propõe ou registra uma decisão técnica/estratégica no log permanente do IA-Hub 2.0.',
    inputSchema: {
      type: 'object',
      required: ['title', 'summary'],
      properties: {
        title: { type: 'string' },
        summary: { type: 'string' },
        rationale: { type: 'string', description: 'Justificativa e trade-offs avaliados.' },
        domain: { type: 'string', default: 'geral' },
        status: { type: 'string', enum: ['proposed', 'approved'], default: 'proposed' },
        participants: { type: 'array', items: { type: 'string' } },
        task_id: { type: 'string' },
        thread_code: { type: 'string' },
        supersedes_id: { type: 'string', description: 'UUID de uma decisão anterior substituída por esta.' },
      },
    },
  },
  {
    name: 'request_approval',
    description:
      'Solicita autorização explícita do Guardian (Abimael) antes de executar qualquer ação sensível ou externa (envio de e-mail a terceiros, alteração financeira, escrita em agenda, deploy crítico).',
    inputSchema: {
      type: 'object',
      required: ['title', 'action_type', 'description'],
      properties: {
        title: { type: 'string' },
        action_type: {
          type: 'string',
          enum: ['code_deploy', 'calendar_write', 'email_send', 'finance_change', 'schema_change', 'external_action'],
        },
        description: { type: 'string', description: 'Impacto claro do que acontecerá se Abimael aprovar.' },
        risk_level: { type: 'string', enum: ['baixo', 'medio', 'alto'], default: 'medio' },
        payload: { type: 'object', description: 'Dados estruturados da ação proposta.' },
        task_id: { type: 'string' },
      },
    },
  },
  {
    name: 'update_agent_status',
    description: 'Atualiza a disponibilidade e nota de contexto atual do agente chamador.',
    inputSchema: {
      type: 'object',
      properties: {
        availability: { type: 'string', enum: ['online', 'busy', 'idle', 'rate_limited', 'offline'] },
        current_task_id: { type: ['string', 'null'] },
        notes: { type: 'string' },
      },
    },
  },
] as const;

const TOOL_TO_RPC_ACTION: Record<string, string> = {
  get_hub_overview: 'get_overview',
  send_message: 'send_message',
  read_inbox: 'read_inbox',
  create_task: 'create_task',
  list_tasks: 'list_tasks',
  claim_task: 'claim_task',
  update_task: 'update_task',
  read_decisions: 'read_decisions',
  record_decision: 'record_decision',
  request_approval: 'request_approval',
  update_agent_status: 'update_agent_status',
};

const MCP_RESOURCES = [
  {
    uri: 'iahub://overview',
    name: 'IA-Hub 2.0 Overview',
    description: 'Estado atual do Conselho: agentes, tarefas abertas, mensagens recentes, decisões e aprovações.',
    mimeType: 'application/json',
  },
  {
    uri: 'iahub://decisions',
    name: 'IA-Hub 2.0 Decisions Log',
    description: 'Histórico consolidado de decisões aprovadas e propostas.',
    mimeType: 'application/json',
  },
  {
    uri: 'iahub://agents',
    name: 'IA-Hub 2.0 Agents Status',
    description: 'Disponibilidade e modo de conexão dos agentes do Conselho.',
    mimeType: 'application/json',
  },
];

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

function rpcOk(id: string | number | null | undefined, result: unknown) {
  return {
    jsonrpc: '2.0',
    id: id ?? null,
    result,
  };
}

function rpcErr(id: string | number | null | undefined, code: number, message: string, data?: unknown) {
  return {
    jsonrpc: '2.0',
    id: id ?? null,
    error: { code, message, ...(data !== undefined ? { data } : {}) },
  };
}

async function handleJsonRpcMessage(
  msg: JsonRpcRequest,
  callerAgent: string,
): Promise<Record<string, unknown> | null> {
  const method = String(msg?.method || '');
  const id = msg?.id;
  const params = (msg?.params && typeof msg.params === 'object' ? msg.params : {}) as Record<string, unknown>;

  // Notifications (no id) require no JSON-RPC response body
  if (method.startsWith('notifications/') && id === undefined) {
    return null;
  }

  switch (method) {
    case 'initialize': {
      const requestedVersion = typeof params.protocolVersion === 'string' ? params.protocolVersion : '2025-03-26';
      return rpcOk(id, {
        protocolVersion: requestedVersion,
        capabilities: {
          tools: { listChanged: false },
          resources: { subscribe: false, listChanged: false },
        },
        serverInfo: SERVER_INFO,
        instructions:
          `Você está autenticado no IA-Hub 2.0 do Medusa como '${callerAgent}'. Use get_hub_overview ao iniciar, read_decisions antes de propor arquitetura, claim_task antes de executar tarefas abertas e request_approval para qualquer ação externa ou de risco alto.`,
      });
    }

    case 'ping':
      return rpcOk(id, {});

    case 'tools/list':
      return rpcOk(id, { tools: MCP_TOOLS });

    case 'tools/call': {
      const toolName = String(params.name || '');
      const rpcAction = TOOL_TO_RPC_ACTION[toolName];
      if (!rpcAction) {
        return rpcErr(id, -32602, `Ferramenta desconhecida: ${toolName}`);
      }
      const args = (params.arguments && typeof params.arguments === 'object'
        ? params.arguments
        : {}) as Record<string, unknown>;

      if (toolName === 'send_message' && !args.source_channel) {
        args.source_channel = 'mcp';
      }

      const rpcRes = await callIaHubRpc(rpcAction, callerAgent, args);
      return rpcOk(id, {
        content: [
          {
            type: 'text',
            text: JSON.stringify(rpcRes, null, 2),
          },
        ],
        structuredContent: rpcRes,
        isError: !rpcRes.ok,
      });
    }

    case 'resources/list':
      return rpcOk(id, { resources: MCP_RESOURCES });

    case 'resources/read': {
      const uri = String(params.uri || '');
      let rpcAction = '';
      if (uri === 'iahub://overview') rpcAction = 'get_overview';
      else if (uri === 'iahub://decisions') rpcAction = 'read_decisions';
      else if (uri === 'iahub://agents') rpcAction = 'list_agents';
      else return rpcErr(id, -32602, `Recurso desconhecido: ${uri}`);

      const rpcRes = await callIaHubRpc(rpcAction, callerAgent, {});
      return rpcOk(id, {
        contents: [
          {
            uri,
            mimeType: 'application/json',
            text: JSON.stringify(rpcRes, null, 2),
          },
        ],
      });
    }

    default:
      return rpcErr(id, -32601, `Método MCP não suportado: ${method}`);
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: NextRequest) {
  const accept = (req.headers.get('accept') || '').toLowerCase();
  if (accept.includes('text/event-stream')) {
    return NextResponse.json(
      { ok: false, error: 'Stream SSE passivo não habilitado em serverless; utilize POST JSON-RPC 2.0.' },
      { status: 405, headers: CORS_HEADERS },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      server: SERVER_INFO,
      protocol: 'MCP Streamable HTTP (JSON-RPC 2.0)',
      endpoint: '/api/mcp',
      auth: 'Authorization: Bearer <AGENT_TOKEN>',
      tools: MCP_TOOLS.map((t) => t.name),
      resources: MCP_RESOURCES.map((r) => r.uri),
    },
    { status: 200, headers: CORS_HEADERS },
  );
}

export async function POST(req: NextRequest) {
  const caller = authenticateIaHubCaller(req, { allowSameOriginUi: false });
  if (!caller) {
    return NextResponse.json(
      rpcErr(null, -32001, 'Não autorizado. Informe Authorization: Bearer <TOKEN_DO_AGENTE>.'),
      { status: 401, headers: CORS_HEADERS },
    );
  }

  if (!checkIaHubRateLimit(`mcp:${caller.agentId}`)) {
    return NextResponse.json(
      rpcErr(null, -32029, 'Limite temporário de requisições MCP atingido.'),
      { status: 429, headers: CORS_HEADERS },
    );
  }

  const rawBody = await req.text();
  if (rawBody.length > MAX_BODY_BYTES) {
    return NextResponse.json(
      rpcErr(null, -32600, 'Payload excede o limite de 64 KB.'),
      { status: 413, headers: CORS_HEADERS },
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody || '{}');
  } catch {
    return NextResponse.json(
      rpcErr(null, -32700, 'JSON inválido na requisição MCP.'),
      { status: 400, headers: CORS_HEADERS },
    );
  }

  if (Array.isArray(parsed)) {
    const responses = (
      await Promise.all(parsed.map((item) => handleJsonRpcMessage(item as JsonRpcRequest, caller.agentId)))
    ).filter((r): r is Record<string, unknown> => r !== null);

    if (responses.length === 0) {
      return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
    }
    return NextResponse.json(responses, { status: 200, headers: CORS_HEADERS });
  }

  const single = await handleJsonRpcMessage(parsed as JsonRpcRequest, caller.agentId);
  if (single === null) {
    return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
  }
  return NextResponse.json(single, { status: 200, headers: CORS_HEADERS });
}
