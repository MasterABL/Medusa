import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { listCircuitBreakerSnapshots } from '@/lib/reliability/resilienceEngine';
import { getGeminiApiKeyFromEnv } from '@/lib/ai/modelRegistry';
import { getSpotifyStatus } from '@/lib/spotify/spotifyClient';
import { hasSpotifyConnection } from '@/lib/spotify/spotifyConnection';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

export type IntegrationHealthStatus = 'healthy' | 'degraded' | 'action_required' | 'disconnected';

export interface IntegrationHealthItem {
  id: string;
  label: string;
  status: IntegrationHealthStatus;
  lastSyncAt: string | null;
  autoRecoverable: boolean;
  humanActionHint: string | null;
  detail: string;
}

/**
 * Health Check centralizado de integrações e bastidores do Medusa.
 * Contrato estável também consumível pela frente Motion Experience (Codex) para
 * refletir estado real de conexão/sincronização sem vazar segredos.
 */
export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  const nowMs = Date.now();
  const [googleRows, pushRows, androidRows, jobRows, errorRows] = await Promise.all([
    sbRest<Array<{ status?: string; last_sync_at?: string | null; last_error?: string | null }>>(
      `google_oauth_connections?owner_key=eq.${FINANCE_OWNER_KEY}&select=status,last_sync_at,last_error&limit=1`,
    ).catch(() => []),
    sbRest<Array<{ id: string; device_label?: string; is_active?: boolean; last_sent_at?: string | null; last_error?: string | null }>>(
      `personal_push_subscriptions?owner_key=eq.${FINANCE_OWNER_KEY}&is_active=eq.true&select=id,device_label,is_active,last_sent_at,last_error&limit=10`,
    ).catch(() => []),
    sbRest<Array<{ id: string; device_name?: string; last_seen_at?: string | null; is_active?: boolean }>>(
      `android_device_links?owner_key=eq.${FINANCE_OWNER_KEY}&is_active=eq.true&select=id,device_name,last_seen_at,is_active&limit=5`,
    ).catch(() => []),
    sbRest<Array<{ status?: string; created_at?: string }>>(
      `personal_os_jobs?owner_key=eq.${FINANCE_OWNER_KEY}&status=in.(queued,dead_letter)&select=status,created_at&limit=30`,
    ).catch(() => []),
    sbRest<Array<{ id: string; source?: string; created_at?: string }>>(
      `medusa_client_errors?owner_key=eq.${FINANCE_OWNER_KEY}&created_at=gte.${encodeURIComponent(
        new Date(nowMs - 24 * 60 * 60 * 1000).toISOString(),
      )}&select=id,source,created_at&limit=20`,
    ).catch(() => []),
  ]);

  const integrations: IntegrationHealthItem[] = [];

  // 1) Google (Calendar / Gmail / Tasks)
  const g = googleRows[0];
  if (!g || g.status !== 'connected') {
    integrations.push({
      id: 'google',
      label: 'Google (Agenda, Gmail e Tarefas)',
      status: 'disconnected',
      lastSyncAt: g?.last_sync_at || null,
      autoRecoverable: false,
      humanActionHint: 'Reconecte sua conta Google em Configurações.',
      detail: g?.last_error ? 'Desconectado com erro de autorização.' : 'Conta Google não conectada.',
    });
  } else {
    const staleSync = g.last_sync_at ? nowMs - Date.parse(g.last_sync_at) > 6 * 60 * 60 * 1000 : true;
    integrations.push({
      id: 'google',
      label: 'Google (Agenda, Gmail e Tarefas)',
      status: g.last_error ? 'degraded' : staleSync ? 'degraded' : 'healthy',
      lastSyncAt: g.last_sync_at || null,
      autoRecoverable: true,
      humanActionHint: g.last_error ? 'Se persistir, reconecte a conta Google.' : null,
      detail: g.last_error ? 'Última sincronização teve aviso; será tentada novamente.' : staleSync ? 'Sincronização aguardando próximo pulso.' : 'Conectado e atualizado.',
    });
  }

  // 2) Medusa Vivo (Web Push + Fila de Jobs)
  const deadLetters = jobRows.filter((j) => j.status === 'dead_letter').length;
  const queuedJobs = jobRows.filter((j) => j.status === 'queued').length;
  const hasMobilePush = pushRows.some((s) => /android|iphone|xiaomi|mobile/i.test(s.device_label || ''));
  integrations.push({
    id: 'medusa_vivo',
    label: 'Medusa Vivo (Notificações)',
    status: pushRows.length === 0 ? 'action_required' : deadLetters > 0 ? 'degraded' : 'healthy',
    lastSyncAt: pushRows.map((p) => p.last_sent_at).filter(Boolean).sort().reverse()[0] || null,
    autoRecoverable: pushRows.length > 0,
    humanActionHint:
      pushRows.length === 0
        ? 'Ative as notificações no celular ou notebook em Configurações.'
        : !hasMobilePush
          ? 'Cadastre também o celular nas notificações para priorizar o Xiaomi.'
          : null,
    detail: `${pushRows.length} dispositivo(s) Web Push · ${queuedJobs} na fila · ${deadLetters} em recuperação.`,
  });

  // 3) Android / Xiaomi
  const latestAndroid = androidRows.map((a) => a.last_seen_at).filter(Boolean).sort().reverse()[0] || null;
  const androidStale = latestAndroid ? nowMs - Date.parse(latestAndroid) > 24 * 60 * 60 * 1000 : true;
  integrations.push({
    id: 'android',
    label: 'App Android (Xiaomi)',
    status: androidRows.length === 0 ? 'disconnected' : androidStale ? 'degraded' : 'healthy',
    lastSyncAt: latestAndroid,
    autoRecoverable: androidRows.length > 0,
    humanActionHint: androidRows.length === 0 ? 'Pareie o aplicativo Medusa Android no Xiaomi.' : null,
    detail: `${androidRows.length} vínculo(s) ativo(s).`,
  });

  // 4) Spotify (estado real da conexão sem expor tokens)
  const spotifyCfg = getSpotifyStatus();
  let spotifyConnected = false;
  let spotifyCheckFailed = false;
  if (spotifyCfg.configured) {
    try {
      spotifyConnected = await hasSpotifyConnection();
    } catch {
      spotifyCheckFailed = true;
    }
  }
  integrations.push({
    id: 'spotify',
    label: 'Spotify',
    status: !spotifyCfg.configured
      ? 'disconnected'
      : spotifyCheckFailed
        ? 'degraded'
        : spotifyConnected
          ? 'healthy'
          : 'disconnected',
    lastSyncAt: null,
    autoRecoverable: spotifyCfg.configured && spotifyCheckFailed,
    humanActionHint: !spotifyCfg.configured
      ? 'Configure as credenciais do Spotify no servidor.'
      : spotifyCheckFailed
        ? 'Tente novamente em instantes.'
        : !spotifyConnected
          ? 'Conecte sua conta Spotify em Configurações.'
          : null,
    detail: !spotifyCfg.configured
      ? 'Spotify não configurado neste ambiente.'
      : spotifyCheckFailed
        ? 'Não foi possível verificar a conexão agora.'
        : spotifyConnected
          ? 'Conta Spotify conectada.'
          : 'Conta Spotify desconectada.',
  });

  // 5) Provedores de IA (apenas presença de configuração, zero segredo!)
  const aiConfigured = [
    Boolean(getGeminiApiKeyFromEnv()),
    Boolean((process.env.OPENROUTER_API_KEY || '').trim()),
    Boolean((process.env.GROQ_API_KEY || process.env.GROK_API_KEY || '').trim()),
    Boolean((process.env.OPENAI_API_KEY || process.env.OpenAI_api_key || '').trim()),
  ].filter(Boolean).length;
  integrations.push({
    id: 'ai_providers',
    label: 'Provedores de IA',
    status: aiConfigured >= 2 ? 'healthy' : aiConfigured === 1 ? 'degraded' : 'action_required',
    lastSyncAt: new Date(nowMs).toISOString(),
    autoRecoverable: aiConfigured >= 1,
    humanActionHint: aiConfigured === 0 ? 'Configure ao menos uma chave de IA na Vercel.' : null,
    detail: `${aiConfigured} provedor(es) configurados com fallback automático.`,
  });

  const overallStatus: IntegrationHealthStatus = integrations.some((i) => i.status === 'action_required')
    ? 'action_required'
    : integrations.some((i) => i.status === 'degraded' || i.status === 'disconnected')
      ? 'degraded'
      : 'healthy';

  return NextResponse.json(
    {
      ok: true,
      overallStatus,
      checkedAt: new Date(nowMs).toISOString(),
      recentClientErrors24h: errorRows.length,
      integrations,
      circuitBreakers: listCircuitBreakerSnapshots(),
    },
    { headers: NO_STORE },
  );
}
