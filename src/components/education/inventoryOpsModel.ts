import type { WarehouseZoneId } from './warehouseModel';

export type WarehouseLocationId = 'doca' | 'zonaA' | 'zonaB' | 'zonaC';

export interface WarehouseLocationMeta {
  id: WarehouseLocationId;
  label: string;
  shortLabel: string;
  zoneFocus: WarehouseZoneId;
  badgeColor: string;
}

export const WAREHOUSE_LOCATIONS: WarehouseLocationMeta[] = [
  { id: 'doca', label: 'Doca de Recebimento e Expedição', shortLabel: 'Doca', zoneFocus: 'doca', badgeColor: '#9ACBF5' },
  { id: 'zonaA', label: 'Zona A · Alto Giro', shortLabel: 'Zona A', zoneFocus: 'zonaA', badgeColor: '#94DFC8' },
  { id: 'zonaB', label: 'Zona B · Giro Médio', shortLabel: 'Zona B', zoneFocus: 'zonaB', badgeColor: '#F2CFA0' },
  { id: 'zonaC', label: 'Zona C · Baixo Giro', shortLabel: 'Zona C', zoneFocus: 'zonaC', badgeColor: '#C6B7F5' },
];

export const LOCATION_LABEL_MAP: Record<WarehouseLocationId, string> = {
  doca: 'Doca',
  zonaA: 'Zona A',
  zonaB: 'Zona B',
  zonaC: 'Zona C',
};

export interface SkuVariant {
  id: string;
  label: string;
  barcode: string;
  minStock: number;
  systemQty: number;
  balancesByLocation: Record<WarehouseLocationId, number>;
  reservedByLocation: Record<WarehouseLocationId, number>;
}

export interface InventorySku {
  id: string;
  skuCode: string;
  name: string;
  category: string;
  abcClass: 'A' | 'B' | 'C';
  unitLabel: string;
  variants: SkuVariant[];
}

export type ReservationStatus = 'ativa' | 'atendida' | 'liberada';

export interface StockReservation {
  id: string;
  skuId: string;
  skuCode: string;
  skuName: string;
  variantId: string;
  variantLabel: string;
  location: WarehouseLocationId;
  qty: number;
  orderRef: string;
  status: ReservationStatus;
  createdAt: string;
}

export type AuditEntryType =
  | 'cadastro'
  | 'variante'
  | 'entrada'
  | 'saida'
  | 'transferencia'
  | 'ajuste'
  | 'reserva'
  | 'baixa_reserva'
  | 'liberacao_reserva';

export interface AuditEntry {
  id: string;
  timestamp: string;
  type: AuditEntryType;
  skuCode: string;
  variantLabel: string;
  fromLocation?: WarehouseLocationId;
  toLocation?: WarehouseLocationId;
  delta: number;
  resultingPhysical: number;
  resultingAvailable: number;
  reason: string;
}

export interface RuptureAlert {
  skuId: string;
  skuCode: string;
  skuName: string;
  variantId: string;
  variantLabel: string;
  abcClass: 'A' | 'B' | 'C';
  available: number;
  minStock: number;
  deficit: number;
  severity: 'critico' | 'atencao';
  primaryLocation: WarehouseLocationId;
}

export interface InventoryState {
  skus: InventorySku[];
  reservations: StockReservation[];
  auditLog: AuditEntry[];
  nextSeq: number;
}

export type OpResult =
  | { ok: true; state: InventoryState; message: string }
  | { ok: false; error: string };

export function formatSaoPauloTimestamp(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(11, 19);
  }
}

function emptyBalances(): Record<WarehouseLocationId, number> {
  return { doca: 0, zonaA: 0, zonaB: 0, zonaC: 0 };
}

export function getVariantTotals(variant: SkuVariant) {
  const physical =
    variant.balancesByLocation.doca +
    variant.balancesByLocation.zonaA +
    variant.balancesByLocation.zonaB +
    variant.balancesByLocation.zonaC;
  const reserved =
    variant.reservedByLocation.doca +
    variant.reservedByLocation.zonaA +
    variant.reservedByLocation.zonaB +
    variant.reservedByLocation.zonaC;
  const available = Math.max(0, physical - reserved);
  const divergence = physical - variant.systemQty;
  return { physical, reserved, available, divergence };
}

