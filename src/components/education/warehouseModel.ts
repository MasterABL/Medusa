export type WarehouseZoneId = 'overview' | 'doca' | 'zonaA' | 'zonaB' | 'zonaC' | 'empilhadeira';

export type WarehouseStageId = 'recebimento' | 'armazenamento' | 'separacao' | 'expedicao';

export interface WarehouseStageDef {
  id: WarehouseStageId;
  index: number;
  label: string;
  shortLabel: string;
  focusZone: WarehouseZoneId;
  progressTarget: number; // 0..1 na trajetória contínua sem teleporte
  summary: string;
  causeEffect: string;
}

export interface WarehouseZoneInfo {
  id: WarehouseZoneId;
  title: string;
  badge: string;
  abcRule: string;
  hypothesisNote: string;
  detail: string;
}

export interface InventoryAuditSku {
  id: string;
  code: string;
  name: string;
  abcClass: 'A' | 'B' | 'C';
  zone: 'zonaA' | 'zonaB' | 'zonaC';
  valueShareNote: string;
  cycleFrequency: string;
  systemQty: number;
  physicalQty: number;
  rootCauseHint: string;
}

export interface ForkliftPose {
  /** Posição X no espaço Blender (Y fixo no corredor amarelo -0.68, sem colisão com racks em Y=1.55) */
  x: number;
  /** Altura relativa dos garfos em relação ao repouso (0..0.28) */
  forkLiftZ: number;
  /** Etapa derivada exclusivamente do estado único `progress` */
  stage: WarehouseStageId;
}

export const WAREHOUSE_STAGES: readonly WarehouseStageDef[] = [
  {
    id: 'recebimento',
    index: 0,
    label: '1. Recebimento',
    shortLabel: 'Recebimento',
    focusZone: 'doca',
    progressTarget: 0,
    summary: 'A porta da doca abre, o caminhão encosta de ré e o palete é descarregado pela rampa para conferência no totem verde.',
    causeEffect: 'Erro na conferência de entrada vira divergência de inventário na prateleira.',
  },
  {
    id: 'armazenamento',
    index: 1,
    label: '2. Armazenamento',
    shortLabel: 'Armazenamento',
    focusZone: 'zonaA',
    progressTarget: 0.36,
    summary: 'A empilhadeira pega o palete conferido na doca, percorre o corredor amarelo e ergue os garfos para guardar na Zona A.',
    causeEffect: 'Endereçamento claro perto da doca reduz deslocamento e acelera o inventário rotativo.',
  },
  {
    id: 'separacao',
    index: 2,
    label: '3. Separação (Picking)',
    shortLabel: 'Separação',
    focusZone: 'zonaA',
    progressTarget: 0.64,
    summary: 'O carrinho de picking percorre Zona A e Zona B coletando só as caixas do pedido e leva para a bancada de conferência com scanner.',
    causeEffect: 'Separar por pedido e conferir na bancada evita enviar item errado e detecta furo de estoque na hora.',
  },
  {
    id: 'expedicao',
    index: 3,
    label: '4. Expedição',
    shortLabel: 'Expedição',
    focusZone: 'doca',
    progressTarget: 0.94,
    summary: 'A porta da doca abre de novo, a empilhadeira leva o pedido separado até o caminhão e o sistema dá baixa na hora da saída.',
    causeEffect: 'Baixa sincronizada mantém a acuracidade do estoque acima da meta (95%–98%).',
  },
] as const;

