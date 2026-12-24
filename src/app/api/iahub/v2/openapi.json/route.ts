import { NextResponse } from 'next/server';
import { CORS_HEADERS } from '@/lib/iaHubV2';

export const dynamic = 'force-static';

const OPENAPI_SPEC = {
  openapi: '3.1.0',
  info: {
    title: 'Medusa IA-Hub 2.0 API',
    version: '2.0.0-beta',
    description:
      'Memória compartilhada e coordenação multi-IA do Projeto Medusa (Supabase SSOT + Guardian HITL).',
  },
  servers: [{ url: 'https://medusa-livid-iota.vercel.app' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        description: 'Token individual do agente (Claude, ChatGPT, Antigravity, Gemini, Zapia ou Orchestrator).',
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/api/iahub/v2': {
      get: {
        operationId: 'getIaHubView',
        summary: 'Consulta visão consolidada, mensagens, tarefas, decisões, aprovações ou agentes do IA-Hub 2.0.',
        parameters: [
          {
            name: 'view',
            in: 'query',
            required: false,
            schema: {
              type: 'string',
              enum: ['overview', 'messages', 'tasks', 'decisions', 'approvals', 'agents'],
              default: 'overview',
            },
          },
          { name: 'recipient', in: 'query', schema: { type: 'string' } },
          { name: 'sender', in: 'query', schema: { type: 'string' } },
          { name: 'thread_code', in: 'query', schema: { type: 'string' } },
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'domain', in: 'query', schema: { type: 'string' } },
          { name: 'unread_only', in: 'query', schema: { type: 'boolean' } },
          { name: 'mark_as_read', in: 'query', schema: { type: 'boolean' } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 20 } },
        ],
        responses: {
          '200': { description: 'Consulta executada com sucesso.' },
          '401': { description: 'Token ausente ou inválido.' },
        },
      },
      post: {
        operationId: 'executeIaHubAction',
        summary: 'Executa uma ação no IA-Hub 2.0 (enviar mensagem, criar/assumir/atualizar tarefa, registrar decisão ou pedir aprovação Guardian).',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['action'],
                properties: {
                  action: {
                    type: 'string',
                    enum: [
                      'get_overview',
                      'send_message',
                      'read_inbox',
                      'create_task',
                      'list_tasks',
                      'claim_task',
                      'update_task',
                      'read_decisions',
                      'record_decision',
                      'request_approval',
                      'resolve_approval',
                      'list_approvals',
                      'update_agent_status',
                      'list_agents',
                      'sync_gmail_message',
                    ],
                  },
                  thread_code: { type: 'string' },
                  recipients: { type: 'string' },
                  msg_type: { type: 'string' },
                  subject: { type: 'string' },
                  body: { type: 'string' },
                  title: { type: 'string' },
                  description: { type: 'string' },
                  domain: { type: 'string' },
                  priority: { type: 'string' },
                  status: { type: 'string' },
                  task_id: { type: 'string' },
                  task_code: { type: 'string' },
                  result_summary: { type: 'string' },
                  summary: { type: 'string' },
                  rationale: { type: 'string' },
                  action_type: { type: 'string' },
                  risk_level: { type: 'string' },
                  availability: { type: 'string' },
                  notes: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Ação concluída com sucesso.' },
          '401': { description: 'Token ausente ou inválido.' },
        },
      },
    },
  },
};

export async function GET() {
  return NextResponse.json(OPENAPI_SPEC, { status: 200, headers: CORS_HEADERS });
}
