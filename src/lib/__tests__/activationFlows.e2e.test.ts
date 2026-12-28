import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * Testes Ponta-a-Ponta de Fluxos Completos (Ambiente Sintético / Mocks Explícitos).
 * Diferenciação explícita: estes testes exercitam os Route Handlers reais do Next.js
 * com dependências externas (Supabase/OAuth/WebPush) simuladas para provar integração
 * ponta-a-ponta sem alterar produção nem disparar notificações reais.
 */

const sbRestMock = vi.fn();
const callIaHubRpcMock = vi.fn();

vi.mock('@/lib/security/ownerAuthDb', () => ({
  requireOwnerSession: vi.fn(async () => ({ ok: true, ownerKey: 'abimael' })),
  callGuardianRpc: vi.fn(async () => ({ ok: true })),
}));

vi.mock('@/lib/finance/supabaseRest', () => ({
  FINANCE_OWNER_KEY: 'abimael',
  sbRest: (...args: unknown[]) => sbRestMock(...args),
}));

vi.mock('@/lib/iaHubV2', async (orig) => {
  const actual = await orig<typeof import('@/lib/iaHubV2')>();
  return {
    ...actual,
    authenticateIaHubCaller: vi.fn(async () => ({
      agentId: 'antigravity',
      authMode: 'owner_session',
      scopes: ['read', 'message', 'task', 'decision', 'audit'],
    })),
    callIaHubRpc: (...args: unknown[]) => callIaHubRpcMock(...args),
  };
});

vi.mock('@/lib/security/rateLimit', () => ({
  checkAtomicRateLimit: vi.fn(async () => ({ allowed: true, retryAfter: 0, status: 200 })),
}));

afterEach(() => {
  vi.clearAllMocks();
});