export const WAREHOUSE_ZONES: Record<WarehouseZoneId, WarehouseZoneInfo> = {
  overview: {
    id: 'overview',
    title: 'Visão geral do depósito',
    badge: 'Layout ilustrativo · Curva ABC',
    abcRule: 'A Curva ABC classifica itens pelo valor de consumo no período (preço unitário × demanda), não automaticamente pelo giro físico.',
    hypothesisNote: 'Hipótese didática: posicionar itens Classe A perto da doca e auditá-los com mais frequência reduz custo de erro e deslocamento quando alto valor coincide com saída frequente.',
    detail: 'Clique em qualquer área na maquete 3D ou nos botões acima para aproximar a câmera, acompanhar o fluxo da empilhadeira e auditar a acuracidade do inventário rotativo.',
  },
  doca: {
    id: 'doca',
    title: 'Doca · Recebimento e Expedição',
    badge: 'Entrada e saída',
    abcRule: 'Todo erro de recebimento ou baixa atrasada na expedição gera divergência entre o sistema (ERP) e a prateleira.',
    hypothesisNote: 'O totem verde simboliza a conferência de nota/etiqueta antes de mover o palete para o corredor.',
    detail: 'Porta seccional, bolardos de segurança e área demarcada em amarelo onde os lotes entram conferidos e saem faturados.',
  },
  zonaA: {
    id: 'zonaA',
    title: '01 Zona A · Alto Valor de Consumo',
    badge: 'Classe A · ~20% itens · ~80% valor',
    abcRule: 'Poucos itens concentram a maior parte do valor financeiro consumido no período — qualquer divergência pesa muito no resultado.',
    hypothesisNote: 'Hipótese didática: contagem rotativa semanal e posição próxima à doca para agilizar conferência e movimentação.',
    detail: 'Porta-paletes em laranja segurança com torre âmbar de prioridade. Contém os SKUs de maior impacto financeiro na auditoria abaixo.',
  },
  zonaB: {
    id: 'zonaB',
    title: '02 Zona B · Valor Intermediário',
    badge: 'Classe B · ~30% itens · ~15% valor',
    abcRule: 'Grupo intermediário em valor de consumo no período: merece controle estruturado, sem exigir a intensidade semanal da Classe A.',
    hypothesisNote: 'Hipótese didática: corredor central e contagem rotativa mensal.',
    detail: 'Porta-paletes em azul-petróleo industrial com torre verde. Um dos itens desta zona apresenta divergência para você auditar.',
  },
  zonaC: {
    id: 'zonaC',
    title: '03 Zona C · Menor Valor Unitário',
    badge: 'Classe C · ~50% itens · ~5% valor',
    abcRule: 'Muitos itens diferentes que somam pequena fração do valor total consumido no período.',
    hypothesisNote: 'Hipótese didática: fundo do depósito e contagem rotativa trimestral para não gastar esforço desproporcional da equipe.',
    detail: 'Porta-paletes em aço escuro com maior densidade de caixas menores em três níveis.',
  },
  empilhadeira: {
    id: 'empilhadeira',
    title: 'Empilhadeira · Fluxo no Corredor',
    badge: 'Movimentação sincronizada',
    abcRule: 'O palete permanece solidário aos garfos durante todo o percurso entre a Doca e a Zona A — sem teleporte nem invasão de prateleira.',
    hypothesisNote: 'Use Rodar, Pausar, Avançar etapa ou Reiniciar para acompanhar cada fase do fluxo.',
    detail: 'Opera exclusivamente dentro do corredor amarelo frontal, elevando os garfos na aproximação da Zona A e baixando na Doca.',
  },
};

export const INVENTORY_AUDIT_SKUS: readonly InventoryAuditSku[] = [
  {
    id: 'sku-a1',
    code: 'SKU-A1',
    name: 'Bobina Filme Premium',
    abcClass: 'A',
    zone: 'zonaA',
    valueShareNote: 'Classe A · alto valor de consumo',
    cycleFrequency: 'Contagem semanal (hipótese)',
    systemQty: 120,
    physicalQty: 118,
    rootCauseHint: '2 bobinas saíram para produção sem baixa imediata no terminal da doca.',
  },
  {
    id: 'sku-a2',
    code: 'SKU-A2',
    name: 'Tinta Especial UV',
    abcClass: 'A',
    zone: 'zonaA',
    valueShareNote: 'Classe A · alto valor de consumo',
    cycleFrequency: 'Contagem semanal (hipótese)',
    systemQty: 85,
    physicalQty: 85,
    rootCauseHint: 'Saldo físico coincide exatamente com o sistema.',
  },
  {
    id: 'sku-b1',
    code: 'SKU-B1',
    name: 'Caixa Papelão 40cm',
    abcClass: 'B',
    zone: 'zonaB',
    valueShareNote: 'Classe B · valor intermediário',
    cycleFrequency: 'Contagem mensal (hipótese)',
    systemQty: 500,
    physicalQty: 492,
    rootCauseHint: '8 unidades avariadas no manuseio não foram registradas como perda.',
  },
  {
    id: 'sku-c1',
    code: 'SKU-C1',
    name: 'Fita Adesiva Comum',
    abcClass: 'C',
    zone: 'zonaC',
    valueShareNote: 'Classe C · baixo valor agregado',
    cycleFrequency: 'Contagem trimestral (hipótese)',
    systemQty: 1200,
    physicalQty: 1200,
    rootCauseHint: 'Saldo físico coincide exatamente com o sistema.',
  },
] as const;

