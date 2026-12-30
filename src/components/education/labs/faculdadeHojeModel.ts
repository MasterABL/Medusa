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

// ---------- FIN U4 (fin-mod-4): DVA (Parte I = Parte II) + DMPL ----------
export interface DvaInputs {
  receitas: number;
  insumosTerceiros: number;
  depreciacao: number;
  receitasFinanceiras: number;
  pessoal: number;
  governo: number;
  jurosAlugueis: number;
}

export function calculateDva(input: DvaInputs) {
  const vaBruto = Math.max(0, input.receitas - input.insumosTerceiros);
  const vaLiquido = Math.max(0, vaBruto - input.depreciacao);
  const vaDistribuir = vaLiquido + Math.max(0, input.receitasFinanceiras);
  const capitalProprio = Math.max(0, vaDistribuir - input.pessoal - input.governo - input.jurosAlugueis);
  const totalDistribuido = input.pessoal + input.governo + input.jurosAlugueis + capitalProprio;
  const pct = (v: number) => (vaDistribuir > 0 ? Number(((v / vaDistribuir) * 100).toFixed(1)) : 0);
  return {
    vaBruto,
    vaLiquido,
    vaDistribuir,
    capitalProprio,
    totalDistribuido,
    reconciled: totalDistribuido === vaDistribuir,
    shares: {
      pessoalPct: pct(input.pessoal),
      governoPct: pct(input.governo),
      terceirosPct: pct(input.jurosAlugueis),
      sociosPct: pct(capitalProprio),
    },
  };
}

export interface DmplEvent {
  id: string;
  label: string;
  capitalDelta: number;
  reservasDelta: number;
  lucrosAcumDelta: number;
  explanation: string;
}

export const FIN_U4_DMPL_EVENTS: readonly DmplEvent[] = [
  {
    id: 'aumento-capital',
    label: 'Aumento de capital pelos sócios (+R$ 40k)',
    capitalDelta: 40000,
    reservasDelta: 0,
    lucrosAcumDelta: 0,
    explanation: 'Entrada de novos recursos dos sócios aumenta o Capital Social e o PL total.',
  },
  {
    id: 'lucro-exercicio',
    label: 'Lucro líquido do exercício (+R$ 60k)',
    capitalDelta: 0,
    reservasDelta: 0,
    lucrosAcumDelta: 60000,
    explanation: 'O lucro apurado na DRE entra em Lucros Acumulados antes da destinação.',
  },
  {
    id: 'reserva-lucros',
    label: 'Constituição de Reserva Legal/Expansão (R$ 20k)',
    capitalDelta: 0,
    reservasDelta: 20000,
    lucrosAcumDelta: -20000,
    explanation: 'Transferência interna no PL: sai de Lucros Acumulados e vai para Reservas (PL total não muda!).',
  },
  {
    id: 'dividendos',
    label: 'Distribuição de dividendos aos sócios (−R$ 25k)',
    capitalDelta: 0,
    reservasDelta: 0,
    lucrosAcumDelta: -25000,
    explanation: 'Dividendos reduzem o Patrimônio Líquido pois saem da empresa para os acionistas.',
  },
] as const;

export function calculateDmpl(selectedIds: readonly string[]) {
  const initial = { capital: 100000, reservas: 20000, lucrosAcum: 15000 };
  const initialTotal = initial.capital + initial.reservas + initial.lucrosAcum;
  const chosen = FIN_U4_DMPL_EVENTS.filter((e) => selectedIds.includes(e.id));
  const capital = initial.capital + chosen.reduce((a, e) => a + e.capitalDelta, 0);
  const reservas = initial.reservas + chosen.reduce((a, e) => a + e.reservasDelta, 0);
  const lucrosAcum = initial.lucrosAcum + chosen.reduce((a, e) => a + e.lucrosAcumDelta, 0);
  const finalTotal = capital + reservas + lucrosAcum;
  return {
    initial,
    initialTotal,
    final: { capital, reservas, lucrosAcum },
    finalTotal,
    netVariation: finalTotal - initialTotal,
  };
}

// ---------- FIN U5 (fin-mod-5): DOAR (Origens - Aplicações = ΔCCL) ----------
export interface DoarEvent {
  id: string;
  label: string;
  kind: 'origem' | 'aplicacao';
  amount: number;
  explanation: string;
}

export const FIN_U5_DOAR_EVENTS: readonly DoarEvent[] = [
  {
    id: 'lucro-op',
    label: 'Lucro ajustado das operações (+R$ 45k)',
    kind: 'origem',
    amount: 45000,
    explanation: 'Origem: geração operacional traz folga financeira de curto prazo (aumenta CCL).',
  },
  {
    id: 'emprestimo-lp',
    label: 'Captação de empréstimo de longo prazo (+R$ 50k)',
    kind: 'origem',
    amount: 50000,
    explanation: 'Origem: entra caixa hoje (AC sobe) com dívida só no longo prazo (PC não sobe) -> aumenta CCL.',
  },
  {
    id: 'compra-imob',
    label: 'Compra à vista de máquina industrial (−R$ 40k)',
    kind: 'aplicacao',
    amount: 40000,
    explanation: 'Aplicação: consome caixa de curto prazo para imobilizado de longo prazo -> reduz CCL.',
  },
  {
    id: 'div-doar',
    label: 'Distribuição de dividendos (−R$ 20k)',
    kind: 'aplicacao',
    amount: 20000,
    explanation: 'Aplicação: destinação de recursos fora da empresa reduz a folga de curto prazo (CCL).',
  },
] as const;

export function calculateDoarCcl(initialAc: number, initialPc: number, selectedIds: readonly string[]) {
  const initialCcl = initialAc - initialPc;
  const chosen = FIN_U5_DOAR_EVENTS.filter((e) => selectedIds.includes(e.id));
  const origens = chosen.filter((e) => e.kind === 'origem').reduce((a, e) => a + e.amount, 0);
  const aplicacoes = chosen.filter((e) => e.kind === 'aplicacao').reduce((a, e) => a + e.amount, 0);
  const deltaCcl = origens - aplicacoes;
  const finalCcl = initialCcl + deltaCcl;
  const finalAc = Math.max(0, initialAc + deltaCcl);
  const liquidezCorrente = initialPc > 0 ? Number((finalAc / initialPc).toFixed(2)) : 0;
  return {
    initialCcl,
    origens,
    aplicacoes,
    deltaCcl,
    finalCcl,
    finalAc,
    finalPc: initialPc,
    liquidezCorrente,
    reconciled: finalCcl - initialCcl === origens - aplicacoes,
  };
}
