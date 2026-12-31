export type OperationPresetId = 'fabrica' | 'hospital' | 'fastfood' | 'alfaiate';

export interface FourVsInput {
  volume: number; // 0..100
  variedade: number; // 0..100
  variacao: number; // 0..100
  visibilidade: number; // 0..100
}

export interface PerformanceObjectives {
  qualidade: number;
  velocidade: number;
  confiabilidade: number;
  flexibilidade: number;
  custo: number;
}

export const OPERATION_PRESETS: Record<
  OperationPresetId,
  {
    name: string;
    vs: FourVsInput;
    note: string;
  }
> = {
  fabrica: {
    name: 'Fábrica Toppan / Inapel',
    vs: { volume: 88, variedade: 35, variacao: 40, visibilidade: 20 },
    note: 'Alto volume e baixa visibilidade do cliente final → foco pesado em Custo competitivo, Confiabilidade de entrega e Qualidade padronizada.',
  },
  hospital: {
    name: 'Pronto-Socorro / Hospital',
    vs: { volume: 55, variedade: 92, variacao: 90, visibilidade: 95 },
    note: 'Variedade, variação e visibilidade altíssimas (o paciente está dentro da operação!). Qualidade (vida), Flexibilidade e Velocidade vencem Custo.',
  },
  fastfood: {
    name: 'Fast-Food (McDonald’s)',
    vs: { volume: 95, variedade: 22, variacao: 65, visibilidade: 78 },
    note: 'Altíssimo volume e cardápio enxuto → padronização extrema para entregar Velocidade e Custo baixo.',
  },
  alfaiate: {
    name: 'Ateliê / Alfaiataria',
    vs: { volume: 15, variedade: 96, variacao: 50, visibilidade: 88 },
    note: 'Baixo volume e variedade máxima → Flexibilidade e Qualidade artesanal no topo, com Custo unitário mais alto.',
  },
};

function clamp(v: number, min = 15, max = 98): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

/**
 * Traduz o perfil dos 4 Vs (Slack) nos 5 Objetivos de Desempenho.
 * Alto volume + baixa variedade eleva eficiência em Custo;
 * Alta variedade + variação eleva demanda por Flexibilidade;
 * Alta visibilidade eleva exigência de Qualidade percebida e Velocidade de atendimento.
 */
export function calculatePerformanceFromFourVs(vs: FourVsInput): PerformanceObjectives {
  const custo = clamp(24 + vs.volume * 0.62 - vs.variedade * 0.25 + (100 - vs.visibilidade) * 0.2);
  const flexibilidade = clamp(18 + vs.variedade * 0.68 + vs.variacao * 0.22 - vs.volume * 0.12);
  const velocidade = clamp(32 + vs.volume * 0.38 + vs.visibilidade * 0.22 - vs.variedade * 0.15);
  const confiabilidade = clamp(42 + (100 - vs.variacao) * 0.32 + vs.volume * 0.2);
  const qualidade = clamp(58 + vs.visibilidade * 0.22 + vs.variedade * 0.14);
  return { qualidade, velocidade, confiabilidade, flexibilidade, custo };
}

/* ============================================================================
 * U3: Layout / Arranjo Físico
 * ============================================================================ */
export type LayoutKind = 'posicional' | 'funcional' | 'celular' | 'produto';

export interface LayoutSpec {
  id: LayoutKind;
  short: string;
  title: string;
  example: string;
  distanceMeters: number;
  flexibilityPct: number;
  volumePct: number;
  unitCostLabel: string;
  desc: string;
}

export const LAYOUT_SPECS: Record<LayoutKind, LayoutSpec> = {
  posicional: {
    id: 'posicional',
    short: 'Posicional',
    title: 'Posicional (Posição Fixa)',
    example: 'Estaleiro (Navio), Avião, Obra Civil',
    distanceMeters: 14,
    flexibilityPct: 95,
    volumePct: 15,
    unitCostLabel: 'Muito alto',
    desc: 'O produto é grande ou delicado demais para se mover: máquinas, materiais e equipe vão até ele.',
  },
  funcional: {
    id: 'funcional',
    short: 'Funcional',
    title: 'Funcional (Por Processo)',
    example: 'Hospital, Oficina, Supermercado',
    distanceMeters: 120,
    flexibilityPct: 88,
    volumePct: 42,
    unitCostLabel: 'Médio-alto',
    desc: 'Máquinas parecidas ficam agrupadas por setor. Muita flexibilidade, mas as peças/clientes fazem zigue-zague longo (120m)!',
  },
  celular: {
    id: 'celular',
    short: 'Celular (em U)',
    title: 'Celular (Célula em U)',
    example: 'Fábrica Lean, Mini-célula de Montagem',
    distanceMeters: 32,
    flexibilityPct: 72,
    volumePct: 74,
    unitCostLabel: 'Equilibrado',
    desc: 'Junta numa mesma célula as máquinas de uma família de produtos: corta drasticamente a distância (32m) preservando boa flexibilidade.',
  },
  produto: {
    id: 'produto',
    short: 'Por Produto',
    title: 'Por Produto (Em Linha)',
    example: 'Montadora de Carros, Engarrafadora',
    distanceMeters: 22,
    flexibilityPct: 18,
    volumePct: 98,
    unitCostLabel: 'Menor custo',
    desc: 'Estações na sequência exata da montagem. Fluxo reto (22m), altíssimo volume e menor custo unitário — mas difícil mudar de produto.',
  },
};

/* ============================================================================
 * U4: Explosão BOM & MRP com Lead Time (Retrocesso no Tempo)
 * ============================================================================ */