export const FINAL_CHECK_QUESTION = {
  prompt: 'Se um depósito auditou 200 SKUs no inventário rotativo e 190 bateram exatamente com o saldo do sistema, qual é a acuracidade e por que a Classe A costuma ser contada primeiro?',
  options: [
    {
      id: 'opt-a',
      label: '95% de acuracidade; a Classe A concentra a maior parte do valor de consumo no período.',
      correct: true,
      feedback: 'Correto! (190 ÷ 200) × 100 = 95%. Priorizar a Classe A protege a maior fatia do valor financeiro sem precisar fechar o depósito inteiro.',
    },
    {
      id: 'opt-b',
      label: '90% de acuracidade; a Classe A sempre tem mais unidades físicas que a Classe C.',
      correct: false,
      feedback: 'Atenção: 190 ÷ 200 = 95%, e a Classe A é definida pelo valor de consumo no período — normalmente tem menos itens, não mais.',
    },
    {
      id: 'opt-c',
      label: '5% de acuracidade; só o inventário geral anual permite corrigir divergências.',
      correct: false,
      feedback: '5% é o percentual de divergência, não de acuracidade. O inventário rotativo corrige divergências continuamente sem parar a operação.',
    },
  ],
} as const;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (t: number) => t * t * (3 - 2 * t);

/**
 * Calcula a pose 3D da empilhadeira e dos garfos a partir de um ÚNICO progresso normalizado (0..1).
 * Limites rígidos garantem ausência de teleporte e ausência de colisão:
 * - X sempre contido em [-3.20 (Doca), -1.05 (Zona A)]
 * - Altura de garfos sempre contida em [0.00, 0.26]
 */
export function evaluateForkliftPose(rawProgress: number): ForkliftPose {
  const p = clamp01(rawProgress);

  // Segmento 1 (0.00 -> 0.34): Recebimento na Doca (-3.20) -> Armazenamento na Zona A (-1.05)
  if (p < 0.34) {
    const t = smoothstep(p / 0.34);
    const x = lerp(-3.2, -1.05, t);
    const forkLiftZ = lerp(0.0, 0.24, smoothstep(clamp01((p - 0.14) / 0.2)));
    return { x, forkLiftZ, stage: p < 0.17 ? 'recebimento' : 'armazenamento' };
  }

  // Segmento 2 (0.34 -> 0.68): Acomodação / Separação na Zona A (-1.05 -> -1.85)
  if (p < 0.68) {
    const t = smoothstep((p - 0.34) / 0.34);
    const x = lerp(-1.05, -1.85, t);
    const forkLiftZ = lerp(0.24, 0.16, t);
    return { x, forkLiftZ, stage: p < 0.5 ? 'armazenamento' : 'separacao' };
  }

  // Segmento 3 (0.68 -> 1.00): Transporte para Expedição na Doca (-1.85 -> -3.20)
  const t = smoothstep((p - 0.68) / 0.32);
  const x = lerp(-1.85, -3.2, t);
  const forkLiftZ = lerp(0.16, 0.0, smoothstep(clamp01((p - 0.78) / 0.22)));
  return { x, forkLiftZ, stage: p < 0.86 ? 'separacao' : 'expedicao' };
}

export interface WarehouseChoreography {
  stage: WarehouseStageId;
  /** 0 = porta fechada, 1 = porta totalmente aberta (subindo no Recebimento e na Expedição) */
  doorOpen: number;
  /** 0 = caminhão afastado, 1 = caminhão encostado na doca */
  truckDocked: number;
  /** 0..1: descarga do palete de dentro do caminhão até o piso da doca */
  incomingPalletProgress: number;
  /** Totem verde piscando na conferência de entrada */
  totemActive: boolean;
  /** Posição X do carrinho de picking no corredor frontal (Zona A -> Zona B -> Bancada de Picking) */
  pickingCartX: number;
  /** Quantas caixas do pedido (0..3) já foram coletadas no carrinho de picking */
  pickedBoxCount: number;
  /** Scanner verde da bancada de separação ativo */
  pickingScannerActive: boolean;
  /** 0..1: carregamento do pedido final para dentro do caminhão na Expedição */
  dispatchLoadProgress: number;
}

