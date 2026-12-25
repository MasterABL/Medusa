import { NextRequest, NextResponse } from 'next/server';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { authenticateAndroidDevice } from '@/lib/android/androidBridge';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { scheduleAiOwnerNotification } from '@/lib/personalOs/notificationRouter';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

function inferCaptureDomain(text: string, sourceType: string): 'financas' | 'agenda' | 'educacao' | 'corpo' | 'geral' {
  const t = text.toLowerCase();
  if (sourceType === 'share_finance' || /(r\$|reais|pix|fatura|boleto|gastei|paguei|nubank|inter|picpay|mercado|almo[çc]o|uber|99|[ôo]nibus)/.test(t)) {
    return 'financas';
  }
  if (/(prova|aula|faculdade|estudar|adm|enem|ingl[eê]s|revis[ãa]o|trabalho|blackboard)/.test(t)) {
    return 'educacao';
  }
  if (/(lembr|amanh[ãa]|reuni[ãa]o|consulta|exame|hor[áa]rio|agenda|compromisso)/.test(t)) {
    return 'agenda';
  }
  if (/(treino|academia|sono|passos|[áa]gua|corrida|peso|sa[úu]de)/.test(t)) {
    return 'corpo';
  }
  return 'geral';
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
      text?: string;
      title?: string;
      sourceType?: 'voice' | 'quick_text' | 'share_sheet' | 'share_finance';
      reminderDelayMinutes?: number;
    };

    const rawText = String(body.text || '').trim();
    if (!rawText) {
      return NextResponse.json({ ok: false, error: 'Texto vazio.' }, { status: 400, headers: NO_STORE });
    }

    const sourceType = body.sourceType || 'quick_text';
    const domain = inferCaptureDomain(rawText, sourceType);
    const title = String(body.title || rawText.split('\n')[0] || 'Captura rápida').slice(0, 120);
    const id = `cap-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const nowIso = new Date().toISOString();

    await sbRest('personal_os_items?on_conflict=id', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        id,
        owner_key: device?.owner_key || FINANCE_OWNER_KEY,
        entity_type: domain === 'financas' ? 'finance_capture' : 'capture',
        title,
        status: 'open',
        domain,
        payload: {
          text: rawText.slice(0, 2000),
          sourceType,
          deviceName: device?.device_name || 'Medusa Web',
          capturedAt: nowIso,
        },
        version: 1,
        client_updated_at: nowIso,
        updated_at: nowIso,
      },
    });

    // Se o usuário pediu explicitamente um lembrete ("me lembra..."), agenda notificação push
    let reminderScheduled = false;
    if (
      typeof body.reminderDelayMinutes === 'number' &&
      body.reminderDelayMinutes > 0
    ) {
      const res = await scheduleAiOwnerNotification({
        senderAgent: 'Medusa Android',
        title: 'Lembrete capturado',
        body: title,
        delayMinutes: body.reminderDelayMinutes,
        targetUrl: domain === 'financas' ? '/#financas' : '/',
      });
      reminderScheduled = res.ok;
    }

    return NextResponse.json(
      {
        ok: true,
        id,
        domain,
        title,
        reminderScheduled,
        message: `Salvo em ${domain.toUpperCase()} no seu Medusa!`,
      },
      { headers: NO_STORE },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao salvar captura' },
      { status: 500, headers: NO_STORE },
    );
  }
}
