/* ============================================================================
 * Motor determinístico pedagógico — Faculdade Hoje (FIN U1, U2, U3 + PSIC U1)
 * 100% alinhado aos conteúdos reais de admFinancasLessons.ts e admPsicologiaLessons.ts
 * ============================================================================ */

// ---------- FIN U1 (fin-mod-1): Partidas Dobradas + Competência vs. Caixa ----------
export interface FinU1Event {
  id: string;
  title: string;
  amount: number;
  debitAccount: string;
  debitType: 'Ativo' | 'Despesa';
  creditAccount: string;
  creditType: 'Ativo' | 'Passivo' | 'PL' | 'Receita';
  dreDecImpact: number;
  cashDecImpact: number;
  cashJanImpact: number;
  assetDelta: number;
  liabilityDelta: number;
  equityDelta: number;
  explanation: string;
}

export const FIN_U1_EVENTS: readonly FinU1Event[] = [
  {
    id: 'aporte-socios',
    title: 'Aporte de capital dos sócios no banco (R$ 50.000)',
    amount: 50000,
    debitAccount: 'Banco / Caixa (Aplicação)',
    debitType: 'Ativo',
    creditAccount: 'Capital Social (Origem)',
    creditType: 'PL',
    dreDecImpact: 0,
    cashDecImpact: 50000,
    cashJanImpact: 0,
    assetDelta: 50000,
    liabilityDelta: 0,
    equityDelta: 50000,
    explanation: 'Aporte de sócios aumenta Caixa (Ativo) e Capital Social (PL). NUNCA é Receita na DRE.',
  },
  {
    id: 'energia-dez-jan',
    title: 'Conta de energia de dezembro vencendo em 10/01 (R$ 1.000)',
    amount: 1000,
    debitAccount: 'Despesa de Energia (Aplicação)',
    debitType: 'Despesa',
    creditAccount: 'Contas a Pagar (Origem)',
    creditType: 'Passivo',
    dreDecImpact: -1000,
    cashDecImpact: 0,
    cashJanImpact: -1000,
    assetDelta: 0,
    liabilityDelta: 1000,
    equityDelta: -1000,
    explanation: 'Pelo Regime de Competência (Lei 6.404/76), o consumo entra na DRE de dezembro mesmo saindo do caixa só em janeiro.',
  },
  {
    id: 'venda-prazo',
    title: 'Venda faturada em dezembro para receber em 30 dias (R$ 12.000)',
    amount: 12000,
    debitAccount: 'Clientes a Receber (Aplicação)',
    debitType: 'Ativo',
    creditAccount: 'Receita de Vendas (Origem)',
    creditType: 'Receita',
    dreDecImpact: 12000,
    cashDecImpact: 0,
    cashJanImpact: 12000,
    assetDelta: 12000,
    liabilityDelta: 0,
    equityDelta: 12000,
    explanation: 'Competência reconhece a receita na entrega/faturamento em dezembro; o dinheiro só entra no caixa em janeiro.',
  },
  {
    id: 'compra-maquina-vista',
    title: 'Compra à vista de impressora industrial (R$ 15.000)',
    amount: 15000,
    debitAccount: 'Máquinas — Imobilizado (Aplicação)',
    debitType: 'Ativo',
    creditAccount: 'Banco / Caixa (Origem)',
    creditType: 'Ativo',
    dreDecImpact: 0,
    cashDecImpact: -15000,
    cashJanImpact: 0,
    assetDelta: 0,
    liabilityDelta: 0,
    equityDelta: 0,
    explanation: 'Fato permutativo: sai dinheiro do Caixa (−Ativo) e entra Máquina (+Ativo). O Ativo Total não muda e não vira despesa imediata na DRE.',
  },
] as const;

export function applyFinU1Events(selectedIds: readonly string[]) {
  const hasAporte = selectedIds.includes('aporte-socios');
  const wantsMaquina = selectedIds.includes('compra-maquina-vista');
  const maquinaBlocked = wantsMaquina && !hasAporte;

  const effectiveIds = maquinaBlocked
    ? selectedIds.filter((id) => id !== 'compra-maquina-vista')
    : selectedIds;

  const chosen = FIN_U1_EVENTS.filter((e) => effectiveIds.includes(e.id));
  const ativo = chosen.reduce((acc, e) => acc + e.assetDelta, 0);
  const passivo = chosen.reduce((acc, e) => acc + e.liabilityDelta, 0);
  const pl = chosen.reduce((acc, e) => acc + e.equityDelta, 0);
  const dreDec = chosen.reduce((acc, e) => acc + e.dreDecImpact, 0);
  const cashDec = chosen.reduce((acc, e) => acc + e.cashDecImpact, 0);
  const cashJan = chosen.reduce((acc, e) => acc + e.cashJanImpact, 0);

  // Composição exata do Ativo derivada do mesmo estado contábil (sempre soma === ativo)
  const maquina = effectiveIds.includes('compra-maquina-vista') ? 15000 : 0;
  const clientes = effectiveIds.includes('venda-prazo') ? 12000 : 0;
  const caixa = cashDec;

  return {
    ativo,
    passivo,
    pl,
    caixa,
    maquina,
    clientes,
    maquinaBlocked,
    balanced: ativo === passivo + pl && caixa + maquina + clientes === ativo,
    dreDec,
    cashDec,
    cashJan,
  };
}

