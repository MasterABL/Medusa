import { NextRequest, NextResponse } from 'next/server';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { getValidGoogleAccessToken } from '@/lib/google/googleClient';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

interface SyncedTaskRow {
  id: string;
  external_id: string;
  tasklist_id: string;
  title: string;
  notes: string | null;
  due_iso: string | null;
  status: string;
}

/**
 * Sincronização REAL em 2 vias com o Google Tasks:
 * Tudo que o Abimael cria, edita, conclui ou exclui aqui altera imediatamente
 * no Google Tasks oficial e espelha no Supabase!
 */
export async function POST(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  try {
    const body = (await req.json()) as {
      action?: 'create' | 'toggle_complete' | 'edit' | 'delete';
      taskId?: string;
      title?: string;
      notes?: string;
      dueDate?: string | null; // YYYY-MM-DD
    };

    const action = body.action;
    if (!action || !['create', 'toggle_complete', 'edit', 'delete'].includes(action)) {
      return NextResponse.json({ ok: false, error: 'Ação inválida.' }, { status: 400, headers: NO_STORE });
    }

    const ownerKey = FINANCE_OWNER_KEY;
    const { accessToken } = await getValidGoogleAccessToken(ownerKey);

    if (action === 'create') {
      const title = String(body.title || '').trim().slice(0, 200);
      if (!title) {
        return NextResponse.json({ ok: false, error: 'Título da tarefa obrigatório.' }, { status: 400, headers: NO_STORE });
      }
      const notes = body.notes ? String(body.notes).trim().slice(0, 1000) : undefined;
      const due = body.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)
        ? `${body.dueDate}T00:00:00.000Z`
        : undefined;

      const gRes = await fetch('https://tasks.googleapis.com/tasks/v1/lists/@default/tasks', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title,
          ...(notes ? { notes } : {}),
          ...(due ? { due } : {}),
        }),
      });
      const created = (await gRes.json().catch(() => ({}))) as {
        id?: string;
        title?: string;
        notes?: string;
        due?: string;
        status?: string;
        error?: { message?: string };
      };
      if (!gRes.ok || !created.id) {
        return NextResponse.json(
          { ok: false, error: created.error?.message || `Google Tasks HTTP ${gRes.status}` },
          { status: 502, headers: NO_STORE },
        );
      }

      const dbId = `gtask:${created.id}`;
      await sbRest('google_synced_tasks?on_conflict=id', {
        method: 'POST',
        prefer: 'resolution=merge-duplicates,return=minimal',
        body: {
          id: dbId,
          owner_key: ownerKey,
          external_id: created.id,
          tasklist_id: '@default',
          title: created.title || title,
          notes: created.notes || notes || null,
          due_iso: created.due || due || null,
          status: created.status || 'needsAction',
          updated_at: new Date().toISOString(),
        },
      });

      return NextResponse.json(
        {
          ok: true,
          task: {
            id: dbId,
            external_id: created.id,
            title: created.title || title,
            notes: created.notes || notes || null,
            due_iso: created.due || due || null,
            status: 'needsAction',
          },
        },
        { headers: NO_STORE },
      );
    }

    const taskId = String(body.taskId || '').trim();
    if (!taskId) {
      return NextResponse.json({ ok: false, error: 'taskId obrigatório.' }, { status: 400, headers: NO_STORE });
    }

    const rows = await sbRest<SyncedTaskRow[]>(
      `google_synced_tasks?id=eq.${encodeURIComponent(taskId)}&owner_key=eq.${encodeURIComponent(ownerKey)}&limit=1`,
    );
    const existing = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
    if (!existing) {
      return NextResponse.json({ ok: false, error: 'Tarefa não encontrada.' }, { status: 404, headers: NO_STORE });
    }

    const listId = encodeURIComponent(existing.tasklist_id || '@default');
    const extId = encodeURIComponent(existing.external_id);
    const baseUrl = `https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks/${extId}`;

    if (action === 'delete') {
      const gRes = await fetch(baseUrl, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!gRes.ok && gRes.status !== 404) {
        return NextResponse.json({ ok: false, error: `Google Tasks DELETE HTTP ${gRes.status}` }, { status: 502, headers: NO_STORE });
      }
      await sbRest(
        `google_synced_tasks?id=eq.${encodeURIComponent(taskId)}&owner_key=eq.${encodeURIComponent(ownerKey)}`,
        { method: 'DELETE', prefer: 'return=minimal' },
      );
      return NextResponse.json({ ok: true, deleted: true }, { headers: NO_STORE });
    }

    if (action === 'toggle_complete') {
      const nextStatus = existing.status === 'completed' ? 'needsAction' : 'completed';
      const gRes = await fetch(baseUrl, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: nextStatus,
          completed: nextStatus === 'completed' ? new Date().toISOString() : null,
        }),
      });
      if (!gRes.ok) {
        return NextResponse.json({ ok: false, error: `Google Tasks PATCH HTTP ${gRes.status}` }, { status: 502, headers: NO_STORE });
      }
      await sbRest(
        `google_synced_tasks?id=eq.${encodeURIComponent(taskId)}&owner_key=eq.${encodeURIComponent(ownerKey)}`,
        {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: { status: nextStatus, updated_at: new Date().toISOString() },
        },
      );
      return NextResponse.json({ ok: true, status: nextStatus }, { headers: NO_STORE });
    }

    // action === 'edit'
    const nextTitle = String(body.title ?? existing.title).trim().slice(0, 200);
    if (!nextTitle) {
      return NextResponse.json({ ok: false, error: 'Título vazio.' }, { status: 400, headers: NO_STORE });
    }
    const nextNotes = body.notes !== undefined ? String(body.notes || '').trim().slice(0, 1000) : existing.notes || '';
    const nextDue =
      body.dueDate === null || body.dueDate === ''
        ? null
        : body.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)
          ? `${body.dueDate}T00:00:00.000Z`
          : existing.due_iso;

    const gRes = await fetch(baseUrl, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: nextTitle,
        notes: nextNotes,
        due: nextDue,
      }),
    });
    if (!gRes.ok) {
      return NextResponse.json({ ok: false, error: `Google Tasks EDIT HTTP ${gRes.status}` }, { status: 502, headers: NO_STORE });
    }

    await sbRest(
      `google_synced_tasks?id=eq.${encodeURIComponent(taskId)}&owner_key=eq.${encodeURIComponent(ownerKey)}`,
      {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: {
          title: nextTitle,
          notes: nextNotes || null,
          due_iso: nextDue,
          updated_at: new Date().toISOString(),
        },
      },
    );

    return NextResponse.json(
      { ok: true, title: nextTitle, notes: nextNotes || null, due_iso: nextDue },
      { headers: NO_STORE },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao atualizar Google Tasks' },
      { status: 500, headers: NO_STORE },
    );
  }
}
