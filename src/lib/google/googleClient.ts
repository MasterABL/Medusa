/**
 * MEDUSA — Cliente Oficial Google OAuth 2.0 (Fase 4)
 *
 * Conecta Gmail, Google Calendar e Google Tasks diretamente pelas APIs oficiais do Google,
 * com PKCE S256, state anti-CSRF, refresh automático e tokens criptografados (AES-256-GCM)
 * no Supabase (RLS fail-closed, service_role apenas no servidor).
 */

import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { decryptOAuthToken, encryptOAuthToken } from './tokenCrypto';
import {
  fromGoogleCalendarEvent,
  type GoogleCalendarApiEvent,
} from '@/domains/calendar/providers';

export const GOOGLE_OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/tasks',
] as const;

export type EmailPriorityBucket = 'urgente' | 'acao' | 'arquivar' | 'excluir';

export interface GoogleConnectionRow {
  owner_key: string;
  google_email: string | null;
  scopes: string[];
  access_token_enc: string | null;
  refresh_token_enc: string | null;
  token_expires_at: string | null;
  status: 'connected' | 'needs_reauth' | 'disconnected' | 'error';
  calendar_sync_token: string | null;
  gmail_history_id: string | null;
  last_sync_at: string | null;
  last_error: string | null;
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    (process.env.GOOGLE_OAUTH_CLIENT_ID || '').trim() &&
      (process.env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim(),
  );
}

export function getGoogleRedirectUri(requestOrigin?: string): string {
  const explicit = (process.env.GOOGLE_OAUTH_REDIRECT_URI || '').trim();
  if (explicit) return explicit;
  const base = (requestOrigin || process.env.NEXT_PUBLIC_APP_URL || 'https://medusa-livid-iota.vercel.app').replace(
    /\/+$/,
    '',
  );
  return `${base}/api/google/oauth/callback`;
}

export function buildGoogleAuthUrl(params: {
  state: string;
  codeChallenge: string;
  redirectUri: string;
}): string {
  const clientId = (process.env.GOOGLE_OAUTH_CLIENT_ID || '').trim();
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', params.redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', GOOGLE_OAUTH_SCOPES.join(' '));
  url.searchParams.set('access_type', 'offline');
  url.searchParams.set('prompt', 'consent');
  url.searchParams.set('include_granted_scopes', 'true');
  url.searchParams.set('state', params.state);
  url.searchParams.set('code_challenge', params.codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  return url.toString();
}

export interface GoogleTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  token_type?: string;
  error?: string;
  error_description?: string;
}

const GOOGLE_FETCH_TIMEOUT_MS = 12_000;

function googleFetch(url: string, init: RequestInit = {}): Promise<Response> {
  return fetch(url, {
    ...init,
    cache: 'no-store',
    signal: init.signal ?? AbortSignal.timeout(GOOGLE_FETCH_TIMEOUT_MS),
  });
}

export async function exchangeGoogleCode(params: {
  code: string;
  codeVerifier: string;
  redirectUri: string;
}): Promise<GoogleTokenResponse> {
  const clientId = (process.env.GOOGLE_OAUTH_CLIENT_ID || '').trim();
  const clientSecret = (process.env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim();
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    code: params.code,
    code_verifier: params.codeVerifier,
    redirect_uri: params.redirectUri,
    grant_type: 'authorization_code',
  });

  const res = await googleFetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  const data = (await res.json().catch(() => ({}))) as GoogleTokenResponse;
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || `Google token HTTP ${res.status}`);
  }
  return data;
}

export async function fetchGoogleUserEmail(accessToken: string): Promise<string | null> {
  const res = await googleFetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return null;
  const data = (await res.json().catch(() => ({}))) as { email?: string };
  return typeof data.email === 'string' ? data.email : null;
}