export function getVariantLocationAvailable(variant: SkuVariant, location: WarehouseLocationId): number {
  return Math.max(0, variant.balancesByLocation[location] - variant.reservedByLocation[location]);
}

function getPrimaryLocation(variant: SkuVariant, fallbackAbc: 'A' | 'B' | 'C'): WarehouseLocationId {
  const entries: [WarehouseLocationId, number][] = [
    ['zonaA', variant.balancesByLocation.zonaA],
    ['zonaB', variant.balancesByLocation.zonaB],
    ['zonaC', variant.balancesByLocation.zonaC],
    ['doca', variant.balancesByLocation.doca],
  ];
  entries.sort((a, b) => b[1] - a[1]);
  if (entries[0][1] > 0) return entries[0][0];
  return fallbackAbc === 'A' ? 'zonaA' : fallbackAbc === 'B' ? 'zonaB' : 'zonaC';
}

export function getLocationSummary(state: InventoryState) {
  const summary: Record<WarehouseLocationId, { physical: number; reserved: number; available: number; skuCount: number }> = {
    doca: { physical: 0, reserved: 0, available: 0, skuCount: 0 },
    zonaA: { physical: 0, reserved: 0, available: 0, skuCount: 0 },
    zonaB: { physical: 0, reserved: 0, available: 0, skuCount: 0 },
    zonaC: { physical: 0, reserved: 0, available: 0, skuCount: 0 },
  };
  for (const sku of state.skus) {
    for (const v of sku.variants) {
      for (const loc of WAREHOUSE_LOCATIONS) {
        const p = v.balancesByLocation[loc.id];
        const r = v.reservedByLocation[loc.id];
        summary[loc.id].physical += p;
        summary[loc.id].reserved += r;
        summary[loc.id].available += Math.max(0, p - r);
        if (p > 0) summary[loc.id].skuCount += 1;
      }
    }
  }
  return summary;
}

export function getRuptureAlerts(state: InventoryState): RuptureAlert[] {
  const alerts: RuptureAlert[] = [];
  for (const sku of state.skus) {
    for (const v of sku.variants) {
      const { available } = getVariantTotals(v);
      if (available <= v.minStock) {
        const severity: 'critico' | 'atencao' =
          available === 0 || available < v.minStock * 0.5 ? 'critico' : 'atencao';
        alerts.push({
          skuId: sku.id,
          skuCode: sku.skuCode,
          skuName: sku.name,
          variantId: v.id,
          variantLabel: v.label,
          abcClass: sku.abcClass,
          available,
          minStock: v.minStock,
          deficit: Math.max(1, v.minStock - available + Math.ceil(v.minStock * 0.3)),
          severity,
          primaryLocation: getPrimaryLocation(v, sku.abcClass),
        });
      }
    }
  }
  return alerts.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'critico' ? -1 : 1;
    return a.available - b.available;
  });
}

export function calculateGlobalAccuracy(state: InventoryState) {
  let totalVariants = 0;
  let accurateVariants = 0;
  let pendingDivergences = 0;
  let totalReserved = 0;

  for (const sku of state.skus) {
    for (const v of sku.variants) {
      totalVariants += 1;
      const totals = getVariantTotals(v);
      totalReserved += totals.reserved;
      if (totals.divergence === 0) accurateVariants += 1;
      else pendingDivergences += 1;
    }
  }

  const accuracyPct = totalVariants === 0 ? 100 : Math.round((accurateVariants / totalVariants) * 100);
  return { totalVariants, accurateVariants, pendingDivergences, accuracyPct, totalReserved };
}

