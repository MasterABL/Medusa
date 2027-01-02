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
    progressTarget: 0.65,
    summary: 'O operador pega a caixa-mãe no palete, coloca em cima da mesa de separação, abre as abas, retira os produtos de dentro para a caixa do pedido, bipa no scanner e lacra.',
    causeEffect: 'Separar e conferir na bancada com leitor WMS evita enviar item errado e detecta furo de estoque na hora.',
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
  /** Pose completa da empilhadeira no mundo 3D (x, z, rotação Y em radianos, altura real dos garfos, palete nos garfos) */
  forkliftX: number;
  forkliftZ: number;
  forkliftRotY: number;
  forkliftLiftY: number;
  forkliftCarrying: boolean;
  /** Se o palete já foi depositado fisicamente no 2º andar da Zona A */
  storedInRackA: boolean;
  /** 0 = porta fechada, 1 = porta totalmente aberta */
  doorOpen: number;
  /** 0 = caminhão afastado, 1 = caminhão encostado na doca */
  truckDocked: number;
  /** Visibilidade e avanço (0..1) do palete na doca (descarregando do caminhão ou embarcando) */
  dockPalletVisible: boolean;
  dockPalletZOffset: number;
  /** Totem verde aceso na conferência de entrada */
  totemActive: boolean;
  /** Operador + Carrinho de Picking na Etapa 3 */
  operatorX: number;
  operatorZ: number;
  operatorFacingRack: boolean;
  operatorFacingBench: boolean;
  /** Ciclo de passos das pernas do operador caminhando (radianos) */
  operatorWalkCycle: number;
  /** 0..1: braço do operador pegando caixa no palete ou retirando produto na mesa */
  operatorReach: number;
  /** Onde a caixa-mãe do palete está: no palete, sendo carregada pelo operador ou apoiada em cima da mesa */
  masterBoxLocation: 'pallet' | 'carried' | 'bench';
  /** Abertura (0..1) das abas da caixa-mãe apoiada em cima da mesa de separação */
  benchMasterOpen: number;
  /** Abertura (0..1) das abas da caixa master no palete da Zona A e Zona B */
  rackAMasterOpen: number;
  rackBMasterOpen: number;
  /** Produto individual sendo retirado de dentro da caixa-mãe para a caixa do pedido ('none' | 'bobina' | 'tinta') */
  activeHandProduct: 'none' | 'bobina' | 'tinta';
  /** Progresso (0..1) do arco parabólico do produto saindo da caixa-mãe e entrando na caixa do pedido na mesa */
  extractArcT: number;
  /** Quantos produtos individuais (0..2) já foram transferidos para dentro da caixa de pedido */
  cartItemCount: number;
  benchItemCount: number;
  /** Caixa de pedido colocada na bancada de conferência */
  benchOrderReady: boolean;
  /** Abertura das abas da caixa de pedido na bancada: 1 = aberta mostrando produtos, 0 = fechada e lacrada! */
  benchFlapsOpen: number;
  /** Fita adesiva + etiqueta final aplicada após fechar a caixa na bancada */
  benchSealed: boolean;
  /** Scanner laser verde ativo na bancada + estado da tela WMS */
  pickingScannerActive: boolean;
  wmsMode: 'idle' | 'scanning' | 'done';
}