export async function getGoogleConnection(
  ownerKey = FINANCE_OWNER_KEY,
): Promise<GoogleConnectionRow | null> {
  const rows = await sbRest<GoogleConnectionRow[]>(
    `google_oauth_connections?owner_key=eq.${encodeURIComponent(ownerKey)}&limit=1`,
  ).catch(() => []);
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

export async function saveGoogleConnectionTokens(params: {
  ownerKey?: string;
  googleEmail: string | null;
  accessToken: string;
  refreshToken?: string | null;
  expiresInSeconds?: number;
  scopes: string[];
}): Promise<void> {
  const ownerKey = params.ownerKey || FINANCE_OWNER_KEY;
  const existing = await getGoogleConnection(ownerKey);
  const expiresAt = new Date(Date.now() + Math.max(60, (params.expiresInSeconds || 3600) - 60) * 1000).toISOString();

  await sbRest('google_oauth_connections?on_conflict=owner_key', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: {
      owner_key: ownerKey,
      google_email: params.googleEmail || existing?.google_email || null,
      scopes: params.scopes.length > 0 ? params.scopes : existing?.scopes || [],
      access_token_enc: encryptOAuthToken(params.accessToken),
      refresh_token_enc: params.refreshToken
        ? encryptOAuthToken(params.refreshToken)
        : existing?.refresh_token_enc || null,
      token_expires_at: expiresAt,
      status: 'connected',
      last_error: null,
      updated_at: new Date().toISOString(),
    },
  });
}

export async function getValidGoogleAccessToken(
  ownerKey = FINANCE_OWNER_KEY,
): Promise<{ accessToken: string; conn: GoogleConnectionRow }> {
  const conn = await getGoogleConnection(ownerKey);
  if (!conn || conn.status === 'disconnected' || !conn.access_token_enc) {
    throw new Error('Conta Google não conectada.');
  }

  const expiresMs = conn.token_expires_at ? Date.parse(conn.token_expires_at) : 0;
  if (expiresMs > Date.now() + 120_000) {
    return { accessToken: decryptOAuthToken(conn.access_token_enc), conn };
  }

  if (!conn.refresh_token_enc) {
    await sbRest(`google_oauth_connections?owner_key=eq.${encodeURIComponent(ownerKey)}`, {
      method: 'PATCH',
      prefer: 'return=minimal',
      body: {
        status: 'needs_reauth',
        last_error: 'Refresh token ausente — reconecte sua conta Google.',
        updated_at: new Date().toISOString(),
      },
    });
    throw new Error('Sessão Google expirada — reconecte sua conta nas Configurações.');
  }

  const refreshToken = decryptOAuthToken(conn.refresh_token_enc);
  const clientId = (process.env.GOOGLE_OAUTH_CLIENT_ID || '').trim();
  const clientSecret = (process.env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim();

  const res = await googleFetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }).toString(),
    cache: 'no-store',
  });

  const data = (await res.json().catch(() => ({}))) as GoogleTokenResponse;
  if (!res.ok || !data.access_token) {
    const needsReauth = data.error === 'invalid_grant' || res.status === 400 || res.status === 401;
    await sbRest(`google_oauth_connections?owner_key=eq.${encodeURIComponent(ownerKey)}`, {
      method: 'PATCH',
      prefer: 'return=minimal',
      body: {
        status: needsReauth ? 'needs_reauth' : 'error',
        last_error: data.error_description || data.error || `Refresh HTTP ${res.status}`,
        updated_at: new Date().toISOString(),
      },
    });
    throw new Error('Não foi possível renovar o token Google — reconecte nas Configurações.');
  }

  const nextExpiresAt = new Date(Date.now() + Math.max(60, (data.expires_in || 3600) - 60) * 1000).toISOString();
  await sbRest(`google_oauth_connections?owner_key=eq.${encodeURIComponent(ownerKey)}`, {
    method: 'PATCH',
    prefer: 'return=minimal',
    body: {
      access_token_enc: encryptOAuthToken(data.access_token),
      token_expires_at: nextExpiresAt,
      status: 'connected',
      last_error: null,
      updated_at: new Date().toISOString(),
    },
  });

  return {
    accessToken: data.access_token,
    conn: { ...conn, status: 'connected', token_expires_at: nextExpiresAt },
  };
}

