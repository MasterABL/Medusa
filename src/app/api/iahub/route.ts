import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const DEFAULT_GAS_URL =
  'https://script.google.com/macros/s/AKfycbzQObom33aUy71Xf-klh7MzKS-NZdFpwaI1U4tlreqp5AsASj2mFvObPMQXUJ61thqu/exec';
const DEFAULT_EDGE_URL =
  'https://agente-abimael-edge.abimaelbalbino12.workers.dev';

const ALLOWED_ACTIONS = new Set([
  'estado',
  'agua',
  'checkin',
  'atualizar_pulse',
  'gmail_acao',
  'executar_sugestao',
  'aplicar_agenda',
  'conselho_passo',
  'medusa_cloud_load',
  'medusa_cloud_save',
  'medusa_profile_save',
  'modulo_acao_ia',
  'limpar_conflitos_ferias',
  'marcar_conflitos_limpos',
]);

const MAX_BODY_BYTES = 32 * 1024;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 90;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

interface SyncedTaskRecord {
  id: string;
  time: string;
  title: string;
  tag: string;
  done: boolean;
  updatedAt?: string;
  deviceId?: string;
  deleted?: boolean;
}

interface CloudHojeState {
  aguaDate?: string;
  aguaMl?: number;
  aguaUpdatedAt?: string;
  tasks: SyncedTaskRecord[];
  selectedVacationId: string | null;
  updatedAt: string;
}

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(clientKey);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(clientKey, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count += 1;
  return true;
}

/**
 * Merge por registro (auditoria Claude Risco 1):
 * Cada tarefa tem id + updatedAt (UTC) + deviceId + deleted (tombstone).
 * Vence sempre o updatedAt mais recente, impedindo que um dispositivo sobrescreva
 * o outro ou que tarefas excluídas ressuscitem.
 */
function mergeTaskRecords(
  remote: SyncedTaskRecord[] = [],
  incoming: SyncedTaskRecord[] = []
): SyncedTaskRecord[] {
  const byId = new Map<string, SyncedTaskRecord>();
  const ingest = (list: SyncedTaskRecord[]) => {
    for (const item of list) {
      if (!item || typeof item.id !== 'string' || !item.id.trim()) continue;
      const clean: SyncedTaskRecord = {
        id: item.id.slice(0, 64),
        time: String(item.time || '16:00').slice(0, 10),
        title: String(item.title || '').slice(0, 180),
        tag: String(item.tag || 'Hoje').slice(0, 32),
        done: Boolean(item.done),
        updatedAt: item.updatedAt || new Date().toISOString(),
        deviceId: item.deviceId ? String(item.deviceId).slice(0, 32) : undefined,
        deleted: Boolean(item.deleted),
      };
      const prev = byId.get(clean.id);
      if (!prev) {
        byId.set(clean.id, clean);
      } else {
        const prevTs = Date.parse(prev.updatedAt || '1970-01-01T00:00:00Z') || 0;
        const nextTs = Date.parse(clean.updatedAt || '1970-01-01T00:00:00Z') || 0;
        if (nextTs >= prevTs) {
          byId.set(clean.id, clean);
        }
      }
    }
  };
  ingest(remote);
  ingest(incoming);
  return Array.from(byId.values()).slice(0, 45);
}