export function evaluateWarehouseChoreography(rawProgress: number): WarehouseChoreography {
  const p = clamp01(rawProgress);
  const { stage } = evaluateForkliftPose(p);

  // ---------- 1. PORTA DA DOCA E CAMINHÃO ----------
  let doorOpen = 0;
  let truckDocked = 0;
  if (p < 0.26) {
    doorOpen = 1 - smoothstep(clamp01((p - 0.2) / 0.06));
    truckDocked = 1 - smoothstep(clamp01((p - 0.21) / 0.05));
  } else if (p > 0.74) {
    doorOpen = smoothstep(clamp01((p - 0.74) / 0.06));
    truckDocked = smoothstep(clamp01((p - 0.74) / 0.06)) * (1 - smoothstep(clamp01((p - 0.94) / 0.06)) * 0.45);
  }

  // ---------- 2. EMPILHADEIRA + PALETE (TRANSFERÊNCIA FÍSICA REAL!) ----------
  // Coordenadas no mundo:
  // Doca palete: x ~ -5.55, z ~ -1.25 (empilhadeira encaixa garfos com x = -4.25, z = -0.35, rotY = 0)
  // Corredor: z = 0.72
  // Frente do vão L1_L da Zona A: x = -2.28, z = 0.72 -> gira rotY = -PI/2 (garfos apontam para -Z) -> avança z = -0.18 -> ergue liftY = 0.92!
  let forkliftX = -2.6;
  let forkliftZ = 0.72;
  let forkliftRotY = 0;
  let forkliftLiftY = 0.04;
  let forkliftCarrying = false;
  let storedInRackA = false;
  let dockPalletVisible = true;
  let dockPalletZOffset = 0;
  const totemActive = p <= 0.24;

  if (p < 0.1) {
    // 0.00 -> 0.10: Palete sai de dentro do caminhão pela rampa até a doca; empilhadeira vem vazia
    const t = smoothstep(p / 0.1);
    dockPalletVisible = true;
    dockPalletZOffset = lerp(-1.35, 0, t);
    forkliftX = lerp(-2.6, -3.55, t);
    forkliftZ = lerp(0.72, -0.15, t);
    forkliftRotY = 0;
    forkliftLiftY = 0.02;
    forkliftCarrying = false;
  } else if (p < 0.19) {
    // 0.10 -> 0.19: Empilhadeira encaixa os garfos no palete na doca e ERGUER do chão!
    const t = smoothstep((p - 0.1) / 0.09);
    forkliftX = lerp(-3.55, -4.15, clamp01(t * 1.4));
    forkliftZ = -0.15;
    forkliftRotY = 0;
    if (t < 0.65) {
      dockPalletVisible = true;
      forkliftCarrying = false;
      forkliftLiftY = 0.02;
    } else {
      // Transferência física: palete sai do chão da doca e sobe nos garfos!
      dockPalletVisible = false;
      forkliftCarrying = true;
      forkliftLiftY = lerp(0.02, 0.24, (t - 0.65) / 0.35);
    }
  } else if (p < 0.33) {
    // 0.19 -> 0.33: Empilhadeira carregada sai da doca para o corredor e vai até a frente da Zona A (x = -2.28)
    const t = smoothstep((p - 0.19) / 0.14);
    dockPalletVisible = false;
    forkliftCarrying = true;
    forkliftX = lerp(-4.15, -2.28, t);
    forkliftZ = lerp(-0.15, 0.78, smoothstep(clamp01(t * 1.5)));
    forkliftRotY = 0;
    forkliftLiftY = 0.24;
  } else if (p < 0.41) {
    // 0.33 -> 0.41: Empilhadeira GIRA 90° DE FRENTE PARA O RACK DA ZONA A e ERGUE OS GARFOS até o 2º andar!
    const t = smoothstep((p - 0.33) / 0.08);
    dockPalletVisible = false;
    forkliftCarrying = true;
    forkliftX = -2.28;
    forkliftZ = 0.78;
    forkliftRotY = lerp(0, -Math.PI / 2, t);
    forkliftLiftY = lerp(0.24, 0.94, t);
  } else if (p < 0.47) {
    // 0.41 -> 0.47: Empilhadeira AVANÇA encaixando o palete DENTRO do 2º nível da prateleira Zona A!
    const t = smoothstep((p - 0.41) / 0.06);
    dockPalletVisible = false;
    forkliftX = -2.28;
    forkliftRotY = -Math.PI / 2;
    forkliftZ = lerp(0.78, -0.18, clamp01(t * 1.35));
    if (t < 0.75) {
      forkliftCarrying = true;
      storedInRackA = false;
      forkliftLiftY = 0.94;
    } else {
      // Palete depositado fisicamente na prateleira!
      forkliftCarrying = false;
      storedInRackA = true;
      forkliftLiftY = lerp(0.94, 0.84, (t - 0.75) / 0.25);
    }
  } else if (p < 0.54) {
    // 0.47 -> 0.54: Empilhadeira DÁ RÉ, baixa os garfos e gira de volta para o corredor (palete fica na prateleira!)
    const t = smoothstep((p - 0.47) / 0.07);
    dockPalletVisible = false;
    forkliftCarrying = false;
    storedInRackA = true;
    forkliftX = -2.28;
    forkliftZ = lerp(-0.18, 0.78, smoothstep(clamp01(t * 1.5)));
    forkliftLiftY = lerp(0.84, 0.06, t);
    forkliftRotY = lerp(-Math.PI / 2, 0, smoothstep(clamp01((t - 0.35) / 0.65)));
  } else if (p < 0.76) {
    // 0.54 -> 0.76: Empilhadeira estacionada aguardando a Separação (Picking) terminar na bancada
    dockPalletVisible = false;
    forkliftCarrying = false;
    storedInRackA = true;
    forkliftX = -2.28;
    forkliftZ = 0.78;
    forkliftRotY = 0;
    forkliftLiftY = 0.06;
  } else if (p < 0.86) {
    // 0.76 -> 0.86: Expedição — Empilhadeira vai até a bancada/ponto de saída, pega o pedido e segue para a Doca aberta
    const t = smoothstep((p - 0.76) / 0.1);
    dockPalletVisible = false;
    storedInRackA = true;
    forkliftX = lerp(-2.28, -3.95, t);
    forkliftZ = lerp(0.78, -0.15, smoothstep(clamp01((t - 0.25) / 0.75)));
    forkliftRotY = 0;
    forkliftCarrying = true;
    forkliftLiftY = lerp(0.06, 0.22, clamp01(t * 1.5));
  } else {
    // 0.86 -> 1.00: Empilhadeira deposita o pedido na Doca e o palete entra no caminhão de saída!
    const t = smoothstep((p - 0.86) / 0.14);
    storedInRackA = true;
    forkliftRotY = 0;
    forkliftZ = -0.15;
    if (t < 0.35) {
      forkliftX = -3.95;
      forkliftCarrying = true;
      dockPalletVisible = false;
      forkliftLiftY = lerp(0.22, 0.02, t / 0.35);
    } else {
      forkliftX = lerp(-3.95, -2.9, (t - 0.35) / 0.65);
      forkliftCarrying = false;
      forkliftLiftY = 0.04;
      dockPalletVisible = true;
      dockPalletZOffset = lerp(0, -1.35, (t - 0.35) / 0.65);
    }
  }

  // ---------- 3. OPERADOR + CAIXA-MÃE NA MESA + RETIRADA DE PRODUTOS DE DENTRO (ETAPA 3: 0.48 -> 0.84) ----------
  let operatorX = 0.35;
  let operatorZ = 1.65;
  let operatorFacingRack = false;
  let operatorFacingBench = false;
  let operatorWalkCycle = 0;
  let operatorReach = 0;
  let masterBoxLocation: 'pallet' | 'carried' | 'bench' = 'pallet';
  let benchMasterOpen = 0;
  let rackAMasterOpen = 0;
  let rackBMasterOpen = 0;
  let activeHandProduct: 'none' | 'bobina' | 'tinta' = 'none';
  let extractArcT = 0;
  let cartItemCount = 0;
  let benchItemCount = 0;
  let benchOrderReady = false;
  let benchFlapsOpen = 1;
  let benchSealed = false;
  let pickingScannerActive = false;
  let wmsMode: 'idle' | 'scanning' | 'done' = 'idle';

  if (p >= 0.48 && p < 0.54) {
    // 0.48 -> 0.54: Operador caminha até o palete da Zona A e segura a caixa-mãe fechada
    const t = smoothstep((p - 0.48) / 0.06);
    operatorX = lerp(0.35, -1.25, t);
    operatorZ = lerp(1.65, 0.25, t);
    operatorFacingRack = t > 0.55;
    operatorWalkCycle = t * Math.PI * 6;
    operatorReach = t > 0.72 ? smoothstep((t - 0.72) / 0.28) : 0;
    masterBoxLocation = t > 0.9 ? 'carried' : 'pallet';
  } else if (p >= 0.54 && p < 0.61) {
    // 0.54 -> 0.61: Operador carrega a caixa-mãe FECHADA do palete e coloca em cima da MESA de separação!
    const t = smoothstep((p - 0.54) / 0.07);
    operatorX = lerp(-1.25, 0.12, t);
    operatorZ = lerp(0.25, 1.66, t);
    operatorFacingBench = t > 0.68;
    operatorWalkCycle = t * Math.PI * 6;
    operatorReach = 0.75;
    masterBoxLocation = t < 0.88 ? 'carried' : 'bench';
    benchOrderReady = true;
    benchFlapsOpen = 1;
  } else if (p >= 0.61 && p < 0.65) {
    // 0.61 -> 0.65: Com a caixa-mãe apoiada na mesa, o operador ABRE as abas dela na mesa revelando os produtos!
    const t = smoothstep((p - 0.61) / 0.04);
    operatorX = 0.12;
    operatorZ = 1.66;
    operatorFacingBench = true;
    operatorReach = Math.sin(t * Math.PI) * 0.85;
    masterBoxLocation = 'bench';
    benchMasterOpen = t;
    benchOrderReady = true;
    benchFlapsOpen = 1;
  } else if (p >= 0.65 && p < 0.71) {
    // 0.65 -> 0.71: Operador tira o 1º produto (Bobina metálica) DE DENTRO da caixa-mãe na mesa -> caixa do pedido!
    const t = (p - 0.65) / 0.06;
    operatorX = 0.12;
    operatorZ = 1.66;
    operatorFacingBench = true;
    operatorReach = 0.45 + Math.sin(t * Math.PI) * 0.55;
    masterBoxLocation = 'bench';
    benchMasterOpen = 1;
    activeHandProduct = 'bobina';
    extractArcT = smoothstep(t);
    benchItemCount = t >= 0.88 ? 1 : 0;
    cartItemCount = benchItemCount;
    benchOrderReady = true;
    benchFlapsOpen = 1;
    pickingScannerActive = t > 0.55;
    wmsMode = t > 0.55 ? 'scanning' : 'idle';
  } else if (p >= 0.71 && p < 0.77) {
    // 0.71 -> 0.77: Operador tira o 2º produto (Tinta UV azul) DE DENTRO da caixa-mãe na mesa -> caixa do pedido!
    const t = (p - 0.71) / 0.06;
    operatorX = 0.12;
    operatorZ = 1.66;
    operatorFacingBench = true;
    operatorReach = 0.45 + Math.sin(t * Math.PI) * 0.55;
    masterBoxLocation = 'bench';
    benchMasterOpen = 1;
    activeHandProduct = 'tinta';
    extractArcT = smoothstep(t);
    benchItemCount = t >= 0.88 ? 2 : 1;
    cartItemCount = benchItemCount;
    benchOrderReady = true;
    benchFlapsOpen = 1;
    pickingScannerActive = true;
    wmsMode = 'scanning';
  } else if (p >= 0.77 && p < 0.84) {
    // 0.77 -> 0.84: Fecha abas da caixa-mãe e da caixa de pedido, aplica fita + etiqueta e WMS confirma CONFERIDO!
    const t = smoothstep((p - 0.77) / 0.07);
    operatorX = 0.12;
    operatorZ = 1.66;
    operatorFacingBench = true;
    operatorReach = (1 - t) * 0.5;
    masterBoxLocation = 'bench';
    benchMasterOpen = 1 - t;
    benchItemCount = 2;
    cartItemCount = 2;
    benchOrderReady = true;
    benchFlapsOpen = 1 - t;
    benchSealed = t > 0.75;
    pickingScannerActive = t < 0.25;
    wmsMode = t > 0.35 ? 'done' : 'scanning';
  } else if (p >= 0.84) {
    operatorX = 0.35;
    operatorZ = 1.65;
    operatorFacingBench = false;
    masterBoxLocation = 'pallet';
    benchMasterOpen = 0;
    benchItemCount = 2;
    benchOrderReady = p < 0.88;
    benchFlapsOpen = 0;
    benchSealed = p < 0.88;
    wmsMode = 'done';
  }

  return {
    stage,
    forkliftX,
    forkliftZ,
    forkliftRotY,
    forkliftLiftY,
    forkliftCarrying,
    storedInRackA,
    doorOpen,
    truckDocked,
    dockPalletVisible,
    dockPalletZOffset,
    totemActive,
    operatorX,
    operatorZ,
    operatorFacingRack,
    operatorFacingBench,
    operatorWalkCycle,
    operatorReach,
    masterBoxLocation,
    benchMasterOpen,
    rackAMasterOpen,
    rackBMasterOpen,
    activeHandProduct,
    extractArcT,
    cartItemCount,
    benchItemCount,
    benchOrderReady,
    benchFlapsOpen,
    benchSealed,
    pickingScannerActive,
    wmsMode,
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