export function isSecurityCodeEmail(subject: string, snippet: string, from: string): boolean {
  const hay = `${from} ${subject} ${snippet}`.toLowerCase();
  return /(security code|verification code|c[óo]digo de verifica|c[óo]digo de seguran|one-time|otp|2fa|sign-?in code|vercel.*code|openai.*code)/.test(
    hay,
  );
}

export function sanitizeEmailText(text: string, isSecCode: boolean): string {
  if (!isSecCode) return text;
  return text.replace(/\b\d{4,8}\b/g, '[código oculto]');
}

export function classifyGmailPriorityBucket(input: {
  from: string;
  subject: string;
  snippet: string;
  labels?: string[];
}): EmailPriorityBucket {
  const subjectLower = (input.subject || '').toLowerCase();
  const hay = `${input.from} ${input.subject} ${input.snippet}`.toLowerCase();
  const labels = input.labels || [];

  // 1. Mensagens internas do Conselho [IA-HUB] nunca poluem o balde Urgente
  if (/\[ia-?hub\]/.test(subjectLower) || /ia-hub\s*2\.?1/.test(subjectLower)) {
    return 'arquivar';
  }

  // 2. Códigos de segurança/OTP (Vercel, OpenAI, GitHub, Google) são avisos descartáveis, nunca ação/urgente
  if (isSecurityCodeEmail(input.subject, input.snippet, input.from)) {
    return 'arquivar';
  }

  // A receipt can include a marketing footer. Do not recommend deleting it.
  if (/\b(nota fiscal|danfe|nf-?e|nfs-?e|comprovante de pagamento)\b/i.test(subjectLower)) {
    return 'acao';
  }
  if (/\b(fatura|boleto|inscri[çc][ãa]o|matr[íi]cula)\b.*\b(vencid[oa]|vence hoje|prazo final|atrasad[oa])\b/.test(subjectLower)) {
    return 'urgente';
  }

  // 3. Promoções e newsletters (respeita labels reais do Gmail primeiro!)
  if (
    labels.includes('CATEGORY_PROMOTIONS') ||
    labels.includes('CATEGORY_SOCIAL') ||
    /(pinterest|chess\.com|prime video|promo[çc][ãa]o|oferta|desconto|cupom|black friday|unsubscribe|descadastrar|newsletter|vagas? recomendadas|linkedin.*alert)/.test(
      hay,
    )
  ) {
    return 'excluir';
  }

  // 4. Urgente real (saúde, trabalho, faculdade, prazos críticos)
  if (
    /(toppan|\brh\b|\bciee\b|cruzeiro do sul|\bunicid\b|m[eé]dico|laudo|exame|consulta|holerite|efetiva[çc][ãa]o|\bprova\b|matr[íi]cula|processo seletivo|prazo.*(hoje|amanh[ãa]|48h)|\[decisao-humana\])/.test(
      hay,
    )
  ) {
    return 'urgente';
  }

  // 5. Financeiro real (com fronteira de palavra \binter\b para nunca casar Pinterest/internet!)
  if (/(\bbanco inter\b|\binter\b|nubank|picpay|\bfatura\b|\bboleto\b|vencimento|\bpix\b|comprovante)/.test(hay)) {
    return 'acao';
  }

  if (labels.includes('CATEGORY_UPDATES') || labels.includes('CATEGORY_FORUMS')) {
    return 'arquivar';
  }

  // Default seguro: informativo/arquivar (nunca despejar tudo em "Precisa de ação")
  return 'arquivar';
}

