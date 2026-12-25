/**
 * NDoc-style Document Extractor — Frente 2 Educação (e apoio em Finanças/Corpo).
 * Extrai texto limpo de PDF, DOCX, XLSX/XLS, CSV e TXT/MD direto no runtime Node sem Python.
 */
import Papa from 'papaparse';

export interface NDocExtractionResult {
  fileName: string;
  kind: 'pdf' | 'docx' | 'xlsx' | 'csv' | 'text';
  text: string;
  charCount: number;
  metadata?: Record<string, unknown>;
}

export async function extractDocumentText(params: {
  fileName: string;
  mimeType?: string;
  buffer: Buffer | Uint8Array;
}): Promise<NDocExtractionResult> {
  const lower = (params.fileName || '').toLowerCase();
  const mime = (params.mimeType || '').toLowerCase();
  const buf = Buffer.isBuffer(params.buffer) ? params.buffer : Buffer.from(params.buffer);

  if (lower.endsWith('.pdf') || mime === 'application/pdf') {
    const { extractText } = await import('unpdf');
    const result = await extractText(new Uint8Array(buf), { mergePages: true });
    const raw =
      typeof result?.text === 'string'
        ? result.text
        : Array.isArray(result?.text)
          ? (result.text as string[]).join('\n')
          : '';
    const text = raw.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    return {
      fileName: params.fileName,
      kind: 'pdf',
      text,
      charCount: text.length,
      metadata: { totalPages: (result as { totalPages?: number })?.totalPages ?? null },
    };
  }

  if (
    lower.endsWith('.docx') ||
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const mammoth = await import('mammoth');
    const res = await mammoth.extractRawText({ buffer: buf });
    const text = String(res?.value || '').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    return {
      fileName: params.fileName,
      kind: 'docx',
      text,
      charCount: text.length,
    };
  }

  if (
    lower.endsWith('.xlsx') ||
    lower.endsWith('.xls') ||
    mime === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ) {
    const XLSX = await import('xlsx');
    const wb = XLSX.read(buf, { type: 'buffer' });
    const sheets = wb.SheetNames.slice(0, 6).map((name) => {
      const csv = XLSX.utils.sheet_to_csv(wb.Sheets[name]).trim();
      return `## ${name}\n${csv}`;
    });
    const text = sheets.join('\n\n').trim();
    return {
      fileName: params.fileName,
      kind: 'xlsx',
      text,
      charCount: text.length,
      metadata: { sheets: wb.SheetNames },
    };
  }

  if (lower.endsWith('.csv') || mime.includes('csv')) {
    const decoded = buf.toString('utf-8');
    const parsed = Papa.parse<string[]>(decoded, { skipEmptyLines: true });
    const text = (parsed.data || []).map((row) => row.join(' | ')).join('\n').trim();
    return {
      fileName: params.fileName,
      kind: 'csv',
      text,
      charCount: text.length,
      metadata: { rows: parsed.data?.length || 0 },
    };
  }

  const text = buf.toString('utf-8').replace(/\r\n/g, '\n').trim();
  return {
    fileName: params.fileName,
    kind: 'text',
    text,
    charCount: text.length,
  };
}
