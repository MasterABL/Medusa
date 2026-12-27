import crypto from 'crypto';
import { GEMINI_VISION_MODELS } from '@/lib/ai/modelRegistry';
import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';
import { FINANCE_OWNER_KEY, loadFinanceBundle, sbRest, sbStorageUpload } from '@/lib/finance/supabaseRest';
import { shieldSensitivePayload } from '@/lib/security/aiPrivacyShield';
import { getTodayBrtIso } from '@/lib/dateBrt';
import {
  buildUploadDiffPreview,
  extractFinancialCandidateFromText,
  parseBrazilianBankCsv,
  parseBrazilianMoney,
} from '@/lib/finance/engine';
import { parseBrazilianOfx } from '@/lib/finance/ofxParser';
import type { ExtractedFinanceDocument } from '@/lib/finance/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 45;

const NO_STORE = { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' };
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'text/csv',
  'application/csv',
  'application/vnd.ms-excel',
  'text/plain',
]);

async function extractWithGeminiVisionOrText(params: {
  fileName: string;
  mimeType: string;
  base64: string;
  pdfText: string;
}): Promise<ExtractedFinanceDocument | null> {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GEMIENI_API_KEY || process.env.Gemini_API_Key || '').trim();
  if (!apiKey) return null;

  const instruction = `Analise este documento financeiro brasileiro (${params.fileName}) e retorne APENAS um JSON válido (sem markdown, sem comentários) com o schema exato:
{
  "documentType": "fatura_cartao" | "conta_fixa" | "gasto_variavel" | "comprovante",
  "issuerName": "nome curto do banco ou estabelecimento (ex.: Banco Inter, Nubank, PicPay, Faculdade)",
  "matchedCardSlug": "inter" | "nubank" | "picpay" | null,
  "amount": numero_decimal_ou_null,
  "dueDate": "YYYY-MM-DD" ou null,
  "referenceMonth": "YYYY-MM" ou null,
  "confidence": numero_entre_0_e_1,
  "needsReviewFields": ["amount" | "dueDate" | "issuerName"],
  "summary": "resumo objetivo em 1 ou 2 frases em pt-BR",
  "lineItems": [{"description": "item", "amount": 12.34, "date": "YYYY-MM-DD"}]
}
REGRAS CRÍTICAS:
1) Em faturas de cartão, pegue o VALOR TOTAL DA FATURA a pagar neste ciclo — NUNCA confunda com "total de parcelas futuras", "limite" ou "pagamento mínimo".
2) Converta valores BR (ex.: R$ 1.234,56) para número decimal padrão JSON (1234.56).
3) Se o PDF estiver escaneado/borrado ou houver dúvida em algum campo, reduza confidence abaixo de 0.7 e inclua o campo em needsReviewFields.
4) Liste até 6 principais itens em lineItems se visíveis.`;

  const parts: Array<Record<string, unknown>> = [{ text: instruction }];
  if (params.pdfText.trim()) {
    const shielded = shieldSensitivePayload(params.pdfText.slice(0, 14000));
    parts.push({ text: `[TEXTO EXTRAÍDO DO PDF]:\n${shielded.shieldedText}` });
  }
  // Send inline binary ONLY for images OR scanned PDFs with little/no native text
  if (params.mimeType.startsWith('image/') || params.pdfText.trim().length < 120) {
    parts.push({
      inline_data: {
        mime_type: params.mimeType,
        data: params.base64,
      },
    });
  }

  for (const model of GEMINI_VISION_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 1200,
              responseMimeType: 'application/json',
            },
          }),
          signal: AbortSignal.timeout(12000),
        },
      );
      if (!res.ok) continue;
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText = (data.candidates?.[0]?.content?.parts || [])
        .map((p) => p.text || '')
        .join('')
        .trim();
      if (!rawText) continue;

      const jsonText = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(jsonText) as Partial<ExtractedFinanceDocument>;

      const amount = parseBrazilianMoney(parsed.amount as string | number | null | undefined);
      const dueDate =
        typeof parsed.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.dueDate)
          ? parsed.dueDate
          : null;
      const referenceMonth =
        typeof parsed.referenceMonth === 'string' && /^\d{4}-\d{2}$/.test(parsed.referenceMonth)
          ? parsed.referenceMonth
          : dueDate
            ? dueDate.slice(0, 7)
            : null;
      const confidence = Math.max(0, Math.min(1, Number(parsed.confidence ?? 0.65)));
      const needsReviewFields = Array.isArray(parsed.needsReviewFields)
        ? parsed.needsReviewFields.map((f) => String(f))
        : [];
      if (amount === null && !needsReviewFields.includes('amount')) needsReviewFields.push('amount');
      if (!dueDate && !needsReviewFields.includes('dueDate')) needsReviewFields.push('dueDate');

      return {
        documentType:
          parsed.documentType && ['fatura_cartao', 'conta_fixa', 'gasto_variavel', 'comprovante'].includes(parsed.documentType)
            ? parsed.documentType
            : 'gasto_variavel',
        issuerName: String(parsed.issuerName || params.fileName.replace(/\.[^.]+$/, '')).trim().slice(0, 80),
        matchedCardSlug: parsed.matchedCardSlug ? String(parsed.matchedCardSlug).toLowerCase() : null,
        amount,
        dueDate,
        referenceMonth,
        confidence,
        needsReviewFields,
        summary: String(parsed.summary || '').trim().slice(0, 320),
        lineItems: Array.isArray(parsed.lineItems)
          ? parsed.lineItems
              .slice(0, 8)
              .map((it) => ({
                description: String(it?.description || '').trim().slice(0, 100),
                amount: parseBrazilianMoney(it?.amount) ?? 0,
                date: typeof it?.date === 'string' ? it.date.slice(0, 10) : undefined,
              }))
              .filter((it) => it.description && it.amount > 0)
          : [],
      };
    } catch {
      continue;
    }
  }
  return null;
}

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'finance_upload_ai',
    windowSeconds: 300,
    maxHits: 10,
    globalMaxHits: 40,
    globalWindowSeconds: 3600,
    failClosed: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: rl.error },
      { status: rl.status, headers: { ...NO_STORE, 'Retry-After': String(rl.retryAfter) } },
    );
  }

  try {
    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: 'Envie um arquivo CSV, PDF ou imagem (JPG/PNG/WEBP).' }, { status: 400, headers: NO_STORE });
    }

    const lowerName = file.name.toLowerCase();
    if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Planilhas Excel (.xlsx/.xls) ainda não são lidas diretamente — exporte ou salve como CSV no Excel/Google Planilhas e envie aqui.',
        },
        { status: 400, headers: NO_STORE },
      );
    }

    const isCsvFile = lowerName.endsWith('.csv') || file.type.toLowerCase().includes('csv');
    const isOfxFile = lowerName.endsWith('.ofx') || file.type.toLowerCase().includes('ofx');
    const rawMime = (file.type || '').toLowerCase();
    const mimeType = isCsvFile
      ? 'text/csv'
      : isOfxFile
        ? 'text/plain'
        : rawMime || (lowerName.endsWith('.pdf') ? 'application/pdf' : '');

    if (!ALLOWED_MIMES.has(mimeType) && !isCsvFile && !isOfxFile) {
      return NextResponse.json(
        { ok: false, error: 'Formato não suportado. Envie CSV, OFX (Nubank/Inter/PicPay), PDF, JPG, PNG ou WEBP.' },
        { status: 400, headers: NO_STORE },
      );
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { ok: false, error: 'Arquivo deve ter entre 1 byte e 5 MB.' },
        { status: 413, headers: NO_STORE },
      );
    }

    const arrayBuf = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 80) || 'documento';
    const objectPath = `${FINANCE_OWNER_KEY}/${getTodayBrtIso()}/${crypto.randomUUID()}_${safeFileName}`;

    // 1. Upload strictly to private Supabase Storage bucket (service_role)
    await sbStorageUpload('finance-documents', objectPath, buffer, mimeType);

    // 2. Register upload record in status='analyzing'
    const inserted = await sbRest<Array<{ id: string }>>('finance_document_uploads', {
      method: 'POST',
      prefer: 'return=representation',
      body: {
        owner_key: FINANCE_OWNER_KEY,
        storage_path: objectPath,
        file_name: safeFileName,
        mime_type: mimeType,
        size_bytes: file.size,
        status: 'analyzing',
      },
    });
    const uploadId = inserted?.[0]?.id;

    // 3. Extract native text if PDF or parse deterministically if CSV
    let pdfText = '';
    let extracted: ExtractedFinanceDocument | null = null;

    if (isOfxFile) {
      const ofx = parseBrazilianOfx(buffer, safeFileName);
      if (ofx.extracted.amount !== null && ofx.transactions.length > 0) {
        extracted = ofx.extracted;
      } else {
        pdfText = buffer.toString('latin1').slice(0, 14000);
      }
    } else if (isCsvFile) {
      // Bancos BR frequentemente exportam em UTF-8 ou ISO-8859-1 (latin1)
      let csvText = buffer.toString('utf-8');
      if (csvText.includes('\uFFFD')) {
        csvText = buffer.toString('latin1');
      }
      const csvCandidate = parseBrazilianBankCsv(csvText, safeFileName);
      if (csvCandidate.amount !== null && csvCandidate.lineItems.length > 0) {
        extracted = csvCandidate;
      } else {
        pdfText = csvText.slice(0, 14000);
      }
    } else if (mimeType === 'application/pdf') {
      try {
        const { extractText } = await import('unpdf');
        const res = await extractText(new Uint8Array(buffer), { mergePages: true });
        pdfText = typeof res?.text === 'string' ? res.text : Array.isArray(res?.text) ? (res.text as string[]).join('\n') : '';
      } catch {
        pdfText = '';
      }
    }

    // 4. Structured extraction via Gemini Vision/Text + deterministic BR fallback (skipped when CSV already parsed accurately)
    if (!extracted) {
      const aiExtracted = await extractWithGeminiVisionOrText({
        fileName: safeFileName,
        mimeType: isCsvFile ? 'text/plain' : mimeType,
        base64: buffer.toString('base64'),
        pdfText,
      });

      extracted =
        aiExtracted || extractFinancialCandidateFromText(pdfText || safeFileName, safeFileName);
    }

    // 5. Build real DIFF preview against current Supabase state (NEVER writes to financial tables yet!)
    const bundle = await loadFinanceBundle();
    const preview = buildUploadDiffPreview(extracted, bundle);

    if (uploadId) {
      await sbRest(`finance_document_uploads?id=eq.${uploadId}&owner_key=eq.${FINANCE_OWNER_KEY}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: {
          status: 'preview_ready',
          extracted_json: extracted,
          diff_preview: preview,
          updated_at: new Date().toISOString(),
        },
      });
    }

    return NextResponse.json(
      {
        ok: true,
        uploadId,
        storagePath: objectPath,
        extracted,
        preview,
        isScannedPdf: mimeType === 'application/pdf' && pdfText.trim().length < 120,
      },
      { status: 200, headers: NO_STORE },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao analisar documento financeiro.' },
      { status: 500, headers: NO_STORE },
    );
  }
}