export function createInitialInventoryState(): InventoryState {
  const skus: InventorySku[] = [
    {
      id: 'sku-a1',
      skuCode: 'SKU-A1',
      name: 'Bobina de Filme Stretch',
      category: 'Embalagem',
      abcClass: 'A',
      unitLabel: 'un',
      variants: [
        {
          id: 'var-a1-500',
          label: '500 mm · Lote 26A',
          barcode: '7891000100112',
          minStock: 18,
          // Divergência intencional de inventário: sistema marca 32, físico real soma 28 (-4 un)
          systemQty: 32,
          balancesByLocation: { doca: 4, zonaA: 24, zonaB: 0, zonaC: 0 },
          reservedByLocation: { doca: 0, zonaA: 6, zonaB: 0, zonaC: 0 },
        },
        {
          id: 'var-a1-250',
          label: '250 mm · Compacta',
          barcode: '7891000100129',
          minStock: 14,
          systemQty: 5,
          // Ruptura crítica proposital para demonstrar alerta imediato e reposição
          balancesByLocation: { doca: 0, zonaA: 5, zonaB: 0, zonaC: 0 },
          reservedByLocation: { doca: 0, zonaA: 2, zonaB: 0, zonaC: 0 },
        },
      ],
    },
    {
      id: 'sku-b1',
      skuCode: 'SKU-B1',
      name: 'Tinta UV Industrial Azul',
      category: 'Insumos',
      abcClass: 'B',
      unitLabel: 'L',
      variants: [
        {
          id: 'var-b1-5l',
          label: 'Galão 5 L · Lote 26B',
          barcode: '7891000200218',
          minStock: 12,
          systemQty: 10,
          // Alerta de atenção: disponível 10 <= mínimo 12
          balancesByLocation: { doca: 0, zonaA: 0, zonaB: 10, zonaC: 0 },
          reservedByLocation: { doca: 0, zonaA: 0, zonaB: 0, zonaC: 0 },
        },
      ],
    },
    {
      id: 'sku-c1',
      skuCode: 'SKU-C1',
      name: 'Etiqueta Térmica Adesiva',
      category: 'Identificação',
      abcClass: 'C',
      unitLabel: 'rl',
      variants: [
        {
          id: 'var-c1-100x50',
          label: '100×50 mm · Rolo 1000 un',
          barcode: '7891000300314',
          minStock: 10,
          systemQty: 26,
          balancesByLocation: { doca: 0, zonaA: 0, zonaB: 0, zonaC: 26 },
          reservedByLocation: { doca: 0, zonaA: 0, zonaB: 0, zonaC: 0 },
        },
      ],
    },
  ];

  const reservations: StockReservation[] = [
    {
      id: 'res-1',
      skuId: 'sku-a1',
      skuCode: 'SKU-A1',
      skuName: 'Bobina de Filme Stretch',
      variantId: 'var-a1-500',
      variantLabel: '500 mm · Lote 26A',
      location: 'zonaA',
      qty: 6,
      orderRef: 'PED-4821',
      status: 'ativa',
      createdAt: 'Hoje · 08:40',
    },
    {
      id: 'res-2',
      skuId: 'sku-a1',
      skuCode: 'SKU-A1',
      skuName: 'Bobina de Filme Stretch',
      variantId: 'var-a1-250',
      variantLabel: '250 mm · Compacta',
      location: 'zonaA',
      qty: 2,
      orderRef: 'PED-4824',
      status: 'ativa',
      createdAt: 'Hoje · 09:15',
    },
  ];

  const auditLog: AuditEntry[] = [
    {
      id: 'aud-2',
      timestamp: 'Hoje · 09:15',
      type: 'reserva',
      skuCode: 'SKU-A1',
      variantLabel: '250 mm · Compacta',
      fromLocation: 'zonaA',
      delta: -2,
      resultingPhysical: 5,
      resultingAvailable: 3,
      reason: 'Reserva para PED-4824 (reduz disponível)',
    },
    {
      id: 'aud-1',
      timestamp: 'Hoje · 08:40',
      type: 'reserva',
      skuCode: 'SKU-A1',
      variantLabel: '500 mm · Lote 26A',
      fromLocation: 'zonaA',
      delta: -6,
      resultingPhysical: 28,
      resultingAvailable: 22,
      reason: 'Reserva para PED-4821 (separação na bancada)',
    },
    {
      id: 'aud-0',
      timestamp: 'Hoje · 08:00',
      type: 'entrada',
      skuCode: 'SKU-C1',
      variantLabel: '100×50 mm · Rolo 1000 un',
      toLocation: 'zonaC',
      delta: 26,
      resultingPhysical: 26,
      resultingAvailable: 26,
      reason: 'Recebimento inicial conferido na doca',
    },
  ];

  return { skus, reservations, auditLog, nextSeq: 3 };
}

function appendAudit(
  state: InventoryState,
  entry: Omit<AuditEntry, 'id' | 'timestamp'>,
  now: Date = new Date(),
): { auditLog: AuditEntry[]; nextSeq: number } {
  const newEntry: AuditEntry = {
    ...entry,
    id: `aud-${state.nextSeq}`,
    timestamp: formatSaoPauloTimestamp(now),
  };
  return {
    auditLog: [newEntry, ...state.auditLog],
    nextSeq: state.nextSeq + 1,
  };
}

