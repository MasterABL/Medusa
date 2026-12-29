import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const { sbRestMock, requireOwnerSessionMock } = vi.hoisted(() => ({
  sbRestMock: vi.fn(),
  requireOwnerSessionMock: vi.fn(),
}));

vi.mock('@/lib/finance/supabaseRest', () => ({
  FINANCE_OWNER_KEY: 'owner-test',
  sbRest: sbRestMock,
}));

vi.mock('@/lib/security/ownerAuthDb', () => ({
  requireOwnerSession: requireOwnerSessionMock,
}));

import { POST as guardianPost } from '@/app/api/guardian/approvals/route';

describe('Fase 03 — Guardian Desfazer (Revert) e Contratos de Reversibilidade', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    requireOwnerSessionMock.mockResolvedValue({ ok: true });
  });

  it('permite desfazer uma ação reversível aprovada/executada e retorna auditRecord', async () => {
    sbRestMock
      .mockResolvedValueOnce([
        {
          id: 'apr-rev-1',
          status: 'executed',
          domain: 'agenda',
          action_type: 'safe_reorganization',
          title: 'Reorganizar bloco de estudo',
        },
      ])
      .mockResolvedValueOnce([{ id: 'apr-rev-1', status: 'reverted' }]);

    const req = new NextRequest('http://127.0.0.1/api/guardian/approvals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'revert', id: 'apr-rev-1' }),
    });

    const res = await guardianPost(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.ok).toBe(true);
    expect(data.reverted?.status).toBe('reverted');
    expect(data.auditRecord?.reversible).toBe(true);
  });

  it.each(['executed', 'approved'])(
    'preserva uma execução concorrente ao desfazer a aprovação (%s)',
    async (status) => {
      sbRestMock
        .mockResolvedValueOnce([{ status, domain: 'agenda', action_type: 'safe_reorganization' }])
        .mockResolvedValueOnce([]);

      const response = await guardianPost(new NextRequest('http://127.0.0.1/api/guardian/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'revert', id: 'apr-race', expectedStatus: 'approved' }),
      }));

      expect(response.status).toBe(409);
      if (status === 'executed') {
        expect(sbRestMock).toHaveBeenCalledTimes(1);
      } else {
        expect(sbRestMock).toHaveBeenNthCalledWith(2, expect.stringContaining('&status=eq.approved'), expect.any(Object));
      }
    },
  );

  it('bloqueia revert (HTTP 409) para ações irreversíveis como finance_write', async () => {
    sbRestMock.mockResolvedValueOnce([
      {
        id: 'apr-fin-1',
        status: 'executed',
        domain: 'financas',
        action_type: 'finance_write',
        title: 'Marcar fatura paga',
      },
    ]);

    const req = new NextRequest('http://127.0.0.1/api/guardian/approvals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'revert', id: 'apr-fin-1' }),
    });

    const res = await guardianPost(req);
    const data = await res.json();

    expect(res.status).toBe(409);
    expect(data.ok).toBe(false);
    expect(data.auditRecord?.reversible).toBe(false);
  });
});
