import { NextRequest, NextResponse } from 'next/server';
import {
  authenticateIaHubCaller,
  callerHasScope,
  callIaHubRpc,
  checkIaHubRateLimit,
  CORS_HEADERS,
  type AuthenticatedCaller,
} from '@/lib/iaHubV2';
import { scheduleAiOwnerNotification, type AiNotificationUrgency } from '@/lib/personalOs/notificationRouter';

export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 64 * 1024;
const SERVER_INFO = {
  name: 'medusa-ia-hub',
  version: '2.1.0',
};

// Note: resolve_approval and revoke_token are intentionally EXCLUDED from MCP agent tools (human-only Guardian boundary).
const MCP_TOOLS = [
  {
    name: 'get_hub_overview',
    description:
      'Retorna em uma única chamada o resumo completo do IA-Hub 2.1: status dos agentes, contagem de não lidas, tarefas abertas, leases expirados, mensagens recentes, aprovações pendentes, decisões e estado de sync.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'send_message',
    description:
      'Publica uma contribuição, revisão, pergunta ou handoff na memória compartilhada. O remetente é definido no servidor pelo seu token (anti-spoofing). Uma mensagem não cria tarefa automaticamente.',
    inputSchema: {
      type: 'object',
      required: ['subject', 'body'],
      properties: {
        thread_code: { type: 'string', description: 'Código da thread/protocolo.' },
        recipients: { type: 'string', default: 'TODAS' },
        msg_type: { type: 'string', default: 'SYNC' },
        subject: { type: 'string' },
        body: { type: 'string' },
        task_id: { type: 'string' },
        parent_message_id: { type: 'string' },
        external_ref: { type: 'string', description: 'Chave opcional de idempotência.' },
        attachments: {
          type: 'array',
          description: 'Apenas referências leves (URL/ID/resumo), nunca binários grandes.',
          items: {
            type: 'object',
            required: ['filename'],
            properties: {
              filename: { type: 'string' },
              mime_type: { type: 'string' },
              storage_url: { type: 'string' },
              external_ref: { type: 'string' },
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
      'Lê mensagens da memória compartilhada com filtros e recibos de leitura livres de corrida (ia_hub_message_reads).',
    inputSchema: {
      type: 'object',
      properties: {
        recipient: { type: 'string' },
        sender: { type: 'string' },
        thread_code: { type: 'string' },
        status: { type: 'string' },
        unread_only: { type: 'boolean' },
        mark_as_read: { type: 'boolean' },
        since: { type: 'string' },
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 20 },
      },
    },
  },
  {
    name: 'create_task',
    description: 'Cria uma tarefa concreta e rastreável (com domínio, prioridade e critério de aceite).',
    inputSchema: {
      type: 'object',
      required: ['title'],
      properties: {
        title: { type: 'string' },
        description: { type: 'string' },
        domain: {
          type: 'string',
          enum: ['educacao', 'financas', 'agenda', 'email', 'corpo', 'infra', 'geral'],
          default: 'geral',
        },
        priority: { type: 'string', enum: ['critica', 'alta', 'media', 'baixa'], default: 'media' },
        assigned_to: { type: 'string' },
        lease_minutes: { type: 'integer', minimum: 5, maximum: 240, default: 30 },
        due_at: { type: 'string' },
        thread_code: { type: 'string' },
      },
    },
  },
  {
    name: 'list_tasks',
    description: 'Lista tarefas compartilhadas com filtros por status, responsável, domínio ou prioridade.',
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
      'Assume atomicamente uma tarefa aberta ou com lease expirado. Define lease_expires_at, incrementa attempts e version.',
    inputSchema: {
      type: 'object',
      properties: {
        task_id: { type: 'string' },
        task_code: { type: 'string' },
        lease_minutes: { type: 'integer', minimum: 1, maximum: 240, default: 30 },
        lease_seconds: { type: 'integer', minimum: 1, maximum: 86400 },
      },
    },
  },
  {
    name: 'update_task',
    description:
      'Atualiza uma tarefa pertencente a este agente com proteção de dono, lock otimista (expected_version), renovação de lease ou liberação de claim.',
    inputSchema: {
      type: 'object',
      properties: {
        task_id: { type: 'string' },
        task_code: { type: 'string' },
        expected_version: { type: 'integer', description: 'Versão atual da tarefa para evitar sobrescrita concorrente.' },
        status: {
          type: 'string',
          enum: ['open', 'claimed', 'in_progress', 'review', 'blocked', 'waiting_approval', 'done', 'cancelled'],
        },
        result_summary: { type: 'string' },
        priority: { type: 'string', enum: ['critica', 'alta', 'media', 'baixa'] },
        renew_lease_minutes: { type: 'integer', minimum: 5, maximum: 240 },
        release_claim: { type: 'boolean', description: 'Se true, devolve a tarefa para a fila open.' },
        artifacts: { type: 'array', items: { type: 'string' } },
      },
    },
  },
  {
    name: 'read_decisions',
    description: 'Consulta decisões anteriores registradas no IA-Hub 2.1.',
    inputSchema: {
      type: 'object',
      properties: {
        domain: { type: 'string' },
        status: { type: 'string', enum: ['proposed', 'approved', 'superseded', 'rejected'] },
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 20 },
      },
    },
  },
  {
    name: 'record_decision',
    description:
      'Propõe uma decisão formal (somente o Guardian humano marca como approved). Opiniões em debate ficam em send_message.',
    inputSchema: {
      type: 'object',
      required: ['title', 'summary'],
      properties: {
        title: { type: 'string' },
        summary: { type: 'string' },
        rationale: { type: 'string' },
        domain: { type: 'string', default: 'geral' },
        participants: { type: 'array', items: { type: 'string' } },
        task_id: { type: 'string' },
        thread_code: { type: 'string' },
        supersedes_id: { type: 'string' },
      },
    },
  },
  {
    name: 'request_approval',
    description:
      'Abre uma solicitação de aprovação Guardian vinculada ao hash SHA-256 do payload e prazo de expiração. Esta tool NÃO concede autorização.',
    inputSchema: {
      type: 'object',
      required: ['title', 'action_type', 'description'],
      properties: {
        title: { type: 'string' },
        action_type: {
          type: 'string',
          enum: ['code_deploy', 'calendar_write', 'email_send', 'finance_change', 'schema_change', 'external_action'],
        },
        description: { type: 'string' },
        risk_level: { type: 'string', enum: ['baixo', 'medio', 'alto'], default: 'medio' },
        payload: { type: 'object', description: 'Payload exato da ação que será validado por hash na execução.' },
        expires_in_minutes: { type: 'integer', minimum: 1, maximum: 10080, default: 1440 },
        expires_in_seconds: { type: 'integer', minimum: 1, maximum: 604800 },
        task_id: { type: 'string' },
      },
    },
  },
  {
    name: 'verify_and_consume_approval',
    description:
      'Valida e consome (uso único) uma aprovação Guardian antes de executar a ação sensível. Falha se não aprovada, expirada, reutilizada ou com payload alterado.',
    inputSchema: {
      type: 'object',
      required: ['payload'],
      properties: {
        approval_id: { type: 'string' },
        approval_code: { type: 'string' },
        payload: { type: 'object', description: 'Payload exato a ser executado (deve bater 100% com o hash aprovado).' },
        execution_result: { type: 'object' },
      },
    },
  },
  {
    name: 'read_audit_events',
    description:
      'Consulta a trilha de auditoria append-only para reconstruir quem criou, assumiu, alterou, aprovou ou concluiu uma tarefa/aprovação.',
    inputSchema: {
      type: 'object',
      properties: {
        entity_type: { type: 'string', enum: ['task', 'approval', 'message', 'decision', 'sync_state', 'agent_token'] },
        entity_code: { type: 'string' },
        actor_agent: { type: 'string' },
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 25 },
      },
    },
  },
  {
    name: 'get_daily_digest',
    description:
      'Retorna o resumo diário enxuto (especificação Zapia): apenas pendências abertas agrupadas por ação do Abimael vs. informativo, com horários em America/Sao_Paulo.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'update_agent_status',
    description: 'Atualiza disponibilidade e heartbeat do agente chamador.',
    inputSchema: {
      type: 'object',
      properties: {
        availability: { type: 'string', enum: ['online', 'busy', 'idle', 'rate_limited', 'offline'] },
        current_task_id: { type: ['string', 'null'] },
        notes: { type: 'string' },
      },
    },
  },
  {
    name: 'schedule_owner_notification',
    description:
      'Agenda ou envia uma notificação push personalizada para o Abimael (PC e celular, mesmo com app fechado). Possui 3 travas automáticas: anti-spam diário (8/dia), silêncio noturno 22h-07h BRT (exceto urgency=critical) e mascaramento anti-PII/valores na tela bloqueada.',
    inputSchema: {
      type: 'object',
      required: ['title', 'body'],
      properties: {
        title: { type: 'string', description: 'Título curto da notificação (máx. 80 chars).' },
        body: { type: 'string', description: 'Mensagem prática e direta (máx. 160 chars; sem dados sensíveis).' },
        target_url: { type: 'string', description: 'Rota interna do Medusa ao clicar (ex: /, /#financas, /#educacao).', default: '/' },
        run_at_iso: { type: 'string', description: 'Data/hora ISO opcional para agendar (ex: 2026-12-26T12:00:00Z).' },
        delay_minutes: { type: 'integer', minimum: 1, maximum: 43200, description: 'Opcional: atrasar X minutos a partir de agora.' },
        urgency: { type: 'string', enum: ['normal', 'high', 'critical'], default: 'normal' },
        send_now: { type: 'boolean', default: false, description: 'Se true, tenta disparar imediatamente (respeitando silêncio noturno salvo critical).' },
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
  verify_and_consume_approval: 'verify_and_consume_approval',
  read_audit_events: 'read_audit_events',
  get_daily_digest: 'get_daily_digest',
  update_agent_status: 'update_agent_status',
};

const MCP_RESOURCES = [
  {
    uri: 'iahub://overview',
    name: 'IA-Hub 2.1 Overview',
    description: 'Estado consolidado do Conselho: agentes, tarefas, mensagens, decisões, aprovações e sync.',
    mimeType: 'application/json',
  },
  {
    uri: 'iahub://decisions',
    name: 'IA-Hub 2.1 Decisions Log',
    description: 'Decisões registradas do Conselho.',
    mimeType: 'application/json',
  },
  {
    uri: 'iahub://agents',
    name: 'IA-Hub 2.1 Agents Status',
    description: 'Disponibilidade dos agentes conectados.',
    mimeType: 'application/json',
  },
  {
    uri: 'iahub://digest',
    name: 'IA-Hub 2.1 Daily Digest (BRT)',
    description: 'Resumo diário enxuto de itens abertos no padrão Zapia.',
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
  return { jsonrpc: '2.0', id: id ?? null, result };
}

function rpcErr(id: string | number | null | undefined, code: number, message: string, data?: unknown) {
  return { jsonrpc: '2.0', id: id ?? null, error: { code, message, ...(data !== undefined ? { data } : {}) } };
}

async function handleJsonRpcMessage(
  msg: JsonRpcRequest,
  caller: AuthenticatedCaller,
): Promise<Record<string, unknown> | null> {
  const method = String(msg?.method || '');
  const id = msg?.id;
  const params = (msg?.params && typeof msg.params === 'object' ? msg.params : {}) as Record<string, unknown>;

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
          `Autenticado no IA-Hub 2.1 como '${caller.agentId}' (escopos: ${caller.scopes.join(', ')}). Regra do Conselho: mensagem comunica; tarefa acompanha trabalho (use claim_task antes de executar e expected_version no update_task); decisão registra escolha; request_approval abre pedido humano e verify_and_consume_approval valida uso único antes de executar.`,
      });
    }

    case 'ping':
      return rpcOk(id, {});

    case 'tools/list':
      return rpcOk(id, { tools: MCP_TOOLS });

    case 'tools/call': {
      const toolName = String(params.name || '');

      if (toolName === 'schedule_owner_notification') {
        const args = (params.arguments && typeof params.arguments === 'object'
          ? params.arguments
          : {}) as Record<string, unknown>;
        const notifRes = await scheduleAiOwnerNotification({
          senderAgent: caller.agentId,
          title: String(args.title || ''),
          body: String(args.body || ''),
          targetUrl: typeof args.target_url === 'string' ? args.target_url : '/',
          runAtIso: typeof args.run_at_iso === 'string' ? args.run_at_iso : undefined,
          delayMinutes: typeof args.delay_minutes === 'number' ? args.delay_minutes : undefined,
          urgency: (args.urgency as AiNotificationUrgency) || 'normal',
          sendNow: Boolean(args.send_now),
        });
        return rpcOk(id, {
          content: [{ type: 'text', text: JSON.stringify(notifRes, null, 2) }],
          structuredContent: notifRes,
          isError: !notifRes.ok,
        });
      }

      const rpcAction = TOOL_TO_RPC_ACTION[toolName];
      if (!rpcAction) {
        return rpcErr(id, -32602, `Ferramenta desconhecida ou restrita ao Guardian: ${toolName}`);
      }
      if (!callerHasScope(caller, rpcAction)) {
        return rpcOk(id, {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                ok: false,
                error: `Escopo insuficiente para '${caller.agentId}' executar '${toolName}'.`,
              }),
            },
          ],
          structuredContent: {
            ok: false,
            error: `Escopo insuficiente para '${caller.agentId}' executar '${toolName}'.`,
          },
          isError: true,
        });
      }

      const args = (params.arguments && typeof params.arguments === 'object'
        ? { ...params.arguments }
        : {}) as Record<string, unknown>;

      // Strip any client-supplied identity override on MCP to guarantee anti-spoofing
      delete args.sender_override;
      delete args.sender_ai;

      if (toolName === 'send_message' && !args.source_channel) {
        args.source_channel = 'mcp';
      }

      const rpcRes = await callIaHubRpc(rpcAction, caller.agentId, args);
      return rpcOk(id, {
        content: [{ type: 'text', text: JSON.stringify(rpcRes, null, 2) }],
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
      else if (uri === 'iahub://digest') rpcAction = 'get_daily_digest';
      else return rpcErr(id, -32602, `Recurso desconhecido: ${uri}`);

      const rpcRes = await callIaHubRpc(rpcAction, caller.agentId, {});
      return rpcOk(id, {
        contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(rpcRes, null, 2) }],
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
      auth: 'Authorization: Bearer <AGENT_TOKEN> (tokens revogáveis por hash + escopos)',
      tools: MCP_TOOLS.map((t) => t.name),
      resources: MCP_RESOURCES.map((r) => r.uri),
    },
    { status: 200, headers: CORS_HEADERS },
  );
}

export async function POST(req: NextRequest) {
  const caller = await authenticateIaHubCaller(req, { allowSameOriginUi: false });
  if (!caller) {
    return NextResponse.json(
      rpcErr(null, -32001, 'Não autorizado. Token ausente, inválido, expirado ou revogado.'),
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
      await Promise.all(parsed.map((item) => handleJsonRpcMessage(item as JsonRpcRequest, caller)))
    ).filter((r): r is Record<string, unknown> => r !== null);

    if (responses.length === 0) {
      return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
    }
    return NextResponse.json(responses, { status: 200, headers: CORS_HEADERS });
  }

  const single = await handleJsonRpcMessage(parsed as JsonRpcRequest, caller);
  if (single === null) {
    return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
  }
  return NextResponse.json(single, { status: 200, headers: CORS_HEADERS });
}
