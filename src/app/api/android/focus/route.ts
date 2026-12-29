import { describeFocusLifecycle, focusStatus, TOPPAN_BLOCK } from '@/lib/android/focusStatus';
import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { authenticateAndroidDevice } from '@/lib/android/androidBridge';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

interface FocusCmdRow {
  id: string;
  command: string;
  duration_minutes: number | null;
  reason: string | null;
  status: string;
  created_at: string;
  acked_at: string | null;
}

export async function GET(req: NextRequest) {
  const device = await authenticateAndroidDevice(req);
  if (!device) {
    const owner = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
    if (!owner.ok) {
      return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
    }
  }

  const ownerKey = device?.owner_key || FINANCE_OWNER_KEY;
  const mode = req.nextUrl.searchParams.get('mode');

  if (mode === 'state') {
    const latestRows = await sbRest<FocusCmdRow[]>(
      `android_focus_commands?owner_key=eq.${encodeURIComponent(ownerKey)}&command=in.(enable_dnd,disable_dnd)&order=created_at.desc&limit=1`,
    ).catch(() => []);
    const last = Array.isArray(latestRows) && latestRows.length > 0 ? latestRows[0] : null;
    if (!last) {
      const lifecycle = describeFocusLifecycle(null);
      return NextResponse.json(
        {
          ok: true,
          active: false,
          state: 'idle',
          phase: lifecycle.phase,
          statusLabel: lifecycle.statusLabel,
          lifecycle,
          reason: null,
          updatedAt: null,
          ackedAt: null,
        },
        { headers: NO_STORE },
      );
    }

    const { active, state } = focusStatus(last);
    const lifecycle = describeFocusLifecycle(last);
    return NextResponse.json(
      {
        ok: true,
        active,
        state,
        phase: lifecycle.phase,
        statusLabel: lifecycle.statusLabel,
        lifecycle,
        commandId: last.id,
        reason: last.reason,
        durationMinutes: last.duration_minutes,
        updatedAt: last.created_at,
        ackedAt: last.acked_at,
      },
      { headers: NO_STORE },
    );
  }

  const commands = await sbRest<Array<Record<string, unknown>>>(
    `android_focus_commands?owner_key=eq.${encodeURIComponent(ownerKey)}&status=eq.pending&order=created_at.asc&limit=10`,
  ).catch(() => []);

  return NextResponse.json({ ok: true, commands }, { headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  const device = await authenticateAndroidDevice(req);
  if (!device) {
    const owner = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
    if (!owner.ok) {
      return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
    }
  }

  try {
    const body = (await req.json()) as {
      command?: 'enable_dnd' | 'disable_dnd' | 'cancel_pending' | 'sync_health_now';
      durationMinutes?: number;
      reason?: string;
    };

    const command = body.command;
    if (!command || !['enable_dnd', 'disable_dnd', 'cancel_pending', 'sync_health_now'].includes(command)) {
      return NextResponse.json({ ok: false, error: 'Comando inválido.' }, { status: 400, headers: NO_STORE });
    }

    const ownerKey = device?.owner_key || FINANCE_OWNER_KEY;

    // Cancelamento explícito e verificável de solicitações pendentes (órfãs ou não confirmadas pelo celular)
    if (command === 'cancel_pending') {
      await sbRest(
        `android_focus_commands?owner_key=eq.${encodeURIComponent(ownerKey)}&status=in.(pending,received)`,
        {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: { status: 'cancelled', reason: 'Cancelado pelo proprietário antes da aplicação' },
        },
      );
      return NextResponse.json(
        { ok: true, cancelled: true, command: 'cancel_pending', phase: 'cancelled', active: false },
        { headers: NO_STORE },
      );
    }

    // Antes de registrar nova solicitação de foco, cancela pendentes órfãs anteriores para evitar acúmulo
    if (command === 'enable_dnd' || command === 'disable_dnd') {
      await sbRest(
        `android_focus_commands?owner_key=eq.${encodeURIComponent(ownerKey)}&status=eq.pending`,
        {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: { status: 'cancelled', reason: 'Substituído por nova solicitação' },
        },
      ).catch(() => null);
    }
    const created = await sbRest<Array<{ id: string }>>('android_focus_commands', {
      method: 'POST',
      prefer: 'return=representation',
      body: {
        owner_key: ownerKey,
        command,
        duration_minutes:
          typeof body.durationMinutes === 'number' && Number.isFinite(body.durationMinutes)
            ? Math.max(1, Math.min(480, Math.round(body.durationMinutes)))
            : 45,
        reason: body.reason ? String(body.reason).slice(0, 120) : 'Acionado pelo Medusa',
        status: 'pending',
      },
    });

    return NextResponse.json(
      { ok: true, commandId: Array.isArray(created) ? created[0]?.id || null : null, command },
      { headers: NO_STORE },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao enviar comando Android' },
      { status: 500, headers: NO_STORE },
    );
  }
}

export async function PATCH(req: NextRequest) {
  const device = await authenticateAndroidDevice(req);
  if (!device) {
    return NextResponse.json({ ok: false, error: 'Token Android inválido ou revogado.' }, { status: 401, headers: NO_STORE });
  }

  try {
    const body = (await req.json()) as {
      commandId?: string;
      reason?: string;
      status?: 'received' | 'acked' | 'cancelled' | 'failed';
    };
    const commandId = String(body.commandId || '').trim();
    if (!commandId) {
      return NextResponse.json({ ok: false, error: 'commandId obrigatório.' }, { status: 400, headers: NO_STORE });
    }

    const nextStatus =
      body.status && ['received', 'acked', 'cancelled', 'failed'].includes(body.status)
        ? body.status
        : 'acked';

    await sbRest(
      `android_focus_commands?id=eq.${encodeURIComponent(commandId)}&owner_key=eq.${encodeURIComponent(device.owner_key)}`,
      {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: {
          status: nextStatus,
          ...(body.reason === TOPPAN_BLOCK ? { reason: TOPPAN_BLOCK } : {}),
          ...(nextStatus === 'acked' ? { acked_at: new Date().toISOString() } : {}),
        },
      },
    );

    return NextResponse.json({ ok: true, acked: nextStatus === 'acked', status: nextStatus }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao confirmar comando Android' },
      { status: 500, headers: NO_STORE },
    );
  }
}
