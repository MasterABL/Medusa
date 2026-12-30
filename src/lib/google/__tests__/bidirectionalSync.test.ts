import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const { sbRestMock, requireOwnerSessionMock, getValidGoogleAccessTokenMock } = vi.hoisted(() => ({
  sbRestMock: vi.fn(),
  requireOwnerSessionMock: vi.fn(),
  getValidGoogleAccessTokenMock: vi.fn(),
}));

vi.mock('@/lib/finance/supabaseRest', () => ({
  FINANCE_OWNER_KEY: 'owner-test',
  sbRest: sbRestMock,
}));

vi.mock('@/lib/security/ownerAuthDb', () => ({
  requireOwnerSession: requireOwnerSessionMock,
}));

vi.mock('@/lib/google/googleClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/google/googleClient')>();
  return {
    ...actual,
    getValidGoogleAccessToken: getValidGoogleAccessTokenMock,
  };
});

import { POST as calendarActionPost } from '@/app/api/google/calendar/action/route';
import { POST as gmailActionPost } from '@/app/api/google/gmail/action/route';

describe('Fase 02 — Sincronização bidirecional Google Calendar e Gmail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireOwnerSessionMock.mockResolvedValue({ ok: true });
    getValidGoogleAccessTokenMock.mockResolvedValue({ accessToken: 'fake-token', conn: {} });
    sbRestMock.mockResolvedValue([]);
  });

  it('Calendar create espelha o evento criado em google_synced_events no Supabase', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ id: 'evt_123', htmlLink: 'https://calendar.google.com/event?eid=123' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const req = new NextRequest('http://127.0.0.1/api/google/calendar/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        op: 'create',
        title: 'Estudar FIN U1',
        date: '2026-12-29',
        startTime: '16:35',
        endTime: '17:35',
        clientRequestId: 'req-fin-u1',
      }),
    });

    const res = await calendarActionPost(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.ok).toBe(true);
    expect(data.googleEventId).toBe('evt_123');
    expect(sbRestMock).toHaveBeenCalledWith(
      'google_synced_events?on_conflict=owner_key,event_id',
      expect.objectContaining({
        method: 'POST',
        body: expect.objectContaining({ event_id: 'evt_123', title: 'Estudar FIN U1' }),
      }),
    );
    fetchMock.mockRestore();
  });

  it('Calendar batch_delete exclui múltiplos eventos e isola falhas parciais (HTTP 207)', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 500 }));

    const req = new NextRequest('http://127.0.0.1/api/google/calendar/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        op: 'batch_delete',
        googleEventIds: ['gcal-ok1', 'gcal:fail2'],
      }),
    });

    const res = await calendarActionPost(req);
    const data = await res.json();

    expect(res.status).toBe(207);
    expect(data.ok).toBe(false);
    expect(data.deleted).toEqual(['ok1']);
    expect(data.failed).toEqual([{ googleEventId: 'fail2', error: 'HTTP 500' }]);
    fetchMock.mockRestore();
  });

  it('Gmail exige confirmação explícita para exclusão em lote (segurança)', async () => {
    const req = new NextRequest('http://127.0.0.1/api/google/gmail/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        op: 'excluir',
        messageIds: ['msg1', 'msg2'],
      }),
    });

    const res = await gmailActionPost(req);
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.ok).toBe(false);
    expect(data.error).toContain('Confirmação explícita');
  });

  it('Gmail marcar_lido remove label UNREAD na API do Gmail e atualiza is_unread no Supabase', async () => {
    process.env.GOOGLE_OAUTH_TOKEN_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    const { encryptOAuthToken } = await import('@/lib/google/tokenCrypto');
    const encToken = encryptOAuthToken('fake-gmail-token');
    sbRestMock.mockImplementation(async (path: string) => {
      if (path.startsWith('google_oauth_connections')) {
        return [
          {
            owner_key: 'owner-test',
            status: 'connected',
            access_token_enc: encToken,
            token_expires_at: new Date(Date.now() + 600_000).toISOString(),
          },
        ];
      }
      return [];
    });

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'msg-read-1' }), { status: 200 }));

    const req = new NextRequest('http://127.0.0.1/api/google/gmail/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        op: 'marcar_lido',
        messageId: 'gmail:msg-read-1',
      }),
    });

    const res = await gmailActionPost(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.ok).toBe(true);
    expect(data.isUnread).toBe(false);
    expect(sbRestMock).toHaveBeenCalledWith(
      expect.stringContaining('google_synced_emails?owner_key=eq.owner-test&message_id=eq.msg-read-1'),
      expect.objectContaining({
        method: 'PATCH',
        body: { is_unread: false },
      }),
    );
    fetchMock.mockRestore();
  });
});