function cloneSkus(skus: InventorySku[]): InventorySku[] {
  return skus.map((s) => ({
    ...s,
    variants: s.variants.map((v) => ({
      ...v,
      balancesByLocation: { ...v.balancesByLocation },
      reservedByLocation: { ...v.reservedByLocation },
    })),
  }));
}

export interface RegisterSkuInput {
  mode: 'novo_sku' | 'nova_variante';
  existingSkuId?: string;
  skuCode?: string;
  name?: string;
  category?: string;
  abcClass?: 'A' | 'B' | 'C';
  unitLabel?: string;
  variantLabel: string;
  barcode?: string;
  minStock: number;
  initialQty: number;
  initialLocation: WarehouseLocationId;
}

export function registerSkuOrVariant(
  state: InventoryState,
  input: RegisterSkuInput,
  now: Date = new Date(),
): OpResult {
  const variantLabel = input.variantLabel.trim();
  if (!variantLabel) return { ok: false, error: 'Informe o nome da variante (ex.: Caixa 12 un).' };
  if (!Number.isFinite(input.minStock) || input.minStock < 1) {
    return { ok: false, error: 'O estoque mínimo precisa ser pelo menos 1.' };
  }
  if (!Number.isFinite(input.initialQty) || input.initialQty < 0) {
    return { ok: false, error: 'O saldo inicial não pode ser negativo.' };
  }

  const skus = cloneSkus(state.skus);
  const barcode = (input.barcode || '').trim() || `7891000${String(state.nextSeq).padStart(6, '0')}`;
  const balances = emptyBalances();
  balances[input.initialLocation] = Math.floor(input.initialQty);
  const qty = balances[input.initialLocation];

  if (input.mode === 'novo_sku') {
    const skuCode = (input.skuCode || '').trim().toUpperCase();
    const name = (input.name || '').trim();
    if (!skuCode || skuCode.length < 3) {
      return { ok: false, error: 'Informe um código de produto com pelo menos 3 caracteres.' };
    }
    if (!name || name.length < 3) {
      return { ok: false, error: 'Informe o nome do produto.' };
    }
    if (skus.some((s) => s.skuCode.toUpperCase() === skuCode)) {
      return { ok: false, error: `Já existe um produto cadastrado com o código ${skuCode}.` };
    }

    const newSku: InventorySku = {
      id: `sku-${state.nextSeq}`,
      skuCode,
      name,
      category: (input.category || '').trim() || 'Geral',
      abcClass: input.abcClass || 'B',
      unitLabel: (input.unitLabel || '').trim() || 'un',
      variants: [
        {
          id: `var-${state.nextSeq}`,
          label: variantLabel,
          barcode,
          minStock: Math.floor(input.minStock),
          systemQty: qty,
          balancesByLocation: balances,
          reservedByLocation: emptyBalances(),
        },
      ],
    };

    const nextAudit = appendAudit(
      state,
      {
        type: 'cadastro',
        skuCode,
        variantLabel,
        toLocation: input.initialLocation,
        delta: qty,
        resultingPhysical: qty,
        resultingAvailable: qty,
        reason: `Cadastro do produto ${name}`,
      },
      now,
    );

    return {
      ok: true,
      state: { ...state, skus: [...skus, newSku], ...nextAudit },
      message: `${skuCode} (${variantLabel}) cadastrado com sucesso.`,
    };
  }

  const targetSku = skus.find((s) => s.id === input.existingSkuId);
  if (!targetSku) return { ok: false, error: 'Escolha um produto existente para adicionar a variante.' };
  if (targetSku.variants.some((v) => v.label.toLowerCase() === variantLabel.toLowerCase())) {
    return { ok: false, error: `A variante "${variantLabel}" já existe em ${targetSku.skuCode}.` };
  }

  targetSku.variants.push({
    id: `var-${state.nextSeq}`,
    label: variantLabel,
    barcode,
    minStock: Math.floor(input.minStock),
    systemQty: qty,
    balancesByLocation: balances,
    reservedByLocation: emptyBalances(),
  });

  const nextAudit = appendAudit(
    state,
    {
      type: 'variante',
      skuCode: targetSku.skuCode,
      variantLabel,
      toLocation: input.initialLocation,
      delta: qty,
      resultingPhysical: qty,
      resultingAvailable: qty,
      reason: `Nova variante adicionada em ${targetSku.name}`,
    },
    now,
  );

  return {
    ok: true,
    state: { ...state, skus, ...nextAudit },
    message: `Variante "${variantLabel}" adicionada em ${targetSku.skuCode}.`,
  };
}