// Only publish a cursor after all pages have been validated and written.
async function googlePages<T extends {id?: string}>(base: URL, accessToken:string) {
  const url = new URL(base);
  const seen = new Set<string>();
  const rows = new Map<string,T>();
  for (let page=0; page<40; page++) {
    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` }, cache:'no-store',
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) throw new PageError(res.status);
    const data = await res.json();
    if (!data || typeof data !== 'object' || Array.isArray(data) ||
        (data.items !== undefined && !Array.isArray(data.items))) throw new Error('Página Google inválida');
    for (const item of data.items ?? []) {
      if (typeof item?.id !== 'string' || !item.id) throw new Error('Item Google sem identificação');
      rows.set(item.id,item);
    }
    const token = data.nextPageToken;
    if (token === undefined || token === '') return {
      items: Array.from(rows.values()),
      nextSyncToken: typeof data.nextSyncToken === 'string' && data.nextSyncToken || null,
    };
    if (typeof token !== 'string' || seen.has(token)) throw new Error('Paginação Google inválida');
    seen.add(token);
    url.searchParams.set('pageToken', token);
  }
  throw new Error('Limite de páginas atingido. Sincronização incompleta.');
}

class PageError extends Error {
  constructor(readonly status:number) { super(`Google HTTP ${status}`); }
}

export async function syncGoogleCalendar(
  ownerKey: string,
  accessToken: string,
  existingSyncToken?: string | null,
): Promise<{ synced: number; nextSyncToken: string | null }> {
  const read = (token?: string | null) => {
    const url = new URL('https://www.googleapis.com/calendar/v3/calendars/primary/events');
    url.searchParams.set('maxResults', '250');
    url.searchParams.set('singleEvents', 'true');
    if (token) {
      url.searchParams.set('syncToken',token);
    } else {
      const now = Date.now();
      url.searchParams.set('orderBy', 'startTime');
      url.searchParams.set('timeMin', new Date(now - 7 * 86400000).toISOString());
      url.searchParams.set('timeMax', new Date(now + 45 * 86400000).toISOString());
    }
    return googlePages<GoogleCalendarApiEvent & {htmlLink?:string}>(url,accessToken);
  };
  const {items, nextSyncToken} = await read(existingSyncToken).catch(err => {
    if (existingSyncToken && err instanceof PageError && err.status === 410) return read(null);
    throw err;
  });
  const nowIso = new Date().toISOString();

  const rows = items
    .filter((ev) => ev && ev.id && (ev.start?.dateTime || ev.start?.date || ev.status === 'cancelled'))
    .map((ev) => {
      const canonical = fromGoogleCalendarEvent(ev, {
        calendarLabel: 'Google Calendar',
        observedAt: nowIso,
      });
      return {
        id: canonical.id,
        owner_key: ownerKey,
        external_id: ev.id,
        calendar_id: 'primary',
        title: canonical.title,
        description: canonical.description || null,
        location: canonical.location || null,
        start_iso: canonical.start || nowIso.slice(0, 10),
        end_iso: canonical.end || null,
        all_day: Boolean(canonical.allDay),
        status: canonical.status,
        html_link: ev.htmlLink || null,
        updated_at: nowIso,
      };
    });

  if (rows.length > 0) {
    await sbRest('google_synced_events?on_conflict=id', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: rows,
    });
  }

  return { synced: rows.length, nextSyncToken };
}

interface GmailMessageMeta {
  id: string;
  threadId: string;
  snippet?: string;
  internalDate?: string;
  labelIds?: string[];
  historyId?: string;
  payload?: {
    headers?: Array<{ name?: string; value?: string }>;
  };
}

function getHeader(meta: GmailMessageMeta, name: string): string {
  const found = meta.payload?.headers?.find(
    (h) => (h.name || '').toLowerCase() === name.toLowerCase(),
  );
  return (found?.value || '').trim();
}

export async function syncGoogleGmail(
  ownerKey: string,
  accessToken: string,
): Promise<{ synced: number; historyId: string | null }> {
  const listUrl = new URL('https://gmail.googleapis.com/gmail/v1/users/me/messages');
  listUrl.searchParams.set('maxResults', '25');
  listUrl.searchParams.set('q', 'in:inbox newer_than:21d');

  const listRes = await googleFetch(listUrl.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!listRes.ok) {
    throw new Error(`Gmail list HTTP ${listRes.status}`);
  }
  const listData = (await listRes.json()) as {
    messages?: Array<{ id: string; threadId: string }>;
  };
  const refs = Array.isArray(listData.messages) ? listData.messages.slice(0, 25) : [];

  if (refs.length === 0) {
    return { synced: 0, historyId: null };
  }

  const metas = await Promise.all(
    refs.map(async (ref) => {
      const u = new URL(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(ref.id)}`);
      u.searchParams.set('format', 'metadata');
      u.searchParams.append('metadataHeaders', 'From');
      u.searchParams.append('metadataHeaders', 'Subject');
      u.searchParams.append('metadataHeaders', 'Date');
      const r = await fetch(u.toString(), {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`Gmail HTTP ${r.status}`);
      return (await r.json()) as GmailMessageMeta;
    }),
  );

  const validMetas = metas.filter((m): m is GmailMessageMeta => Boolean(m && m.id));
  const nowIso = new Date().toISOString();
  let maxHistoryId: string | null = null;

  const rows = validMetas.map((m) => {
    if (m.historyId && /^\d+$/.test(m.historyId) && (!maxHistoryId || BigInt(m.historyId) > BigInt(maxHistoryId))) {
      maxHistoryId = m.historyId;
    }
    const from = getHeader(m, 'From') || 'Remetente desconhecido';
    const subject = getHeader(m, 'Subject') || '(sem assunto)';
    const snippet = (m.snippet || '').trim();
    const labels = Array.isArray(m.labelIds) ? m.labelIds : [];
    const receivedMs = m.internalDate ? Number(m.internalDate) : Date.now();
    const receivedAt = Number.isFinite(receivedMs)
      ? new Date(receivedMs).toISOString()
      : nowIso;
    const bucket = classifyGmailPriorityBucket({ from, subject, snippet, labels });

    return {
      id: `gmail:${m.id}`,
      owner_key: ownerKey,
      message_id: m.id,
      thread_id: m.threadId,
      from_header: from,
      subject,
      snippet,
      received_at: receivedAt,
      labels,
      is_unread: labels.includes('UNREAD'),
      priority_bucket: bucket,
      gmail_url: `https://mail.google.com/mail/u/0/#inbox/${m.threadId}`,
      updated_at: nowIso,
    };
  });

  if (rows.length > 0) {
    await sbRest('google_synced_emails?on_conflict=id', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: rows,
    });
  }

  return { synced: rows.length, historyId: maxHistoryId };
}

