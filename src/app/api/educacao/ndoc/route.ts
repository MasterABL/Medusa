import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';
import { extractDocumentText } from '@/lib/education/ndocParser';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401 });
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'edu_ndoc',
    windowSeconds: 60,
    maxHits: 12,
    failClosed: false,
  });
  if (!rl.allowed) {
    return NextResponse.json({ ok: false, error: rl.error }, { status: 429 });
  }

  try {
    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: 'Envie um arquivo PDF, DOCX, XLSX, CSV ou TXT.' }, { status: 400 });
    }
    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json({ ok: false, error: 'Arquivo deve ter até 8 MB.' }, { status: 413 });
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const extracted = await extractDocumentText({
      fileName: file.name,
      mimeType: file.type,
      buffer: buf,
    });

    return NextResponse.json(
      {
        ok: true,
        ...extracted,
        text: extracted.text.slice(0, 18000),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao extrair documento.' },
      { status: 500 },
    );
  }
}