export type MovementType = 'entrada' | 'saida' | 'transferencia' | 'ajuste';

export interface StockMovementInput {
  type: MovementType;
  skuId: string;
  variantId: string;
  qty: number;
  fromLocation?: WarehouseLocationId;
  toLocation?: WarehouseLocationId;
  reason: string;
}

export function applyStockMovement(
  state: InventoryState,
  input: StockMovementInput,
  now: Date = new Date(),
): OpResult {
  const skus = cloneSkus(state.skus);
  const sku = skus.find((s) => s.id === input.skuId);
  const variant = sku?.variants.find((v) => v.id === input.variantId);
  if (!sku || !variant) return { ok: false, error: 'Produto ou variante não encontrado.' };

  const qty = Math.floor(input.qty);
  const reason = input.reason.trim();

  if (input.type === 'entrada') {
    if (!input.toLocation) return { ok: false, error: 'Escolha o local de destino.' };
    if (!Number.isFinite(qty) || qty <= 0) return { ok: false, error: 'Informe uma quantidade maior que zero.' };

    variant.balancesByLocation[input.toLocation] += qty;
    variant.systemQty += qty;
    const totals = getVariantTotals(variant);
    const nextAudit = appendAudit(
      state,
      {
        type: 'entrada',
        skuCode: sku.skuCode,
        variantLabel: variant.label,
        toLocation: input.toLocation,
        delta: qty,
        resultingPhysical: totals.physical,
        resultingAvailable: totals.available,
        reason: reason || `Entrada registrada em ${LOCATION_LABEL_MAP[input.toLocation]}`,
      },
      now,
    );
    return {
      ok: true,
      state: { ...state, skus, ...nextAudit },
      message: `Entrada de +${qty} ${sku.unitLabel} em ${LOCATION_LABEL_MAP[input.toLocation]}.`,
    };
  }

  if (input.type === 'saida') {
    if (!input.fromLocation) return { ok: false, error: 'Escolha o local de origem.' };
    if (!Number.isFinite(qty) || qty <= 0) return { ok: false, error: 'Informe uma quantidade maior que zero.' };
    const locAvail = getVariantLocationAvailable(variant, input.fromLocation);
    if (qty > locAvail) {
      return {
        ok: false,
        error: `Saldo disponível insuficiente em ${LOCATION_LABEL_MAP[input.fromLocation]} (disponível: ${locAvail} ${sku.unitLabel}, respeitando reservas).`,
      };
    }

    variant.balancesByLocation[input.fromLocation] -= qty;
    variant.systemQty = Math.max(0, variant.systemQty - qty);
    const totals = getVariantTotals(variant);
    const nextAudit = appendAudit(
      state,
      {
        type: 'saida',
        skuCode: sku.skuCode,
        variantLabel: variant.label,
        fromLocation: input.fromLocation,
        delta: -qty,
        resultingPhysical: totals.physical,
        resultingAvailable: totals.available,
        reason: reason || `Saída expedida de ${LOCATION_LABEL_MAP[input.fromLocation]}`,
      },
      now,
    );
    return {
      ok: true,
      state: { ...state, skus, ...nextAudit },
      message: `Saída de ${qty} ${sku.unitLabel} de ${LOCATION_LABEL_MAP[input.fromLocation]}.`,
    };
  }

  if (input.type === 'transferencia') {
    if (!input.fromLocation || !input.toLocation) {
      return { ok: false, error: 'Escolha o local de origem e o local de destino.' };
    }
    if (input.fromLocation === input.toLocation) {
      return { ok: false, error: 'Origem e destino precisam ser depósitos diferentes.' };
    }
    if (!Number.isFinite(qty) || qty <= 0) return { ok: false, error: 'Informe uma quantidade maior que zero.' };
    const locAvail = getVariantLocationAvailable(variant, input.fromLocation);
    if (qty > locAvail) {
      return {
        ok: false,
        error: `Disponível insuficiente em ${LOCATION_LABEL_MAP[input.fromLocation]} para transferir (disponível: ${locAvail} ${sku.unitLabel}).`,
      };
    }

    variant.balancesByLocation[input.fromLocation] -= qty;
    variant.balancesByLocation[input.toLocation] += qty;
    const totals = getVariantTotals(variant);
    const nextAudit = appendAudit(
      state,
      {
        type: 'transferencia',
        skuCode: sku.skuCode,
        variantLabel: variant.label,
        fromLocation: input.fromLocation,
        toLocation: input.toLocation,
        delta: qty,
        resultingPhysical: totals.physical,
        resultingAvailable: totals.available,
        reason:
          reason ||
          `Transferência ${LOCATION_LABEL_MAP[input.fromLocation]} → ${LOCATION_LABEL_MAP[input.toLocation]}`,
      },
      now,
    );
    return {
      ok: true,
      state: { ...state, skus, ...nextAudit },
      message: `Transferidas ${qty} ${sku.unitLabel}: ${LOCATION_LABEL_MAP[input.fromLocation]} → ${LOCATION_LABEL_MAP[input.toLocation]}.`,
    };
  }

  // Ajuste de inventário físico (concilia sistema com contagem real no local)
  if (!input.toLocation) return { ok: false, error: 'Escolha o local onde a contagem física foi feita.' };
  if (!Number.isFinite(qty) || qty < 0) {
    return { ok: false, error: 'A quantidade contada não pode ser negativa.' };
  }
  if (reason.length < 5) {
    return { ok: false, error: 'Descreva o motivo do ajuste (mínimo 5 caracteres).' };
  }
  const reservedAtLoc = variant.reservedByLocation[input.toLocation];
  if (qty < reservedAtLoc) {
    return {
      ok: false,
      error: `Há ${reservedAtLoc} ${sku.unitLabel} reservadas em ${LOCATION_LABEL_MAP[input.toLocation]}. Libere a reserva antes de reduzir abaixo desse valor.`,
    };
  }

  const previousAtLoc = variant.balancesByLocation[input.toLocation];
  const delta = qty - previousAtLoc;
  variant.balancesByLocation[input.toLocation] = qty;
  const totalsAfter = getVariantTotals(variant);
  variant.systemQty = totalsAfter.physical;

  const nextAudit = appendAudit(
    state,
    {
      type: 'ajuste',
      skuCode: sku.skuCode,
      variantLabel: variant.label,
      toLocation: input.toLocation,
      delta,
      resultingPhysical: totalsAfter.physical,
      resultingAvailable: totalsAfter.available,
      reason,
    },
    now,
  );
  return {
    ok: true,
    state: { ...state, skus, ...nextAudit },
    message: `Inventário ajustado em ${LOCATION_LABEL_MAP[input.toLocation]} (diferença ${delta >= 0 ? `+${delta}` : delta} ${sku.unitLabel}). Sistema sincronizado.`,
  };
}

