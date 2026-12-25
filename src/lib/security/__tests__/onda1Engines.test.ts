import { describe, expect, it } from 'vitest';
import { shieldSensitivePayload, unshieldText } from '../aiPrivacyShield';
import { computeNextFsrsReview, newFsrsCardPayload, type EduFsrsCardRow } from '@/lib/education/fsrsEngine';
import { computeEssayWordDiff } from '@/lib/education/essayDiff';
import { parseBrazilianOfx } from '@/lib/finance/ofxParser';
import { calculateReformTax } from '@/lib/finance/fiscalTaxCalc';

describe('Medusa Onda 1 — Motores e Segurança', () => {
  it('aiPrivacyShield mascara PII sem remover valores em R$ nem dados clínicos e restaura perfeitamente', () => {
    const raw =
      'Titular Abimael Balbino, CPF 123.456.789-00, email teste@exemplo.com, tel (11) 98765-4321, ' +
      'Rua Pastor Luis Goncalves Albano, 120. Fatura Inter R$ 810,10 e exame HbA1c 5.4% TSH 2.1.';
    const res = shieldSensitivePayload(raw);

    expect(res.containsSensitiveDomain).toBe(true);
    expect(res.redactedCount).toBeGreaterThanOrEqual(5);
    expect(res.shieldedText).not.toContain('123.456.789-00');
    expect(res.shieldedText).not.toContain('teste@exemplo.com');
    expect(res.shieldedText).not.toContain('98765-4321');
    expect(res.shieldedText).not.toContain('Abimael Balbino');
    // Capacidade analítica preservada 100%:
    expect(res.shieldedText).toContain('R$ 810,10');
    expect(res.shieldedText).toContain('HbA1c 5.4%');
    expect(res.shieldedText).toContain('TSH 2.1');

    // Restauração reversível:
    const restored = unshieldText(res.shieldedText, res.vault);
    expect(restored).toContain('123.456.789-00');
    expect(restored).toContain('Abimael Balbino');
  });

  it('fsrsEngine agenda revisões reais via ts-fsrs (Good/Easy > Again)', () => {
    const now = new Date('2026-12-25T15:00:00Z');
    const base = newFsrsCardPayload(now);
    const row: EduFsrsCardRow = {
      id: 'c1',
      owner_key: 'abimael',
      card_key: 'adm:takt',
      domain: 'faculdade',
      subject: 'Administração da Produção',
      front: 'O que é Takt Time?',
      back: 'Tempo disponível dividido pela demanda do cliente.',
      ...base,
    };

    const nextEasy = computeNextFsrsReview(row, 'easy', now);
    const nextAgain = computeNextFsrsReview(row, 'again', now);

    expect(nextEasy.reps).toBe(1);
    expect(nextEasy.stability).toBeGreaterThan(0);
    expect(new Date(nextEasy.due).getTime()).toBeGreaterThan(new Date(nextAgain.due).getTime());
  });

  it('parseBrazilianOfx lê extrato OFX, deduplica FITID e ignora pagamento de fatura', () => {
    const sampleOfx = `OFXHEADER:100
CHARSET:1252
<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20270108<TRNAMT>-45.90<FITID>FIT001<MEMO>Supermercado Boa</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20270108<TRNAMT>-45.90<FITID>FIT001<MEMO>Supermercado Boa</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20270110<TRNAMT>-500.00<FITID>FIT002<MEMO>Pagamento de fatura Inter</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20270112<TRNAMT>-24.10<FITID>FIT003<MEMO>Farmacia Sao Paulo</STMTTRN>
</BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;

    const parsed = parseBrazilianOfx(sampleOfx, 'extrato_inter_jan.ofx');
    expect(parsed.bankName).toBe('Banco Inter');
    expect(parsed.transactions).toHaveLength(3); // FIT001 duplicado descartado
    expect(parsed.extracted.amount).toBe(70); // 45.90 + 24.10 (pagamento de fatura ignorado)
    expect(parsed.extracted.matchedCardSlug).toBe('inter');
  });

  it('computeEssayWordDiff destaca exatamente adições e remoções na redação', () => {
    const diff = computeEssayWordDiff(
      'O problema e muito grande no Brasil.',
      'O desafio estrutural persiste de forma aguda no Brasil.',
    );
    expect(diff.addedWords).toBeGreaterThan(0);
    expect(diff.removedWords).toBeGreaterThan(0);
    expect(diff.segments.some((s) => s.type === 'added')).toBe(true);
    expect(diff.segments.some((s) => s.type === 'removed')).toBe(true);
  });

  it('calculateReformTax calcula CBS + IBS + crédito não-cumulativo corretamente', () => {
    const res = calculateReformTax({
      baseValue: 1000,
      category: 'padrao',
      creditInputValue: 100,
    });
    expect(res.cbsValue).toBe(88);
    expect(res.ibsValue).toBe(177);
    expect(res.grossTax).toBe(265);
    expect(res.netTaxPayable).toBe(165);
    expect(res.effectiveRatePct).toBe(16.5);
  });
});
