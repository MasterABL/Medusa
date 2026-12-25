/**
 * Simulador educativo Fiscal Tech — Reforma Tributária (CBS + IBS + IS · LC 214/2025).
 * Referência oficial Receita Federal: alíquota-padrão estimada ~26,5% (CBS ~8,8% + IBS ~17,7%),
 * redução de 60% para saúde/educação/transporte/alimentos selecionados, e 0% cesta básica nacional.
 */

export type FiscalRegimeCategory = 'padrao' | 'reduzida_60' | 'reduzida_30' | 'cesta_basica_zero' | 'seletivo';

export interface FiscalCalculationInput {
  baseValue: number;
  category: FiscalRegimeCategory;
  selectiveRatePct?: number; // Ex.: bebidas açucaradas, veículos poluentes
  creditInputValue?: number; // Não-cumulatividade plena (créditos pagos na etapa anterior)
}

export interface FiscalCalculationResult {
  baseValue: number;
  cbsRatePct: number;
  ibsRatePct: number;
  isRatePct: number;
  cbsValue: number;
  ibsValue: number;
  isValue: number;
  grossTax: number;
  creditUsed: number;
  netTaxPayable: number;
  effectiveRatePct: number;
  totalWithTax: number;
}

const DEFAULT_CBS = 8.8;
const DEFAULT_IBS = 17.7;

function r2(n: number): number {
  return Math.round((Number(n) || 0) * 100) / 100;
}

export function calculateReformTax(input: FiscalCalculationInput): FiscalCalculationResult {
  const base = Math.max(0, Number(input.baseValue) || 0);
  const multiplier =
    input.category === 'cesta_basica_zero'
      ? 0
      : input.category === 'reduzida_60'
        ? 0.4
        : input.category === 'reduzida_30'
          ? 0.7
          : 1;

  const cbsRatePct = r2(DEFAULT_CBS * multiplier);
  const ibsRatePct = r2(DEFAULT_IBS * multiplier);
  const isRatePct = input.category === 'seletivo' ? Math.max(0, Number(input.selectiveRatePct ?? 10)) : 0;

  const cbsValue = r2(base * (cbsRatePct / 100));
  const ibsValue = r2(base * (ibsRatePct / 100));
  const isValue = r2(base * (isRatePct / 100));
  const grossTax = r2(cbsValue + ibsValue + isValue);
  const creditUsed = r2(Math.min(grossTax, Math.max(0, Number(input.creditInputValue) || 0)));
  const netTaxPayable = r2(Math.max(0, grossTax - creditUsed));
  const effectiveRatePct = base > 0 ? r2((netTaxPayable / base) * 100) : 0;

  return {
    baseValue: base,
    cbsRatePct,
    ibsRatePct,
    isRatePct,
    cbsValue,
    ibsValue,
    isValue,
    grossTax,
    creditUsed,
    netTaxPayable,
    effectiveRatePct,
    totalWithTax: r2(base + netTaxPayable),
  };
}