interface GoogleTaskApiItem {
  id: string;
  title?: string;
  notes?: string;
  due?: string;
  status?: 'needsAction' | 'completed';
}

export async function syncGoogleTasks(
  ownerKey: string,
  accessToken: string,
): Promise<{ synced: number }> {
  const url = new URL('https://tasks.googleapis.com/tasks/v1/lists/@default/tasks');
  url.searchParams.set('showCompleted', 'false');
  url.searchParams.set('showHidden', 'false');
  url.searchParams.set('maxResults', '50');

  const {items} = await googlePages<GoogleTaskApiItem>(url,accessToken);
  const nowIso = new Date().toISOString();

  const rows = items
    .filter((t) => t && t.id && (t.title || '').trim())
    .map((t) => ({
      id: `gtask:${t.id}`,
      owner_key: ownerKey,
      external_id: t.id,
      tasklist_id: '@default',
      title: (t.title || '').trim(),
      notes: t.notes || null,
      due_iso: t.due || null,
      status: t.status || 'needsAction',
      updated_at: nowIso,
    }));

  if (rows.length > 0) {
    await sbRest('google_synced_tasks?on_conflict=id', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: rows,
    });
  }

  return { synced: rows.length };
}

export async function syncAllGoogleSources(ownerKey = FINANCE_OWNER_KEY): Promise<{
  ok: boolean;
  eventsSynced: number;
  emailsSynced: number;
  tasksSynced: number;
  errors: string[];
}> {
  const { accessToken, conn } = await getValidGoogleAccessToken(ownerKey);
  const errors: string[] = [];

  let eventsSynced = 0;
  let emailsSynced = 0;
  let tasksSynced = 0;
  let nextSyncToken = conn.calendar_sync_token;
  let nextHistoryId = conn.gmail_history_id;

  const [calRes, mailRes, tasksRes] = await Promise.allSettled([
    syncGoogleCalendar(ownerKey, accessToken, conn.calendar_sync_token),
    syncGoogleGmail(ownerKey, accessToken),
    syncGoogleTasks(ownerKey, accessToken),
  ]);

  if (calRes.status === 'fulfilled') {
    eventsSynced = calRes.value.synced;
    nextSyncToken = calRes.value.nextSyncToken;
  } else {
    errors.push('Agenda indisponível');
  }

  if (mailRes.status === 'fulfilled') {
    emailsSynced = mailRes.value.synced;
    if (mailRes.value.historyId) nextHistoryId = mailRes.value.historyId;
  } else {
    errors.push('Gmail indisponível');
  }

  if (tasksRes.status === 'fulfilled') {
    tasksSynced = tasksRes.value.synced;
  } else {
    errors.push('Tasks indisponível');
  }

  await sbRest(`google_oauth_connections?owner_key=eq.${encodeURIComponent(ownerKey)}`, {
    method: 'PATCH',
    prefer: 'return=minimal',
    body: {
      calendar_sync_token: nextSyncToken,
      gmail_history_id: nextHistoryId,
      ...(errors.length === 0 ? {last_sync_at: new Date().toISOString()} : {}),
      last_error: errors.length > 0 ? errors.join(' | ') : null,
      updated_at: new Date().toISOString(),
    },
  });

  return {
    ok: errors.length === 0,
    eventsSynced,
    emailsSynced,
    tasksSynced,
    errors,
  };
}

