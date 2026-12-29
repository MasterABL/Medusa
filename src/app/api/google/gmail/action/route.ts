import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY } from '@/lib/finance/supabaseRest';
import { performGmailAction, type GmailActionOp } from '@/lib/google/googleClient';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const VALID_OPS: GmailActionOp[] = [
  'ler',
  'arquivar',
  'excluir',
  'mover_pasta',
  'marcar_lido',
  'marcar_nao_lido',
];

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function POST(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  try {
    const body = (await req.json()) as {
      messageId?: string;
      messageIds?: string[];
      op?: GmailActionOp;
      labelName?: string;
      confirmed?: boolean;
    };
    const op = body.op;
    if (!op || !VALID_OPS.includes(op)) {
      return NextResponse.json(
        { ok: false, error: 'Operação Gmail inválida.' },
        { status: 400, headers: NO_STORE },
      );
    }

    // Ação em lote com confirmação explícita para operações destrutivas (excluir)
    if (Array.isArray(body.messageIds) && body.messageIds.length > 0) {
      if (op === 'ler') {
        return NextResponse.json(
          { ok: false, error: 'Leitura em lote não suportada.' },
          { status: 400, headers: NO_STORE },
        );
      }
      if (op === 'excluir' && body.confirmed !== true) {
        return NextResponse.json(
          { ok: false, error: 'Confirmação explícita obrigatória para exclusão em lote.' },
          { status: 400, headers: NO_STORE },
        );
      }
      const ids = Array.from(
        new Set(body.messageIds.map((id) => String(id || '').trim()).filter(Boolean)),
      ).slice(0, 50);
      const succeeded: string[] = [];
      const failed: Array<{ messageId: string; error: string }> = [];
      for (const id of ids) {
        try {
          await performGmailAction(id, op, FINANCE_OWNER_KEY, body.labelName);
          succeeded.push(id);
        } catch (err) {
          failed.push({
            messageId: id,
            error: err instanceof Error ? err.message : 'Falha na ação do Gmail',
          });
        }
      }
      return NextResponse.json(
        { ok: failed.length === 0, op, succeeded, failed },
        { status: failed.length === 0 ? 200 : 207, headers: NO_STORE },
      );
    }

    const messageId = (body.messageId || '').trim();
    if (!messageId) {
      return NextResponse.json(
        { ok: false, error: 'Parâmetros inválidos (messageId ou messageIds é obrigatório).' },
        { status: 400, headers: NO_STORE },
      );
    }

    const result = await performGmailAction(messageId, op, FINANCE_OWNER_KEY, body.labelName);
    return NextResponse.json(result, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Falha na ação do Gmail' },
      { status: 500, headers: NO_STORE },
    );
  }
}