export interface MrpExplosionResult {
  demandBikes: number;
  deliveryWeek: number;
  frames: { gross: number; stock: number; net: number; releaseWeek: number };
  wheels: { gross: number; stock: number; net: number; releaseWeek: number };
  tires: { gross: number; stock: number; net: number; releaseWeek: number };
}

export function calculateMrpExplosion(
  demandBikes: number,
  stockFrames: number,
  stockWheels: number,
  stockTires: number,
  deliveryWeek = 6,
): MrpExplosionResult {
  const grossFrames = demandBikes * 1;
  const netFrames = Math.max(0, grossFrames - stockFrames);
  const grossWheels = demandBikes * 2;
  const netWheels = Math.max(0, grossWheels - stockWheels);
  const grossTires = netWheels * 1;
  const netTires = Math.max(0, grossTires - stockTires);

  return {
    demandBikes,
    deliveryWeek,
    frames: {
      gross: grossFrames,
      stock: stockFrames,
      net: netFrames,
      releaseWeek: Math.max(1, deliveryWeek - 2),
    },
    wheels: {
      gross: grossWheels,
      stock: stockWheels,
      net: netWheels,
      releaseWeek: Math.max(1, deliveryWeek - 1),
    },
    tires: {
      gross: grossTires,
      stock: stockTires,
      net: netTires,
      releaseWeek: Math.max(1, deliveryWeek - 2),
    },
  };
}

/* ============================================================================
 * U5: Rede PERT-CPM + Balanceamento de Linha (Takt Time & Gargalo)
 * ============================================================================ */
export interface PertCpmResult {
  pathTop: number;
  pathBot: number;
  projectDays: number;
  topIsCritical: boolean;
  botIsCritical: boolean;
  slackTop: number;
  slackBot: number;
}

export function calculatePertCpm(durB: number, durC: number, durA = 2, durD = 3, durE = 4): PertCpmResult {
  const pathTop = durA + durB + durD;
  const pathBot = durA + durC + durE;
  const projectDays = Math.max(pathTop, pathBot);
  return {
    pathTop,
    pathBot,
    projectDays,
    topIsCritical: pathTop >= pathBot,
    botIsCritical: pathBot >= pathTop,
    slackTop: Math.max(0, projectDays - pathTop),
    slackBot: Math.max(0, projectDays - pathBot),
  };
}

export interface LineBalanceResult {
  taktTime: number;
  bottleneckIndex: number;
  bottleneckCycle: number;
  maxCapacity: number;
  efficiencyPct: number;
  meetsDemand: boolean;
  wipBeforeB: number;
  wipBeforeC: number;
}

export function calculateLineBalance(
  availableMinutes: number,
  dailyDemand: number,
  cycles: [number, number, number],
  mode: 'push' | 'pull',
): LineBalanceResult {
  const taktTime = dailyDemand > 0 ? Number((availableMinutes / dailyDemand).toFixed(2)) : 0;
  let bottleneckIndex = 0;
  for (let i = 1; i < cycles.length; i++) {
    if (cycles[i] > cycles[bottleneckIndex]) bottleneckIndex = i;
  }
  const bottleneckCycle = cycles[bottleneckIndex];
  const maxCapacity = bottleneckCycle > 0 ? Math.floor(availableMinutes / bottleneckCycle) : 0;
  const totalWork = cycles[0] + cycles[1] + cycles[2];
  const efficiencyPct = bottleneckCycle > 0 ? Math.min(100, Math.round((totalWork / (3 * bottleneckCycle)) * 100)) : 0;
  const meetsDemand = maxCapacity >= dailyDemand;

  const wipBeforeB =
    mode === 'pull'
      ? cycles[1] > cycles[0] ? 1 : 0
      : Math.max(0, Math.min(6, Math.round((cycles[1] - cycles[0]) * 1.4)));
  const wipBeforeC =
    mode === 'pull'
      ? cycles[2] > cycles[1] ? 1 : 0
      : Math.max(0, Math.min(6, Math.round((cycles[2] - cycles[1]) * 1.4)));

  return {
    taktTime,
    bottleneckIndex,
    bottleneckCycle,
    maxCapacity,
    efficiencyPct,
    meetsDemand,
    wipBeforeB,
    wipBeforeC,
  };
}

/* ============================================================================
 * U6: Produção mais Limpa (P+L) vs. Fim-de-Tubo
 * ============================================================================ */
export interface CleanerProductionResult {
  baselineWasteKg: number;
  preventedKg: number;
  reusedKg: number;
  disposedKg: number;
  endOfPipeCost: number;
  plCost: number;
  savingsBrl: number;
}

export function calculateCleanerProduction(
  baselineWasteKg: number,
  preventionPct: number,
  reusePct: number,
  disposalCostPerKg = 18,
): CleanerProductionResult {
  const preventedKg = Math.round(baselineWasteKg * (preventionPct / 100));
  const afterPrevention = baselineWasteKg - preventedKg;
  const reusedKg = Math.round(afterPrevention * (reusePct / 100));
  const disposedKg = Math.max(0, afterPrevention - reusedKg);
  const endOfPipeCost = baselineWasteKg * disposalCostPerKg;
  const plCost = disposedKg * disposalCostPerKg;
  const savingsBrl = Math.max(0, endOfPipeCost - plCost);
  return {
    baselineWasteKg,
    preventedKg,
    reusedKg,
    disposedKg,
    endOfPipeCost,
    plCost,
    savingsBrl,
  };
}