describe('Fluxos Ponta-a-Ponta Ativados (Sintético — Route Handlers reais)', () => {
  it('1+2) Gera sugestão contextual em GET /api/intelligence/brief e respeita rejeição prévia (memória adaptativa)', async () => {
    const nowIso = new Date().toISOString();
    sbRestMock.mockImplementation(async (path: string) => {
      if (path.includes('google_synced_events')) return [];
      if (path.includes('finance_invoices')) {
        return [{ id: 'inv-1', card_id: 'c1', due_date: '2026-12-20' }];
      }
      if (path.includes('finance_credit_cards')) {
        return [{ id: 'c1', name: 'PicPay' }];
      }
      if (path.includes('google_synced_emails')) return [];
      if (path.includes('edu_fsrs_cards')) return [{ id: 'r1' }, { id: 'r2' }];
      if (path.includes('medusa_user_signals')) {
        // Usuário rejeitou sugestão de revisão hoje -> deve ser suprimida (não crítica)
        return [{ event_type: 'dismiss', signal_key: 'overdue_review', created_at: nowIso }];
      }
      return [];
    });

    const { GET } = await import('@/app/api/intelligence/brief/route');
    const req = new NextRequest('https://medusa.local/api/intelligence/brief?fresh=1');
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.ownerScoped).toBe(true);
    expect(body.suppressedRejectionsLoaded).toBe(1);
    // Crítica (fatura atrasada) continua aparecendo e exige aprovação L3
    expect(body.snapshot.needsAttention.some((r: { category: string }) => r.category === 'invoice_due')).toBe(true);
    // Sugestão não-crítica rejeitada (overdue_review) é suprimida!
    expect(body.snapshot.canDefer.some((r: { category: string }) => r.category === 'overdue_review')).toBe(false);
  });


  it('1b) Lê title e converte horários locais corretamente no fuso de São Paulo', async () => {
    sbRestMock.mockImplementation(async () => []);
    const { GET } = await import('@/app/api/intelligence/brief/route');
    const { parseEventMinutesBrt } = await import('@/lib/intelligence/calendarTime');
    expect(parseEventMinutesBrt('2026-12-28T08:00:00')).toBe(480);
    expect(parseEventMinutesBrt('2026-12-28T08:00:00-03:00')).toBe(480);
    expect(parseEventMinutesBrt('2026-12-28T11:00:00Z')).toBe(480);
    expect(parseEventMinutesBrt('2026-12-28T08:00:00Z')).toBe(300);
    await GET(new NextRequest('https://medusa.local/api/intelligence/brief?fresh=1'));
    const call = sbRestMock.mock.calls.find(([path]) => String(path).includes('google_synced_events'));
    expect(call?.[0]).toContain('select=id,title,start_iso,end_iso');
    expect(call?.[0]).not.toContain('select=id,summary,');
  });

  it('3) Bloqueia ação sensível L3 em POST /api/guardian/approvals sem aprovação humana prévia', async () => {
    sbRestMock.mockImplementation(async (path: string) => {
      if (path.includes('guardian_approvals?id=eq.app-1')) {
        return [{ payload_hash: 'h1', status: 'pending', domain: 'financas', action_type: 'pagar_fatura', title: 'Pagar PicPay' }];
      }
      return [];
    });

    const { POST } = await import('@/app/api/guardian/approvals/route');
    const req = new NextRequest('https://medusa.local/api/guardian/approvals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'execute_atomic', id: 'app-1' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.auditRecord.requiredLevel).toBe('L3');
    expect(body.auditRecord.allowed).toBe(false);
  });

  it('4) Impede tarefa duplicada e executa handoff estruturado em POST /api/iahub/v2', async () => {
    callIaHubRpcMock.mockImplementation(async (rpcAction: string) => {
      if (rpcAction === 'list_tasks') {
        return {
          ok: true,
          tasks: [
            { id: 't1', task_code: 'TASK-99', title: 'Revisar notificações Android', domain: 'android', status: 'open', attempts: 1 },
          ],
        };
      }
      if (rpcAction === 'send_message') {
        return { ok: true, message_id: 'msg-handoff-1' };
      }
      return { ok: true };
    });

    const { POST } = await import('@/app/api/iahub/v2/route');

    // 4a) Tentativa de tarefa duplicada é deduplicada antes de gravar
    const dupReq = new NextRequest('https://medusa.local/api/iahub/v2', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_task',
        title: '[CODEX] Revisar notificações Android',
        domain: 'android',
      }),
    });
    const dupRes = await POST(dupReq);
    const dupBody = await dupRes.json();
    expect(dupRes.status).toBe(200);
    expect(dupBody.deduplicated).toBe(true);
    expect(dupBody.existingTask.taskCode).toBe('TASK-99');

    // 4b) Handoff estruturado gera ID e envia confirmação
    const hoReq = new NextRequest('https://medusa.local/api/iahub/v2', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'record_handoff',
        to_agent: 'codex',
        branch: 'feat/intelligence-reliability-core',
        base_commit: '19fd371',
        summary: 'Contratos ativados',
        touched_files: ['src/app/api/health/system/route.ts'],
      }),
    });
    const hoRes = await POST(hoReq);
    const hoBody = await hoRes.json();
    expect(hoRes.status).toBe(200);
    expect(hoBody.ok).toBe(true);
    expect(hoBody.handoff.handoffId).toMatch(/^HO-/);
    expect(hoBody.handoff.toAgent).toBe('codex');
  });

  it('5) Health Check centralizado em GET /api/health/system diagnostica integrações sem vazar segredos', async () => {
    sbRestMock.mockImplementation(async (path: string) => {
      if (path.includes('google_oauth_connections')) {
        return [{ status: 'connected', last_sync_at: new Date().toISOString(), last_error: null }];
      }
      if (path.includes('personal_push_subscriptions')) {
        return [{ id: 'p1', device_label: 'Xiaomi Android', is_active: true, last_sent_at: new Date().toISOString() }];
      }
      if (path.includes('android_device_links')) {
        return [{ id: 'a1', device_name: 'Xiaomi', last_seen_at: new Date().toISOString(), is_active: true }];
      }
      return [];
    });

    const { GET } = await import('@/app/api/health/system/route');
    const req = new NextRequest('https://medusa.local/api/health/system');
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(Array.isArray(body.integrations)).toBe(true);
    expect(body.integrations.some((i: { id: string; status: string }) => i.id === 'google' && i.status === 'healthy')).toBe(true);
    // Garante que nenhuma chave secreta aparece no JSON
    const serialized = JSON.stringify(body);
    expect(serialized).not.toMatch(/AIza|sk-|gsk_|Bearer /);
  });
});
