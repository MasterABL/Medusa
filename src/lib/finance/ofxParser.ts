/**
 * Parser brasileiro de extratos/faturas OFX (Frente 3 Finanças).
 * Suporta UTF-8 e ISO-8859-1/Windows-1252, deduplicação por FITID e conversão para prévia do Medusa.
 */
import { getTodayBrtIso } from '@/lib/dateBrt';
import type { ExtractedFinanceDocument } from './types';

export interface ParsedOfxTransaction {
  fitid: string;
  date: string; // YYYY-MM-DD
  amount: number;
  description: string;
  type: 'DEBIT' | 'CREDIT';
}

function decodeOfxBuffer(buf: Buffer | Uint8Array): string {
  const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
  const utf8 = b.toString('utf-8');
  if (/CHARSET:\s*1252|ENCODING:\s*ISO-8859-1/i.test(utf8.slice(0, 600)) || utf8.includes('\uFFFD')) {
    return b.toString('latin1');
  }
  return utf8;
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}>([^<\\r\\n]+)`, 'i');
  const m = block.match(re);
  return m?.[1]?.trim() || '';
}

function parseOfxDate(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 8) {
    return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
  }
  return getTodayBrtIso();
}

export function parseBrazilianOfx(
  input: Buffer | Uint8Array | string,
  fileName = 'extrato.ofx',
): {
  bankName: string;
  transactions: ParsedOfxTransaction[];
  extracted: ExtractedFinanceDocument;
} {
  const text = typeof input === 'string' ? input : decodeOfxBuffer(input);
  const low = `${fileName}\n${text.slice(0, 2000)}`.toLowerCase();

  let matchedCardSlug: string | null = null;
  let bankName = 'Extrato Bancário (OFX)';
  if (/nubank|nu pagamentos|0260/.test(low)) {
    matchedCardSlug = 'nubank';
    bankName = 'Nubank';
  } else if (/inter|0077/.test(low)) {
    matchedCardSlug = 'inter';
    bankName = 'Banco Inter';
  } else if (/picpay|0380/.test(low)) {
    matchedCardSlug = 'picpay';
    bankName = 'PicPay';
  }

  const blocks = text.match(/<STMTTRN>[\s\S]*?(?:<\/STMTTRN>|(?=<STMTTRN>|<\/BANKTRANLIST>))/gi) || [];
  const seenFitIds = new Set<string>();
  const transactions: ParsedOfxTransaction[] = [];

  for (let i = 0; i < blocks.length; i++) {
    const blk = blocks[i];
    const amtRaw = extractTag(blk, 'TRNAMT').replace(',', '.');
    const amount = Number(amtRaw);
    if (!Number.isFinite(amount) || amount === 0) continue;

    const date = parseOfxDate(extractTag(blk, 'DTPOSTED'));
    const memo = extractTag(blk, 'MEMO') || extractTag(blk, 'NAME') || 'Lançamento OFX';
    const rawFitId = extractTag(blk, 'FITID') || `${date}:${amount.toFixed(2)}:${memo.slice(0, 24)}:${i}`;
    if (seenFitIds.has(rawFitId)) continue;
    seenFitIds.add(rawFitId);

    transactions.push({
      fitid: rawFitId,
      date,
      amount: Math.round(amount * 100) / 100,
      description: memo.slice(0, 120),
      type: amount < 0 ? 'DEBIT' : 'CREDIT',
    });
  }

  const consumptionDebits = transactions.filter(
    (t) => t.type === 'DEBIT' && !/pagamento de fatura|pagamento recebido|transfer[êe]ncia mesma titularidade/i.test(t.description),
  );
  const totalOutflow =
    Math.round(consumptionDebits.reduce((sum, t) => sum + Math.abs(t.amount), 0) * 100) / 100;

  const latestDate =
    transactions
      .map((t) => t.date)
      .sort()
      .slice(-1)[0] || getTodayBrtIso();

  const extracted: ExtractedFinanceDocument = {
    documentType: matchedCardSlug ? 'fatura_cartao' : 'gasto_variavel',
    issuerName: bankName,
    matchedCardSlug,
    amount: totalOutflow > 0 ? totalOutflow : null,
    dueDate: latestDate,
    referenceMonth: latestDate.slice(0, 7),
    confidence: consumptionDebits.length > 0 ? 0.94 : 0.45,
    needsReviewFields: consumptionDebits.length > 0 ? [] : ['amount'],
    summary: `OFX lido com ${transactions.length} lançamento(s) únicos (deduplicados por FITID) · total de saídas R$ ${totalOutflow.toFixed(2).replace('.', ',')}.`,
    lineItems: consumptionDebits
      .sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount))
      .slice(0, 8)
      .map((t) => ({
        description: t.description,
        amount: Math.abs(t.amount),
        date: t.date,
      })),
  };

  return { bankName, transactions, extracted };
}