// ---------- FIN U2 (fin-mod-2): Balanço (Uso do Bem) + Cascata da DRE ----------
export interface DreInputs {
  receitaBruta: number;
  deducoes: number;
  cpv: number;
  despOperacionais: number;
  despFinanceiras: number;
  irCsllRate: number; // ex: 0.30 (30% sobre LAIR positivo)
}

export function calculateDreCascade(input: DreInputs) {
  const receitaLiquida = input.receitaBruta - input.deducoes;
  const lucroBruto = receitaLiquida - input.cpv;
  const ebit = lucroBruto - input.despOperacionais;
  const lair = ebit - input.despFinanceiras;
  const irCsll = lair > 0 ? Math.round(lair * input.irCsllRate) : 0;
  const lucroLiquido = lair - irCsll;
  const margemBrutaPct = receitaLiquida > 0 ? Number(((lucroBruto / receitaLiquida) * 100).toFixed(2)) : 0;
  const margemLiquidaPct = receitaLiquida > 0 ? Number(((lucroLiquido / receitaLiquida) * 100).toFixed(2)) : 0;
  return {
    receitaLiquida,
    lucroBruto,
    ebit,
    lair,
    irCsll,
    lucroLiquido,
    margemBrutaPct,
    margemLiquidaPct,
  };
}

// ---------- FIN U3 (fin-mod-3): DRA + DFC (Método Indireto / Direto) ----------
export interface DfcIndirectInputs {
  lucroLiquido: number;
  depreciacao: number;
  deltaClientes: number; // positivo = aumentou a receber (retém caixa)
  deltaFornecedores: number; // positivo = aumentou a pagar (preserva caixa)
  compraImobilizado: number; // saída em Investimento
  emprestimoCaptado: number; // entrada em Financiamento
  outrosResultadosAbrangentes: number; // vai na DRA, não na DRE nem no Caixa
}

export function calculateDfcAndDra(input: DfcIndirectInputs) {
  const caixaOperacional =
    input.lucroLiquido +
    input.depreciacao -
    input.deltaClientes +
    input.deltaFornecedores;
  const caixaInvestimento = -Math.abs(input.compraImobilizado);
  const caixaFinanciamento = input.emprestimoCaptado;
  const variacaoTotalCaixa = caixaOperacional + caixaInvestimento + caixaFinanciamento;
  const resultadoAbrangenteTotal = input.lucroLiquido + input.outrosResultadosAbrangentes;
  return {
    caixaOperacional,
    caixaInvestimento,
    caixaFinanciamento,
    variacaoTotalCaixa,
    resultadoAbrangenteTotal,
  };
}

// ---------- PSIC U1 (psic-mod-1): 3 Fases + Hawthorne + Sociotécnico ----------
export type PsicPhaseId = 'industrial' | 'organizacional' | 'trabalho';

export interface PsicSimulationInput {
  lightPct: number; // 10..100
  socialAttention: 'alta' | 'baixa';
  sociotechnicalAutonomy: boolean;
}

export function evaluatePsicWorkModel(input: PsicSimulationInput) {
  // Modelo didático ilustrativo baseado nos achados de Hawthorne (Elton Mayo) e Tavistock (Eric Trist)
  const base = input.socialAttention === 'alta' ? 76 : 42;
  const lightEffect = input.socialAttention === 'alta' ? (input.lightPct > 15 ? 10 : 6) : Math.round(input.lightPct * 0.22);
  const autonomyBonus = input.sociotechnicalAutonomy ? 10 : 0;
  const productivityIndex = Math.min(100, base + lightEffect + autonomyBonus);
  const wellbeingIndex = Math.min(
    100,
    (input.socialAttention === 'alta' ? 68 : 34) + (input.sociotechnicalAutonomy ? 24 : 4),
  );
  const hawthorneObserved = input.lightPct <= 25 && input.socialAttention === 'alta';
  return { productivityIndex, wellbeingIndex, hawthorneObserved };
}
