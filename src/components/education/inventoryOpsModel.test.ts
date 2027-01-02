import { describe, expect, it } from 'vitest';
import {
  applyStockMovement,
  calculateGlobalAccuracy,
  createInitialInventoryState,
  createReservation,
  fulfillReservation,
  getLocationSummary,
  getRuptureAlerts,
  getVariantTotals,
  registerSkuOrVariant,
  releaseReservation,
} from './inventoryOpsModel';

describe('inventoryOpsModel (Gestão de Estoque produção — dem-mod-5)', () => {
  it('inicia com divergência real, ruptura crítica, alerta de atenção e reservas ativas', () => {
    const state = createInitialInventoryState();
    const acc = calculateGlobalAccuracy(state);
    expect(acc.totalVariants).toBe(4);
    expect(acc.pendingDivergences).toBe(1);
    expect(acc.accuracyPct).toBe(75);
    expect(acc.totalReserved).toBe(8);

    const alerts = getRuptureAlerts(state);
    expect(alerts.some((a) => a.severity === 'critico' && a.variantId === 'var-a1-250')).toBe(true);
    expect(alerts.some((a) => a.severity === 'atencao' && a.variantId === 'var-b1-5l')).toBe(true);
  });

  it('cadastra novo produto e nova variante bloqueando duplicidade e valores inválidos', () => {
    const state = createInitialInventoryState();

    const dup = registerSkuOrVariant(state, {
      mode: 'novo_sku',
      skuCode: 'sku-a1',
      name: 'Duplicado',
      variantLabel: 'Caixa 10',
      minStock: 5,
      initialQty: 10,
      initialLocation: 'zonaA',
    });
    expect(dup.ok).toBe(false);

    const okNew = registerSkuOrVariant(state, {
      mode: 'novo_sku',
      skuCode: 'SKU-D4',
      name: 'Luva de Nitrila',
      category: 'EPI',
      abcClass: 'C',
      unitLabel: 'cx',
      variantLabel: 'Tamanho M · 100 un',
      minStock: 8,
      initialQty: 12,
      initialLocation: 'zonaC',
    });
    expect(okNew.ok).toBe(true);
    if (!okNew.ok) return;
    expect(okNew.state.skus).toHaveLength(4);
    expect(okNew.state.auditLog[0].type).toBe('cadastro');

    const okVar = registerSkuOrVariant(okNew.state, {
      mode: 'nova_variante',
      existingSkuId: 'sku-b1',
      variantLabel: 'Galão 20 L · Industrial',
      minStock: 4,
      initialQty: 6,
      initialLocation: 'zonaB',
    });
    expect(okVar.ok).toBe(true);
    if (!okVar.ok) return;
    const skuB1 = okVar.state.skus.find((s) => s.id === 'sku-b1');
    expect(skuB1?.variants).toHaveLength(2);
    expect(okVar.state.auditLog[0].type).toBe('variante');

    const dupVar = registerSkuOrVariant(okVar.state, {
      mode: 'nova_variante',
      existingSkuId: 'sku-b1',
      variantLabel: 'galão 20 l · industrial',
      minStock: 4,
      initialQty: 2,
      initialLocation: 'zonaB',
    });
    expect(dupVar.ok).toBe(false);
  });

  it('registra entrada e remove alerta de ruptura automaticamente quando disponível supera o mínimo', () => {
    const state = createInitialInventoryState();
    const res = applyStockMovement(state, {
      type: 'entrada',
      skuId: 'sku-a1',
      variantId: 'var-a1-250',
      toLocation: 'zonaA',
      qty: 15,
      reason: 'Recebimento NF-9921',
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const alertsAfter = getRuptureAlerts(res.state);
    expect(alertsAfter.some((a) => a.variantId === 'var-a1-250')).toBe(false);
    expect(res.state.auditLog[0].type).toBe('entrada');
    expect(res.state.auditLog[0].delta).toBe(15);
  });

  it('bloqueia saída acima do disponível respeitando unidades reservadas', () => {
    const state = createInitialInventoryState();
    // var-a1-250 na zonaA tem físico 5, reservado 2 -> disponível 3
    const fail = applyStockMovement(state, {
      type: 'saida',
      skuId: 'sku-a1',
      variantId: 'var-a1-250',
      fromLocation: 'zonaA',
      qty: 4,
      reason: 'Tentativa além do disponível',
    });
    expect(fail.ok).toBe(false);

    const ok = applyStockMovement(state, {
      type: 'saida',
      skuId: 'sku-a1',
      variantId: 'var-a1-250',
      fromLocation: 'zonaA',
      qty: 3,
      reason: 'Venda balcão',
    });
    expect(ok.ok).toBe(true);
    if (!ok.ok) return;
    const v = ok.state.skus[0].variants[1];
    expect(v.balancesByLocation.zonaA).toBe(2);
    expect(v.reservedByLocation.zonaA).toBe(2);
    expect(getVariantTotals(v).available).toBe(0);
  });

  it('executa transferência atômica entre zonas e bloqueia origem igual ao destino', () => {
    const state = createInitialInventoryState();
    const same = applyStockMovement(state, {
      type: 'transferencia',
      skuId: 'sku-a1',
      variantId: 'var-a1-500',
      fromLocation: 'doca',
      toLocation: 'doca',
      qty: 2,
      reason: 'Teste inválido',
    });
    expect(same.ok).toBe(false);

    const ok = applyStockMovement(state, {
      type: 'transferencia',
      skuId: 'sku-a1',
      variantId: 'var-a1-500',
      fromLocation: 'doca',
      toLocation: 'zonaA',
      qty: 4,
      reason: 'Guarda da doca para Zona A',
    });
    expect(ok.ok).toBe(true);
    if (!ok.ok) return;
    const v = ok.state.skus[0].variants[0];
    expect(v.balancesByLocation.doca).toBe(0);
    expect(v.balancesByLocation.zonaA).toBe(28);
    expect(getLocationSummary(ok.state).doca.physical).toBe(0);
    expect(ok.state.auditLog[0].type).toBe('transferencia');
  });

  it('concilia divergência via ajuste de inventário e exige motivo mínimo e respeito às reservas', () => {
    const state = createInitialInventoryState();
    const noReason = applyStockMovement(state, {
      type: 'ajuste',
      skuId: 'sku-a1',
      variantId: 'var-a1-500',
      toLocation: 'zonaA',
      qty: 24,
      reason: 'ok',
    });
    expect(noReason.ok).toBe(false);

    const belowReserved = applyStockMovement(state, {
      type: 'ajuste',
      skuId: 'sku-a1',
      variantId: 'var-a1-500',
      toLocation: 'zonaA',
      qty: 3, // reservado = 6
      reason: 'Contagem incorreta abaixo do reservado',
    });
    expect(belowReserved.ok).toBe(false);

    const ok = applyStockMovement(state, {
      type: 'ajuste',
      skuId: 'sku-a1',
      variantId: 'var-a1-500',
      toLocation: 'zonaA',
      qty: 24,
      reason: 'Contagem rotativa confirmou perda de 4 un',
    });
    expect(ok.ok).toBe(true);
    if (!ok.ok) return;
    const acc = calculateGlobalAccuracy(ok.state);
    expect(acc.accuracyPct).toBe(100);
    expect(acc.pendingDivergences).toBe(0);
  });

  it('gerencia ciclo completo de reservas (criar, atender com baixa física e liberar devolvendo disponível)', () => {
    const state = createInitialInventoryState();
    const created = createReservation(state, {
      skuId: 'sku-c1',
      variantId: 'var-c1-100x50',
      location: 'zonaC',
      qty: 6,
      orderRef: 'PED-5001',
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const newResId = created.state.reservations[0].id;
    let c1 = created.state.skus.find((s) => s.id === 'sku-c1')!.variants[0];
    expect(getVariantTotals(c1).physical).toBe(26);
    expect(getVariantTotals(c1).reserved).toBe(6);
    expect(getVariantTotals(c1).available).toBe(20);

    // Atende a reserva -> baixa físico e reservado
    const fulfilled = fulfillReservation(created.state, newResId);
    expect(fulfilled.ok).toBe(true);
    if (!fulfilled.ok) return;
    c1 = fulfilled.state.skus.find((s) => s.id === 'sku-c1')!.variants[0];
    expect(getVariantTotals(c1).physical).toBe(20);
    expect(getVariantTotals(c1).reserved).toBe(0);
    expect(getVariantTotals(c1).available).toBe(20);

    // Cria nova reserva e libera -> físico permanece igual, disponível volta
    const created2 = createReservation(fulfilled.state, {
      skuId: 'sku-c1',
      variantId: 'var-c1-100x50',
      location: 'zonaC',
      qty: 5,
      orderRef: 'PED-5002',
    });
    expect(created2.ok).toBe(true);
    if (!created2.ok) return;
    const released = releaseReservation(created2.state, created2.state.reservations[0].id);
    expect(released.ok).toBe(true);
    if (!released.ok) return;
    c1 = released.state.skus.find((s) => s.id === 'sku-c1')!.variants[0];
    expect(getVariantTotals(c1).physical).toBe(20);
    expect(getVariantTotals(c1).reserved).toBe(0);
    expect(getVariantTotals(c1).available).toBe(20);
    expect(released.state.auditLog[0].type).toBe('liberacao_reserva');
  });

  it('mantém trilha de auditoria imutável (não muta o estado anterior)', () => {
    const initial = createInitialInventoryState();
    const initialLogLen = initial.auditLog.length;
    const next = applyStockMovement(initial, {
      type: 'entrada',
      skuId: 'sku-b1',
      variantId: 'var-b1-5l',
      toLocation: 'zonaB',
      qty: 5,
      reason: 'Reposição rápida',
    });
    expect(next.ok).toBe(true);
    if (!next.ok) return;
    expect(initial.auditLog).toHaveLength(initialLogLen);
    expect(next.state.auditLog).toHaveLength(initialLogLen + 1);
    expect(initial.skus[1].variants[0].balancesByLocation.zonaB).toBe(10);
    expect(next.state.skus[1].variants[0].balancesByLocation.zonaB).toBe(15);
  });
});