function decodeGmailBase64Url(input?: string): string {
  if (!input) return '';
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(normalized, 'base64').toString('utf8');
}

interface GmailPart {
  mimeType?: string;
  body?: { data?: string };
  parts?: GmailPart[];
}

function extractPlainBodyFromPayload(payload?: GmailPart): string {
  if (!payload) return '';
  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    return decodeGmailBase64Url(payload.body.data);
  }
  if (Array.isArray(payload.parts)) {
    for (const part of payload.parts) {
      const found = extractPlainBodyFromPayload(part);
      if (found) return found;
    }
  }
  if (payload.body?.data) {
    const raw = decodeGmailBase64Url(payload.body.data);
    return raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  return '';
}

async function ensureGmailLabelId(accessToken: string, labelName: string): Promise<string> {
  const listRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/labels', {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: 'no-store',
  });
  if (listRes.ok) {
    const data = (await listRes.json()) as { labels?: Array<{ id?: string; name?: string }> };
    const existing = (data.labels || []).find(
      (l) => l.name?.toLowerCase() === labelName.toLowerCase() && l.id,
    );
    if (existing?.id) return existing.id;
  }

  // Se for subpasta (ex.: Financeiro/Notas Fiscais), garante o pai primeiro
  if (labelName.includes('/')) {
    const parent = labelName.split('/')[0].trim();
    if (parent) {
      await ensureGmailLabelId(accessToken, parent).catch(() => null);
    }
  }

  const createRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/labels', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: labelName,
      labelListVisibility: 'labelShow',
      messageListVisibility: 'show',
    }),
    cache: 'no-store',
  });
  if (!createRes.ok) {
    throw new Error(`Gmail create label '${labelName}' HTTP ${createRes.status}`);
  }
  const created = (await createRes.json()) as { id?: string };
  if (!created.id) throw new Error(`Gmail não retornou ID para a pasta '${labelName}'.`);
  return created.id;
}

export type GmailActionOp =
  | 'ler'
  | 'arquivar'
  | 'excluir'
  | 'mover_pasta'
  | 'marcar_lido'
  | 'marcar_nao_lido';

