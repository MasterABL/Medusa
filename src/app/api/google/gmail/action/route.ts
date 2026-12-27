import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY } from '@/lib/finance/supabaseRest';
import { performGmailAction } from '@/lib/google/googleClient';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      messageId?: string;
      op?: 'ler' | 'arquivar' | 'excluir' | 'mover_pasta';
      labelName?: string;
    };
    const messageId = (body.messageId || '').trim();
    const op = body.op;
    if (!messageId || !op || !['ler', 'arquivar', 'excluir', 'mover_pasta'].includes(op)) {
      return NextResponse.json(
        { ok: false, error: 'Parâmetros inválidos (messageId e op são obrigatórios).' },
        { status: 400 },
      );
    }

    const result = await performGmailAction(messageId, op, FINANCE_OWNER_KEY, body.labelName);
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Falha na ação do Gmail' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
