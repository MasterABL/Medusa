import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkGrammarWithLanguageTool, computeEssayWordDiff } from '@/lib/education/essayDiff';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401 });
  }

  try {
    const body = (await req.json()) as {
      text?: string;
      revisedText?: string;
      language?: 'pt-BR' | 'en-US';
    };
    const lang = body.language === 'en-US' ? 'en-US' : 'pt-BR';
    const grammar = await checkGrammarWithLanguageTool(body.text || '', lang);
    const diff =
      typeof body.revisedText === 'string'
        ? computeEssayWordDiff(body.text || '', body.revisedText)
        : null;

    return NextResponse.json(
      { ok: true, grammar, diff },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao revisar redação' },
      { status: 500 },
    );
  }
}