export async function performGmailAction(
  messageId: string,
  op: GmailActionOp,
  ownerKey = FINANCE_OWNER_KEY,
  labelName?: string,
): Promise<{ ok: boolean; body?: string; message?: string; isUnread?: boolean }> {
  const { accessToken } = await getValidGoogleAccessToken(ownerKey);
  const cleanId = messageId.replace(/^gmail:/, '');

  if (op === 'ler') {
    const res = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(cleanId)}?format=full`,
      { headers: { Authorization: `Bearer ${accessToken}` }, cache: 'no-store' },
    );
    if (!res.ok) throw new Error(`Gmail read HTTP ${res.status}`);
    const data = (await res.json()) as { snippet?: string; payload?: GmailPart };
    const text = extractPlainBodyFromPayload(data.payload) || data.snippet || '';
    return { ok: true, body: text.slice(0, 6000) };
  }

  if (op === 'marcar_lido' || op === 'marcar_nao_lido') {
    const markUnread = op === 'marcar_nao_lido';
    const res = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(cleanId)}/modify`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(
          markUnread ? { addLabelIds: ['UNREAD'] } : { removeLabelIds: ['UNREAD'] },
        ),
        cache: 'no-store',
      },
    );
    if (!res.ok) throw new Error(`Gmail ${op} HTTP ${res.status}`);
    await sbRest(
      `google_synced_emails?owner_key=eq.${encodeURIComponent(ownerKey)}&message_id=eq.${encodeURIComponent(cleanId)}`,
      {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: { is_unread: markUnread },
      },
    ).catch(() => null);
    return {
      ok: true,
      isUnread: markUnread,
      message: markUnread ? 'Marcado como não lido no Gmail.' : 'Marcado como lido no Gmail.',
    };
  }

  if (op === 'mover_pasta') {
    const folder = (labelName || 'Financeiro/Notas Fiscais').trim().slice(0, 80);
    const labelId = await ensureGmailLabelId(accessToken, folder);
    const res = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(cleanId)}/modify`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ addLabelIds: [labelId], removeLabelIds: ['INBOX'] }),
        cache: 'no-store',
      },
    );
    if (!res.ok) throw new Error(`Gmail move to '${folder}' HTTP ${res.status}`);
    await sbRest(
      `google_synced_emails?owner_key=eq.${encodeURIComponent(ownerKey)}&message_id=eq.${encodeURIComponent(cleanId)}`,
      { method: 'DELETE', prefer: 'return=minimal' },
    ).catch(() => null);
    return { ok: true, message: `Movido para a pasta "${folder}" no Gmail.` };
  }

  if (op === 'arquivar') {
    const res = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(cleanId)}/modify`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ removeLabelIds: ['INBOX'] }),
        cache: 'no-store',
      },
    );
    if (!res.ok) throw new Error(`Gmail archive HTTP ${res.status}`);
    await sbRest(
      `google_synced_emails?owner_key=eq.${encodeURIComponent(ownerKey)}&message_id=eq.${encodeURIComponent(cleanId)}`,
      { method: 'DELETE', prefer: 'return=minimal' },
    ).catch(() => null);
    return { ok: true, message: 'Mensagem arquivada direto no Gmail.' };
  }

  const res = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(cleanId)}/trash`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    },
  );
  if (!res.ok) throw new Error(`Gmail trash HTTP ${res.status}`);
  await sbRest(
    `google_synced_emails?owner_key=eq.${encodeURIComponent(ownerKey)}&message_id=eq.${encodeURIComponent(cleanId)}`,
    { method: 'DELETE', prefer: 'return=minimal' },
  ).catch(() => null);
  return { ok: true, message: 'Mensagem movida para a lixeira do Gmail.' };
}

export async function disconnectGoogleAccount(ownerKey = FINANCE_OWNER_KEY): Promise<void> {
  const conn = await getGoogleConnection(ownerKey);
  if (conn?.refresh_token_enc) {
    try {
      const token = decryptOAuthToken(conn.refresh_token_enc);
      await googleFetch('https://oauth2.googleapis.com/revoke', {
        body: new URLSearchParams({token}),
        method: 'POST',
      });
    } catch {
      // Best-effort revoke; ainda assim limpamos localmente
    }
  }

  await sbRest('google_oauth_connections?on_conflict=owner_key', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: {
      owner_key: ownerKey,
      google_email: null,
      scopes: [],
      access_token_enc: null,
      refresh_token_enc: null,
      token_expires_at: null,
      status: 'disconnected',
      calendar_sync_token: null,
      gmail_history_id: null,
      last_error: null,
      updated_at: new Date().toISOString(),
    },
  });
}