async function callCloudflareD1(secret: string, payload: Record<string, unknown>) {
  const edgeUrl = (process.env.IAHUB_EDGE_URL || DEFAULT_EDGE_URL).replace(/\/$/, '');
  const resp = await fetch(`${edgeUrl}/db/memory`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-edge-secret': secret,
    },
    body: JSON.stringify(payload),
    cache: 'no-store',
  });
  return resp.json();
}

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status || 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'iahub_legacy',
    windowSeconds: 60,
    maxHits: 60,
    failClosed: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: rl.error || 'Limite temporário de requisições atingido. Tente em instantes.' },
      { status: rl.status, headers: { 'Retry-After': String(rl.retryAfter), 'Cache-Control': 'no-store' } },
    );
  }

  try {
    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    if (!checkRateLimit(clientIp)) {
      return NextResponse.json(
        { ok: false, error: 'Limite temporário de requisições atingido. Tente em instantes.' },
        { status: 429 }
      );
    }

    const rawBodyText = await req.text();
    if (rawBodyText.length > MAX_BODY_BYTES) {
      return NextResponse.json({ ok: false, error: 'Payload excede o limite permitido (32 KB).' }, { status: 413 });
    }

    let body: Record<string, unknown>;
    try {
      body = JSON.parse(rawBodyText || '{}');
    } catch {
      return NextResponse.json({ ok: false, error: 'JSON inválido.' }, { status: 400 });
    }

    const action = String(body?.action || 'estado');
    if (!ALLOWED_ACTIONS.has(action)) {
      return NextResponse.json({ ok: false, error: `Ação não permitida: ${action}` }, { status: 400 });
    }

    const gasUrl = (process.env.IAHUB_GAS_URL || DEFAULT_GAS_URL).trim();
    const secret = (process.env.IAHUB_BRIDGE_SECRET || '').trim();

    if (!secret) {
      return NextResponse.json(
        { ok: false, fallback: true, error: 'IAHUB_BRIDGE_SECRET não configurado em .env.local' },
        { status: 200 }
      );
    }

    // 1. Sync direto no Cloudflare D1 (~100ms) com merge por registro + Agenda/Gmail reais
    if (action === 'medusa_cloud_load') {
      try {
        const d1 = await callCloudflareD1(secret, { action: 'list', block: 'medusa_sync' });
        if (d1?.ok && Array.isArray(d1.items)) {
          const findVal = (key: string) => {
            const it = d1.items.find((x: { mem_key?: string }) => x.mem_key === key);
            if (!it?.value) return null;
            try {
              return JSON.parse(it.value);
            } catch {
              return null;
            }
          };
          const cloudState = findVal('medusa_hoje_state');
          const liveProfile = findVal('medusa_live_profile');
          const conflitosLimpeza = findVal('conflitos_ferias_limpeza');
          const gcal1 = findVal('google_calendar_30d');
          const gcal2 = findVal('google_calendar_30d_p2');
          const gcal3 = findVal('google_calendar_30d_p3');
          const gmailLive = findVal('gmail_inbox_live');
          const googleCalendarEvents = [
            ...(Array.isArray(gcal1?.events) ? gcal1.events : []),
            ...(Array.isArray(gcal2?.events) ? gcal2.events : []),
            ...(Array.isArray(gcal3?.events) ? gcal3.events : []),
          ];
          const emailsAcionaveis = Array.isArray(gmailLive?.emails) ? gmailLive.emails : [];

          let councilState = null;
          try {
            const cRes = await callCloudflareD1(secret, { action: 'list', block: 'iahub_state' });
            const foundC = cRes?.items?.find((x: { mem_key?: string }) => x.mem_key === 'estado_global');
            if (foundC?.value) councilState = JSON.parse(foundC.value);
          } catch {}

          return NextResponse.json(
            {
              ok: true,
              cloudState,
              liveProfile,
              councilState,
              conflitosLimpeza,
              googleCalendarEvents,
              googleCalendarUpdatedAt: gcal1?.updatedAt || null,
              emailsAcionaveis,
              emailsUpdatedAt: gmailLive?.updatedAt || null,
              source: 'cloudflare_d1',
            },
            { status: 200 }
          );
        }
      } catch {
        // segue para fallback Apps Script
      }
    }

    if (action === 'estado' || action === 'atualizar_pulse') {
      try {
        const d1 = await callCloudflareD1(secret, { action: 'list', block: 'medusa_sync' });
        if (d1?.ok && Array.isArray(d1.items)) {
          const parse = (it?: { value?: string }) => {
            if (!it?.value) return null;
            try {
              return JSON.parse(it.value);
            } catch {
              return null; // JSON truncado: tratado como sem dados, nunca como erro silencioso
            }
          };
          const gmailItem = d1.items.find((x: { mem_key?: string }) => x.mem_key === 'gmail_inbox_live');
          const gcalItems = ['google_calendar_30d', 'google_calendar_30d_p2', 'google_calendar_30d_p3'].map((k) =>
            parse(d1.items.find((x: { mem_key?: string }) => x.mem_key === k))
          );
          const parsedMail = parse(gmailItem);
          const calEvents = gcalItems.flatMap((c) => (Array.isArray(c?.events) ? c.events : []));
          if (parsedMail && Array.isArray(parsedMail.emails)) {
            return NextResponse.json(
              {
                ok: true,
                emailsAcionaveis: parsedMail.emails,
                emailsUpdatedAt: parsedMail.updatedAt || null,
                googleCalendarEvents: calEvents,
                source: 'cloudflare_d1',
              },
              { status: 200 }
            );
          }
        }
      } catch {
        // segue para fallback Apps Script
      }
    }

    if (action === 'medusa_cloud_save') {
      try {
        const todayStr = new Date().toISOString().slice(0, 10);
        let remoteState: CloudHojeState | null = null;
        try {
          const existing = await callCloudflareD1(secret, { action: 'list', block: 'medusa_sync' });
          const found = existing?.items?.find((x: { mem_key?: string }) => x.mem_key === 'medusa_hoje_state');
          if (found?.value) remoteState = JSON.parse(found.value);
        } catch {}

        const incomingTasks = Array.isArray(body.tasks) ? (body.tasks as SyncedTaskRecord[]) : [];
        const mergedTasks = mergeTaskRecords(remoteState?.tasks || [], incomingTasks);

        const incomingAguaDate = String(body.aguaDate || todayStr);
        const incomingAguaMl = Math.max(0, Math.min(10000, Number(body.aguaMl || 0)));
        const mergedAguaMl =
          remoteState && remoteState.aguaDate === incomingAguaDate
            ? Math.max(Number(remoteState.aguaMl || 0), incomingAguaMl)
            : incomingAguaMl;

        const stateObj: CloudHojeState = {
          ...(typeof body.aguaMl === 'number'
            ? {aguaDate:incomingAguaDate, aguaMl:mergedAguaMl, aguaUpdatedAt:new Date().toISOString()}
            : {aguaDate:remoteState?.aguaDate, aguaMl:remoteState?.aguaMl, aguaUpdatedAt:remoteState?.aguaUpdatedAt}),
          tasks: mergedTasks,
          selectedVacationId:
            typeof body.selectedVacationId === 'string'
              ? body.selectedVacationId
              : remoteState?.selectedVacationId || null,
          updatedAt: String(body.updatedAt || new Date().toISOString()),
        };

        const d1Res = await callCloudflareD1(secret, {
          action: 'upsert',
          block: 'medusa_sync',
          memKey: 'medusa_hoje_state',
          value: JSON.stringify(stateObj).slice(0, 3800),
          source: 'medusa_web',
          confirmed: true,
        });

        if (body.modulesSnapshot && typeof body.modulesSnapshot === 'object') {
          await callCloudflareD1(secret, {
            action: 'upsert',
            block: 'medusa_sync',
            memKey: 'medusa_modulos_snapshot',
            value: JSON.stringify(body.modulesSnapshot).slice(0, 3800),
            source: 'medusa_web',
            confirmed: true,
          }).catch(() => {});
        }

        if (d1Res?.ok) {
          return NextResponse.json(
            { ok: true, savedD1: true, mergedState: stateObj, source: 'cloudflare_d1', updatedAt: stateObj.updatedAt },
            { status: 200 }
          );
        }
      } catch {
        // segue para fallback Apps Script
      }
    }

    if (action === 'medusa_profile_save') {
      try {
        const profile = body.profile && typeof body.profile === 'object' ? body.profile : null;
        if (!profile) {
          return NextResponse.json({ ok: false, error: 'Perfil inválido.' }, { status: 400 });
        }
        const updatedAt = new Date().toISOString();
        const payload = JSON.stringify({ ...profile, updatedAt });
        if (payload.length > 3800) {
          return NextResponse.json({ok:false,error:'Perfil excede o limite de sincronização.'}, {status:413});
        }
        const d1Res = await callCloudflareD1(secret, {
          action: 'upsert',
          block: 'medusa_sync',
          memKey: 'medusa_live_profile',
          value: payload,
          source: 'medusa_web',
          confirmed: true,
        });
        return NextResponse.json({ ok: Boolean(d1Res?.ok), updatedAt, source: 'cloudflare_d1' }, { status: 200 });
      } catch {
        return NextResponse.json({ ok: false, error: 'Falha ao salvar perfil no D1.' }, { status: 200 });
      }
    }

    if (action === 'marcar_conflitos_limpos') {
      try {
        const record = {
          limpo: true,
          origem: String(body.origem || 'medusa_web'),
          removidos: Array.isArray(body.removidos) ? body.removidos.slice(0, 20) : [],
          em: new Date().toISOString(),
        };
        const d1Res = await callCloudflareD1(secret, {
          action: 'upsert',
          block: 'medusa_sync',
          memKey: 'conflitos_ferias_limpeza',
          value: JSON.stringify(record).slice(0, 3600),
          source: 'medusa_web',
          confirmed: true,
        });
        return NextResponse.json({ ok: Boolean(d1Res?.ok), conflitosLimpeza: record }, { status: 200 });
      } catch {
        return NextResponse.json({ ok: false, error: 'Não foi possível registrar no D1.' }, { status: 200 });
      }
    }

    // 2. Ponte Google Apps Script (Gmail ao vivo, Agenda, Conselho Multi-IA)
    const upstream = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: 'medusa_iahub_bridge',
        secret,
        ...body,
      }),
      redirect: 'follow',
      cache: 'no-store',
    });

    const raw = await upstream.text();
    try {
      const parsed = JSON.parse(raw);
      return NextResponse.json(parsed, { status: 200 });
    } catch {
      return NextResponse.json(
        {
          ok: false,
          fallback: true,
          error:
            'Ponte do Apps Script indisponível em modo JSON no momento (Cloudflare D1 segue ativo normalmente).',
        },
        { status: 200 }
      );
    }
  } catch (err) {
    return NextResponse.json(
      { ok: false, fallback: true, error: err instanceof Error ? err.message : 'Erro de conexão com IA-Hub' },
      { status: 200 }
    );
  }
}
