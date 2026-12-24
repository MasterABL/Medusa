import { NextResponse } from 'next/server';
import { CORS_HEADERS } from '@/lib/iaHubV2';

export const dynamic = 'force-static';

const OPENAPI_SPEC = {
  openapi: '3.1.0',
  info: {
    title: 'Medusa IA-Hub 2.1 API',
    version: '2.1.0',
    description:
      'Memória compartilhada e coordenação multi-IA do Projeto Medusa: tokens revogáveis com escopos, lease e lock otimista em tarefas, auditoria append-only, cursor de sync Gmail e aprovações Guardian com hash de payload e uso único.',
  },
  servers: [{ url: 'https://medusa-livid-iota.vercel.app' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        description: 'Token individual revogável do agente (mapeado no servidor para identidade imutável e escopos).',
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/api/iahub/v2': {
      get: {
        operationId: 'getIaHubView',
        summary: 'Consulta overview, mensagens, tarefas, decisões, aprovações, agentes, auditoria, sync_state ou digest diário.',
        parameters: [
          {
            name: 'view',
            in: 'query',
            required: false,
            schema: {
              type: 'string',
              enum: ['overview', 'messages', 'tasks', 'decisions', 'approvals', 'agents', 'audit', 'sync_state', 'digest'],
              default: 'overview',
            },
          },
          { name: 'recipient', in: 'query', schema: { type: 'string' } },
          { name: 'sender', in: 'query', schema: { type: 'string' } },
          { name: 'thread_code', in: 'query', schema: { type: 'string' } },
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'domain', in: 'query', schema: { type: 'string' } },
          { name: 'entity_type', in: 'query', schema: { type: 'string' } },
          { name: 'entity_code', in: 'query', schema: { type: 'string' } },
          { name: 'integration_key', in: 'query', schema: { type: 'string' } },
          { name: 'unread_only', in: 'query', schema: { type: 'boolean' } },
          { name: 'mark_as_read', in: 'query', schema: { type: 'boolean' } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 20 } },
        ],
        responses: {
          '200': { description: 'Consulta executada com sucesso.' },
          '401': { description: 'Token ausente, inválido, expirado ou revogado.' },
          '403': { description: 'Escopo insuficiente para esta operação.' },
          '429': { description: 'Rate limit atingido.' },
        },
      },
      post: {
        operationId: 'executeIaHubAction',
        summary: 'Executa ações autenticadas no IA-Hub 2.1 (mensagens, tarefas com lease/versão, decisões, Guardian, auditoria, sync Gmail e alertas anti-ruído).',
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
                      'verify_and_consume_approval',
                      'list_approvals',
                      'read_audit_events',
                      'get_sync_state',
                      'upsert_sync_state',
                      'get_daily_digest',
                      'record_alert_if_new',
                      'update_agent_status',
                      'list_agents',
                      'sync_gmail_message',
                      'revoke_token',
                    ],
                  },
                  thread_code: { type: 'string' },
                  recipients: { type: 'string' },
                  msg_type: { type: 'string' },
                  subject: { type: 'string' },
                  body: { type: 'string' },
                  gmail_message_id: { type: 'string', description: 'Obrigatório em sync_gmail_message (messageId único, nunca threadId).' },
                  gmail_thread_id: { type: 'string' },
                  gmail_labels: { type: 'array', items: { type: 'string' }, description: 'Se contiver DRAFT, mensagem é ignorada.' },
                  integration_key: { type: 'string', default: 'gmail_iahub' },
                  cursor_value: { type: 'string', description: 'historyId monotônico do Gmail.' },
                  force_reset_cursor: { type: 'boolean', description: 'True somente durante backfill após cursor expirado.' },
                  title: { type: 'string' },
                  description: { type: 'string' },
                  domain: { type: 'string' },
                  priority: { type: 'string' },
                  status: { type: 'string' },
                  task_id: { type: 'string' },
                  task_code: { type: 'string' },
                  expected_version: { type: 'integer', description: 'Optimistic lock no update_task.' },
                  lease_minutes: { type: 'integer' },
                  renew_lease_minutes: { type: 'integer' },
                  release_claim: { type: 'boolean' },
                  result_summary: { type: 'string' },
                  summary: { type: 'string' },
                  rationale: { type: 'string' },
                  action_type: { type: 'string' },
                  risk_level: { type: 'string' },
                  payload: { type: 'object', description: 'Payload exato vinculado ao payload_hash da aprovação Guardian.' },
                  approval_code: { type: 'string' },
                  decision: { type: 'string', enum: ['approved', 'rejected'] },
                  decision_note: { type: 'string' },
                  expires_in_minutes: { type: 'integer' },
                  entity_code: { type: 'string' },
                  event_type: { type: 'string' },
                  availability: { type: 'string' },
                  notes: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Ação concluída com sucesso.' },
          '400': { description: 'Payload inválido ou regra de negócio bloqueou (ex.: lease ativo, conflito de versão, aprovação expirada/reutilizada/payload divergente).' },
          '401': { description: 'Token ausente, inválido, expirado ou revogado.' },
          '403': { description: 'Escopo insuficiente.' },
          '429': { description: 'Rate limit atingido.' },
        },
      },
    },
  },
};

export async function GET() {
  return NextResponse.json(OPENAPI_SPEC, { status: 200, headers: CORS_HEADERS });
}