export interface CreateReservationInput {
  skuId: string;
  variantId: string;
  location: WarehouseLocationId;
  qty: number;
  orderRef: string;
}

export function createReservation(
  state: InventoryState,
  input: CreateReservationInput,
  now: Date = new Date(),
): OpResult {
  const orderRef = input.orderRef.trim().toUpperCase();
  if (!orderRef || orderRef.length < 3) {
    return { ok: false, error: 'Informe a referência do pedido (ex.: PED-4900).' };
  }
  const qty = Math.floor(input.qty);
  if (!Number.isFinite(qty) || qty <= 0) {
    return { ok: false, error: 'A quantidade reservada precisa ser maior que zero.' };
  }

  const skus = cloneSkus(state.skus);
  const sku = skus.find((s) => s.id === input.skuId);
  const variant = sku?.variants.find((v) => v.id === input.variantId);
  if (!sku || !variant) return { ok: false, error: 'Produto ou variante não encontrado.' };

  const locAvail = getVariantLocationAvailable(variant, input.location);
  if (qty > locAvail) {
    return {
      ok: false,
      error: `Disponível insuficiente em ${LOCATION_LABEL_MAP[input.location]} para reservar (disponível: ${locAvail} ${sku.unitLabel}).`,
    };
  }

  variant.reservedByLocation[input.location] += qty;
  const totals = getVariantTotals(variant);
  const reservation: StockReservation = {
    id: `res-${state.nextSeq}`,
    skuId: sku.id,
    skuCode: sku.skuCode,
    skuName: sku.name,
    variantId: variant.id,
    variantLabel: variant.label,
    location: input.location,
    qty,
    orderRef,
    status: 'ativa',
    createdAt: formatSaoPauloTimestamp(now),
  };

  const nextAudit = appendAudit(
    state,
    {
      type: 'reserva',
      skuCode: sku.skuCode,
      variantLabel: variant.label,
      fromLocation: input.location,
      delta: -qty,
      resultingPhysical: totals.physical,
      resultingAvailable: totals.available,
      reason: `Reserva criada para ${orderRef} em ${LOCATION_LABEL_MAP[input.location]}`,
    },
    now,
  );

  return {
    ok: true,
    state: {
      ...state,
      skus,
      reservations: [reservation, ...state.reservations],
      ...nextAudit,
    },
    message: `Reservadas ${qty} ${sku.unitLabel} para ${orderRef}.`,
  };
}