export function evaluateWarehouseChoreography(rawProgress: number): WarehouseChoreography {
  const p = clamp01(rawProgress);
  const { stage } = evaluateForkliftPose(p);

  // Porta da doca já abre no Recebimento (0..0.22) e abre novamente na Expedição (0.76..1.00)
  let doorOpen = 0;
  if (p < 0.22) {
    doorOpen = 1 - smoothstep(clamp01((p - 0.16) / 0.06));
  } else if (p > 0.76) {
    doorOpen = smoothstep(clamp01((p - 0.76) / 0.06));
  }

  // Caminhão encostado na doca durante o Recebimento e novamente na Expedição
  let truckDocked = 0;
  if (p < 0.24) {
    truckDocked = 1 - smoothstep(clamp01((p - 0.18) / 0.06));
  } else if (p > 0.75) {
    truckDocked = smoothstep(clamp01((p - 0.75) / 0.07));
  }

  const incomingPalletProgress = p < 0.24 ? smoothstep(clamp01((p + 0.02) / 0.16)) : 1;
  const totemActive = p <= 0.22;

  // Etapa 3 (Separação / Picking: 0.48 -> 0.78): carrinho sai da bancada (x=0.35), vai à Zona A (-1.45), Zona B (1.85) e volta à bancada (0.35)
  let pickingCartX = 0.35;
  let pickedBoxCount = 0;
  let pickingScannerActive = false;

  if (p >= 0.48 && p < 0.6) {
    const t = smoothstep((p - 0.48) / 0.12);
    pickingCartX = lerp(0.35, -1.45, t);
    pickedBoxCount = t > 0.65 ? 1 : 0;
  } else if (p >= 0.6 && p < 0.72) {
    const t = smoothstep((p - 0.6) / 0.12);
    pickingCartX = lerp(-1.45, 1.85, t);
    pickedBoxCount = t > 0.65 ? 3 : 2;
  } else if (p >= 0.72 && p < 0.82) {
    const t = smoothstep((p - 0.72) / 0.1);
    pickingCartX = lerp(1.85, 0.35, t);
    pickedBoxCount = 3;
    pickingScannerActive = t > 0.6;
  } else if (p >= 0.82) {
    pickingCartX = 0.35;
    pickedBoxCount = p < 0.92 ? 3 : 0;
    pickingScannerActive = p < 0.88;
  }

  const dispatchLoadProgress = p >= 0.82 ? smoothstep(clamp01((p - 0.82) / 0.15)) : 0;

  return {
    stage,
    doorOpen,
    truckDocked,
    incomingPalletProgress,
    totemActive,
    pickingCartX,
    pickedBoxCount,
    pickingScannerActive,
    dispatchLoadProgress,
  };
}

export function getStageFromProgress(progress: number): WarehouseStageDef {
  const pose = evaluateForkliftPose(progress);
  return WAREHOUSE_STAGES.find((s) => s.id === pose.stage) ?? WAREHOUSE_STAGES[0];
}

export function getNextStageProgress(currentProgress: number): number {
  const current = getStageFromProgress(currentProgress);
  const nextIndex = (current.index + 1) % WAREHOUSE_STAGES.length;
  return WAREHOUSE_STAGES[nextIndex].progressTarget;
}

export function calculateInventoryAccuracy(
  skus: readonly InventoryAuditSku[],
  adjustedIds: readonly string[],
): { accurateCount: number; totalCount: number; accuracyPct: number; pendingDivergences: number } {
  const adjustedSet = new Set(adjustedIds);
  let accurateCount = 0;
  for (const sku of skus) {
    if (sku.systemQty === sku.physicalQty || adjustedSet.has(sku.id)) {
      accurateCount += 1;
    }
  }
  const totalCount = skus.length;
  const accuracyPct = totalCount === 0 ? 0 : Math.round((accurateCount / totalCount) * 100);
  return {
    accurateCount,
    totalCount,
    accuracyPct,
    pendingDivergences: totalCount - accurateCount,
  };
}
