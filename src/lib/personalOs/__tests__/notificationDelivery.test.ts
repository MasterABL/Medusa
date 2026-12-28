import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('web-push', () => ({ setVapidDetails: vi.fn(), sendNotification: vi.fn() }));
vi.mock('@/lib/finance/supabaseRest', () => ({ FINANCE_OWNER_KEY: 'test-owner', sbRest: vi.fn() }));
vi.mock('@/lib/security/ownerAuthDb', () => ({ requireOwnerSession: vi.fn().mockResolvedValue({ ok: true }) }));
vi.mock('@/lib/google/googleClient', () => ({ getGoogleConnection: vi.fn(), syncAllGoogleSources: vi.fn() }));
vi.mock('@/lib/iaHubV2', () => ({ callIaHubRpc: vi.fn().mockResolvedValue({ ok: true, tasks: [] }) }));

import * as webpush from 'web-push';
import { sbRest } from '@/lib/finance/supabaseRest';
import { scheduleAiOwnerNotification, sendWebPushToOwnerDevices } from '../notificationRouter';
import { POST } from '@/app/api/personal-os/jobs/run/route';
import { NextRequest } from 'next/server';

describe('delivery without active devices', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('NEXT_PUBLIC_VAPID_PUBLIC_KEY', 'test-public');
    vi.stubEnv('VAPID_PRIVATE_KEY', 'test-private');
    vi.stubEnv('CRON_SECRET', 'test-cron');
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-05T15:00:00Z'));
    vi.mocked(sbRest).mockResolvedValue([]);
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });

  it('reports skipped delivery without sending push', async () => {
    expect(await sendWebPushToOwnerDevices({ title: 'Lembrete', body: 'Abra o Medusa' }))
      .toEqual({ ok: false, sent: 0, failed: 0, skippedReason: 'no_active_devices' });
    expect(webpush.sendNotification).not.toHaveBeenCalled();
  });

  it('não inventa agendamento quando não há provedor e a escrita falha', async () => {
    vi.mocked(sbRest).mockImplementation(async path => {
      if (path === 'personal_os_jobs') throw new Error('offline');
      return [] as never;
    });
    const result = await scheduleAiOwnerNotification({senderAgent:'Medusa',title:'Teste',body:'Teste',sendNow:true});
    expect(result).toMatchObject({ok:false,deliveredImmediately:false});
    expect(result.scheduledAt).toBeUndefined();
  });

  it('keeps an immediate AI reminder queued and does not claim delivery', async () => {
    const result = await scheduleAiOwnerNotification({ senderAgent: 'Medusa', title: 'Lembrete', body: 'Abra o Medusa', sendNow: true });
    expect(result.deliveredImmediately).toBe(false);
    expect(sbRest).toHaveBeenCalledWith('personal_os_jobs', expect.objectContaining({
      body: expect.objectContaining({ status: 'queued', completed_at: null }),
    }));
    expect(webpush.sendNotification).not.toHaveBeenCalled();
  });

  it.each([[1, 'queued', 1, 0], [3, 'dead_letter', 0, 1]] as const)(
    'handles attempt %i as %s instead of done', async (attempts, status, retried, deadLettered) => {
      vi.mocked(sbRest).mockImplementation(async (path) => {
        if (String(path).includes('claim_personal_os_jobs')) return [{
          id: 'job-1', title: 'Lembrete', body: 'Abra o Medusa', attempts, max_attempts: 3,
        }] as never;
        return [] as never;
      });
      const response = await POST(new NextRequest('http://localhost/api/personal-os/jobs/run', {
        method: 'POST', headers: { authorization: 'Bearer test-cron' },
      }));
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ done: 0, retried, deadLettered });
      expect(sbRest).toHaveBeenCalledWith('/rest/v1/personal_os_jobs?id=eq.job-1', expect.objectContaining({
        body: expect.objectContaining({ status, last_error: 'no_active_devices' }),
      }));
      expect(webpush.sendNotification).not.toHaveBeenCalled();
    },
  );
});

import { sanitizeLockscreenNotification, adjustForQuietHoursBrt } from '../notificationRouter';

it.each(['R$ 1234,56', 'R$ 1.234.567,80', '12345 reais', 'BRL 1987.54'])('oculta todo o valor %s', amount => {
  const safe = sanitizeLockscreenNotification(amount, amount);
  expect(safe.title + safe.body).not.toMatch(/\d/);
});

it('adia aviso comum às 22h em Brasília e preserva urgência crítica', () => {
  const night = new Date('2027-01-06T01:00:00Z');
  expect(adjustForQuietHoursBrt(night).scheduledAt.toISOString()).toBe('2027-01-06T10:15:00.000Z');
  expect(adjustForQuietHoursBrt(night, 'critical').scheduledAt).toEqual(night);
});

it('prioriza celular e não repete envio aceito após erro de registro', async () => {
  vi.stubEnv('NEXT_PUBLIC_VAPID_PUBLIC_KEY', 'public-test');
  vi.stubEnv('VAPID_PRIVATE_KEY', 'private-test');
  try {
    vi.mocked(sbRest).mockResolvedValueOnce([{device_label:'Windows',endpoint:'pc'}, {device_label:'Android',endpoint:'phone'}])
      .mockRejectedValueOnce(new Error('offline')).mockResolvedValue([]);
    const result = await sendWebPushToOwnerDevices({title:'Teste',body:'Aviso',jobId:'id'});
    expect(result).toEqual({ok:true,sent:2,failed:0});
    expect(vi.mocked(webpush.sendNotification).mock.calls.map(([sub])=>sub.endpoint)).toEqual(['phone','pc']);
  } finally { vi.unstubAllEnvs(); }
});