export function fulfillReservation(
  state: InventoryState,
  reservationId: string,
  now: Date = new Date(),
): OpResult {
  const res = state.reservations.find((r) => r.id === reservationId);
  if (!res || res.status !== 'ativa') {
    return { ok: false, error: 'Reserva não está mais ativa.' };
  }

  const skus = cloneSkus(state.skus);
  const sku = skus.find((s) => s.id === res.skuId);
  const variant = sku?.variants.find((v) => v.id === res.variantId);
  if (!sku || !variant) return { ok: false, error: 'Variante vinculada não encontrada.' };

  variant.reservedByLocation[res.location] = Math.max(0, variant.reservedByLocation[res.location] - res.qty);
  variant.balancesByLocation[res.location] = Math.max(0, variant.balancesByLocation[res.location] - res.qty);
  variant.systemQty = Math.max(0, variant.systemQty - res.qty);

  const totals = getVariantTotals(variant);
  const reservations = state.reservations.map((r) =>
    r.id === reservationId ? { ...r, status: 'atendida' as const } : r,
  );

  const nextAudit = appendAudit(
    state,
    {
      type: 'baixa_reserva',
      skuCode: sku.skuCode,
      variantLabel: variant.label,
      fromLocation: res.location,
      delta: -res.qty,
      resultingPhysical: totals.physical,
      resultingAvailable: totals.available,
      reason: `Reserva ${res.orderRef} atendida e expedida`,
    },
    now,
  );

  return {
    ok: true,
    state: { ...state, skus, reservations, ...nextAudit },
    message: `Pedido ${res.orderRef} atendido. Baixa física de ${res.qty} ${sku.unitLabel}.`,
  };
}

export function releaseReservation(
  state: InventoryState,
  reservationId: string,
  now: Date = new Date(),
): OpResult {
  const res = state.reservations.find((r) => r.id === reservationId);
  if (!res || res.status !== 'ativa') {
    return { ok: false, error: 'Reserva não está mais ativa.' };
  }

  const skus = cloneSkus(state.skus);
  const sku = skus.find((s) => s.id === res.skuId);
  const variant = sku?.variants.find((v) => v.id === res.variantId);
  if (!sku || !variant) return { ok: false, error: 'Variante vinculada não encontrada.' };

  variant.reservedByLocation[res.location] = Math.max(0, variant.reservedByLocation[res.location] - res.qty);
  const totals = getVariantTotals(variant);
  const reservations = state.reservations.map((r) =>
    r.id === reservationId ? { ...r, status: 'liberada' as const } : r,
  );

  const nextAudit = appendAudit(
    state,
    {
      type: 'liberacao_reserva',
      skuCode: sku.skuCode,
      variantLabel: variant.label,
      toLocation: res.location,
      delta: res.qty,
      resultingPhysical: totals.physical,
      resultingAvailable: totals.available,
      reason: `Reserva ${res.orderRef} liberada de volta para disponível`,
    },
    now,
  );

  return {
    ok: true,
    state: { ...state, skus, reservations, ...nextAudit },
    message: `Reserva ${res.orderRef} liberada. ${res.qty} ${sku.unitLabel} voltaram para disponível.`,
  };
}
