'use client';

import { useMemo, useState } from 'react';
import {
  LOCATION_LABEL_MAP,
  WAREHOUSE_LOCATIONS,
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
  type AuditEntryType,
  type InventoryState,
  type MovementType,
  type WarehouseLocationId,
} from './inventoryOpsModel';
import type { WarehouseZoneId } from './warehouseModel';

type OpsTab = 'saldos' | 'movimentar' | 'cadastro' | 'auditoria';

const AUDIT_LABELS: Record<AuditEntryType, { label: string; bg: string; fg: string }> = {
  cadastro: { label: 'Cadastro', bg: 'bg-[#C6B7F5]/25', fg: 'text-[#513b99] dark:text-[#d8cffb]' },
  variante: { label: 'Variante', bg: 'bg-[#C6B7F5]/25', fg: 'text-[#513b99] dark:text-[#d8cffb]' },
  entrada: { label: 'Entrada', bg: 'bg-[#94DFC8]/30', fg: 'text-[#145343] dark:text-[#a6ebd5]' },
  saida: { label: 'Saída', bg: 'bg-[#F0A8B0]/30', fg: 'text-[#7c2630] dark:text-[#f8c4ca]' },
  transferencia: { label: 'Transferência', bg: 'bg-[#9ACBF5]/30', fg: 'text-[#1c4b75] dark:text-[#b7dcfa]' },
  ajuste: { label: 'Ajuste', bg: 'bg-[#F2CFA0]/35', fg: 'text-[#754813] dark:text-[#f7dcb8]' },
  reserva: { label: 'Reserva', bg: 'bg-[#F2CFA0]/35', fg: 'text-[#754813] dark:text-[#f7dcb8]' },
  baixa_reserva: { label: 'Baixa pedido', bg: 'bg-[#94DFC8]/30', fg: 'text-[#145343] dark:text-[#a6ebd5]' },
  liberacao_reserva: { label: 'Liberação', bg: 'bg-[#9ACBF5]/30', fg: 'text-[#1c4b75] dark:text-[#b7dcfa]' },
};

interface WarehouseInventoryOpsPanelProps {
  onFocusZone: (zone: WarehouseZoneId) => void;
  onJumpToStage?: (stageIndex: number) => void;
}

export default function WarehouseInventoryOpsPanel({
  onFocusZone,
  onJumpToStage,
}: WarehouseInventoryOpsPanelProps) {
  const [inv, setInv] = useState<InventoryState>(() => createInitialInventoryState());
  const [tab, setTab] = useState<OpsTab>('saldos');
  const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Filtros da aba Saldos
  const [search, setSearch] = useState('');
  const [locFilter, setLocFilter] = useState<'todas' | WarehouseLocationId>('todas');

  // Formulário de Movimentação
  const [movType, setMovType] = useState<MovementType>('entrada');
  const [movSkuId, setMovSkuId] = useState<string>('sku-a1');
  const [movVariantId, setMovVariantId] = useState<string>('var-a1-500');
  const [movFrom, setMovFrom] = useState<WarehouseLocationId>('doca');
  const [movTo, setMovTo] = useState<WarehouseLocationId>('zonaA');
  const [movQty, setMovQty] = useState<string>('5');
  const [movReason, setMovReason] = useState<string>('');

  // Formulário de Reserva
  const [resOrderRef, setResOrderRef] = useState<string>('PED-4901');
  const [resLoc, setResLoc] = useState<WarehouseLocationId>('zonaA');
  const [resQty, setResQty] = useState<string>('2');

  // Formulário de Cadastro / Variante
  const [regMode, setRegMode] = useState<'novo_sku' | 'nova_variante'>('novo_sku');
  const [regExistingSkuId, setRegExistingSkuId] = useState<string>('sku-a1');
  const [regCode, setRegCode] = useState<string>('');
  const [regName, setRegName] = useState<string>('');
  const [regCategory, setRegCategory] = useState<string>('Embalagem');
  const [regAbc, setRegAbc] = useState<'A' | 'B' | 'C'>('B');
  const [regUnit, setRegUnit] = useState<string>('un');
  const [regVariantLabel, setRegVariantLabel] = useState<string>('');
  const [regMinStock, setRegMinStock] = useState<string>('10');
  const [regInitQty, setRegInitQty] = useState<string>('12');
  const [regInitLoc, setRegInitLoc] = useState<WarehouseLocationId>('zonaB');

  // Filtro da Auditoria
  const [auditFilter, setAuditFilter] = useState<'todos' | AuditEntryType>('todos');

  const accuracy = useMemo(() => calculateGlobalAccuracy(inv), [inv]);
  const locSummary = useMemo(() => getLocationSummary(inv), [inv]);
  const alerts = useMemo(() => getRuptureAlerts(inv), [inv]);
  const activeReservations = useMemo(
    () => inv.reservations.filter((r) => r.status === 'ativa'),
    [inv.reservations],
  );

  const selectedMovSku = useMemo(
    () => inv.skus.find((s) => s.id === movSkuId) ?? inv.skus[0],
    [inv.skus, movSkuId],
  );
  const selectedMovVariant = useMemo(
    () =>
      selectedMovSku?.variants.find((v) => v.id === movVariantId) ??
      selectedMovSku?.variants[0],
    [selectedMovSku, movVariantId],
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows: {
      sku: (typeof inv.skus)[number];
      variant: (typeof inv.skus)[number]['variants'][number];
      totals: ReturnType<typeof getVariantTotals>;
      locPhysical: number;
      locReserved: number;
    }[] = [];

    for (const sku of inv.skus) {
      for (const variant of sku.variants) {
        const matchesQuery =
          !q ||
          sku.skuCode.toLowerCase().includes(q) ||
          sku.name.toLowerCase().includes(q) ||
          variant.label.toLowerCase().includes(q) ||
          variant.barcode.includes(q);
        if (!matchesQuery) continue;
        if (locFilter !== 'todas' && variant.balancesByLocation[locFilter] === 0 && variant.reservedByLocation[locFilter] === 0) {
          continue;
        }
        rows.push({
          sku,
          variant,
          totals: getVariantTotals(variant),
          locPhysical: locFilter === 'todas' ? 0 : variant.balancesByLocation[locFilter],
          locReserved: locFilter === 'todas' ? 0 : variant.reservedByLocation[locFilter],
        });
      }
    }
    return rows;
  }, [inv, search, locFilter]);

  const filteredAudit = useMemo(() => {
    if (auditFilter === 'todos') return inv.auditLog;
    return inv.auditLog.filter((e) => e.type === auditFilter);
  }, [inv.auditLog, auditFilter]);

  function flash(kind: 'ok' | 'err', text: string) {
    setBanner({ kind, text });
  }

  function handleQuickReplenish(skuId: string, variantId: string, location: WarehouseLocationId) {
    const res = applyStockMovement(inv, {
      type: 'entrada',
      skuId,
      variantId,
      toLocation: location,
      qty: 10,
      reason: 'Reposição rápida a partir do alerta de ruptura',
    });
    if (res.ok) {
      setInv(res.state);
      flash('ok', res.message);
      onFocusZone(location);
      onJumpToStage?.(0);
    } else {
      flash('err', res.error);
    }
  }

  function handleMovementSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMovSku || !selectedMovVariant) return;
    const res = applyStockMovement(inv, {
      type: movType,
      skuId: selectedMovSku.id,
      variantId: selectedMovVariant.id,
      fromLocation: movType === 'saida' || movType === 'transferencia' ? movFrom : undefined,
      toLocation: movType === 'entrada' || movType === 'transferencia' || movType === 'ajuste' ? movTo : undefined,
      qty: Number(movQty),
      reason: movReason,
    });
    if (res.ok) {
      setInv(res.state);
      setMovReason('');
      flash('ok', res.message);
      if (movType === 'entrada') {
        onFocusZone(movTo);
        onJumpToStage?.(0);
      } else if (movType === 'transferencia') {
        onFocusZone(movTo);
        onJumpToStage?.(1);
      } else if (movType === 'saida') {
        onFocusZone(movFrom);
        onJumpToStage?.(3);
      }
    } else {
      flash('err', res.error);
    }
  }

  function handleCreateReservation() {
    if (!selectedMovSku || !selectedMovVariant) return;
    const res = createReservation(inv, {
      skuId: selectedMovSku.id,
      variantId: selectedMovVariant.id,
      location: resLoc,
      qty: Number(resQty),
      orderRef: resOrderRef,
    });
    if (res.ok) {
      setInv(res.state);
      flash('ok', res.message);
      onFocusZone(resLoc);
      onJumpToStage?.(2);
    } else {
      flash('err', res.error);
    }
  }

  function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = registerSkuOrVariant(inv, {
      mode: regMode,
      existingSkuId: regExistingSkuId,
      skuCode: regCode,
      name: regName,
      category: regCategory,
      abcClass: regAbc,
      unitLabel: regUnit,
      variantLabel: regVariantLabel,
      minStock: Number(regMinStock),
      initialQty: Number(regInitQty),
      initialLocation: regInitLoc,
    });
    if (res.ok) {
      setInv(res.state);
      setRegCode('');
      setRegName('');
      setRegVariantLabel('');
      flash('ok', res.message);
      onFocusZone(regInitLoc);
      setTab('saldos');
    } else {
      flash('err', res.error);
    }
  }

  const tabs: { id: OpsTab; label: string; badge?: number }[] = [
    { id: 'saldos', label: 'Saldos & Rupturas', badge: alerts.length || undefined },
    { id: 'movimentar', label: 'Movimentar & Reservar', badge: activeReservations.length || undefined },
    { id: 'cadastro', label: 'Cadastro & Variantes' },
    { id: 'auditoria', label: 'Trilha de Auditoria', badge: inv.auditLog.length },
  ];

  return (
    <div className="border-t border-border/60 pt-5 space-y-4">
      {/* Cabeçalho + Faixa de KPIs compactos */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-text-primary">
            Central de Operação do Estoque
          </h3>
          <p className="mt-0.5 text-xs text-text-secondary">
            Cadastre variantes, movimente saldos entre depósitos, reserve pedidos, monitore rupturas e audite cada registro.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setInv(createInitialInventoryState());
            setBanner({ kind: 'ok', text: 'Cenário inicial restaurado com saldos e alertas originais.' });
          }}
          className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary transition-colors"
        >
          Restaurar cenário
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#94DFC8]/60 bg-[#94DFC8]/15 px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-text-muted">Acuracidade</div>
          <div
            data-testid="warehouse-accuracy"
            className="mt-0.5 text-xl font-bold font-mono tabular-nums text-text-primary"
          >
            {accuracy.accuracyPct}%
          </div>
          <div className="text-[11px] text-text-secondary">
            {accuracy.accurateVariants}/{accuracy.totalVariants} variantes batendo
          </div>
        </div>

        <div
          className={
            'rounded-2xl border px-3.5 py-2.5 ' +
            (alerts.some((a) => a.severity === 'critico')
              ? 'border-[#F0A8B0] bg-[#F0A8B0]/22'
              : alerts.length > 0
                ? 'border-[#F2CFA0] bg-[#F2CFA0]/25'
                : 'border-[#94DFC8]/60 bg-[#94DFC8]/15')
          }
        >
          <div className="text-[11px] font-medium text-text-muted">Alertas de ruptura</div>
          <div className="mt-0.5 text-xl font-bold font-mono tabular-nums text-text-primary">
            {alerts.length}
          </div>
          <div className="text-[11px] text-text-secondary">
            {alerts.length === 0
              ? 'Estoque protegido ✓'
              : `${alerts.filter((a) => a.severity === 'critico').length} crítico(s) agora`}
          </div>
        </div>

        <div className="rounded-2xl border border-[#F2CFA0]/70 bg-[#F2CFA0]/18 px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-text-muted">Reservado em pedidos</div>
          <div className="mt-0.5 text-xl font-bold font-mono tabular-nums text-text-primary">
            {accuracy.totalReserved}
          </div>
          <div className="text-[11px] text-text-secondary">
            {activeReservations.length} reserva(s) ativa(s)
          </div>
        </div>

        <div className="rounded-2xl border border-[#9ACBF5]/70 bg-[#9ACBF5]/18 px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-text-muted">Catálogo ativo</div>
          <div className="mt-0.5 text-xl font-bold font-mono tabular-nums text-text-primary">
            {inv.skus.length} / {accuracy.totalVariants}
          </div>
          <div className="text-[11px] text-text-secondary">produtos / variantes</div>
        </div>
      </div>

      {/* Feedback de sucesso / erro */}
      {banner && (
        <div
          role={banner.kind === 'err' ? 'alert' : 'status'}
          className={
            'flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-xs font-medium ' +
            (banner.kind === 'ok'
              ? 'border-[#94DFC8] bg-[#94DFC8]/20 text-text-primary'
              : 'border-[#F0A8B0] bg-[#F0A8B0]/25 text-text-primary')
          }
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-text-secondary hover:text-text-primary"
            aria-label="Fechar aviso"
          >
            ✕
          </button>
        </div>
      )}

      {/* Navegação por abas compactas */}
      <div
        role="tablist"
        aria-label="Operações de gestão de estoque"
        className="flex flex-wrap gap-1.5 border-b border-border/50 pb-2.5"
      >
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={
                'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ' +
                (active
                  ? 'bg-[#143f37] text-white'
                  : 'bg-surface-secondary text-text-secondary hover:text-text-primary')
              }
            >
              <span>{t.label}</span>
              {typeof t.badge === 'number' && (
                <span
                  className={
                    'rounded-full px-1.5 py-0.5 text-[10px] font-mono ' +
                    (active
                      ? 'bg-white/20 text-white'
                      : t.id === 'saldos' && alerts.some((a) => a.severity === 'critico')
                        ? 'bg-[#F0A8B0] text-[#5c1620]'
                        : 'bg-surface text-text-primary')
                  }
                >
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ABA 1: Saldos & Rupturas */}
      {tab === 'saldos' && (
        <div className="space-y-4">
          {alerts.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
                Atenção imediata · Rupturas e ponto de pedido
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {alerts.map((a) => {
                  const isCrit = a.severity === 'critico';
                  return (
                    <div
                      key={a.variantId}
                      className={
                        'flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 ' +
                        (isCrit
                          ? 'border-[#F0A8B0] bg-[#F0A8B0]/25 motion-safe:animate-[pulse_3.2s_ease-in-out_infinite]'
                          : 'border-[#F2CFA0] bg-[#F2CFA0]/25')
                      }
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-text-primary">
                          <span>{isCrit ? 'Ruptura crítica' : 'Abaixo do mínimo'}</span>
                          <span className="rounded-full bg-surface/80 px-1.5 py-0.5 text-[10px] font-mono">
                            Classe {a.abcClass}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-text-primary truncate">
                          {a.skuCode} · {a.skuName} ({a.variantLabel})
                        </div>
                        <div className="mt-0.5 text-[11px] text-text-secondary font-mono">
                          Disponível: {a.available} · Mínimo: {a.minStock} · Local: {LOCATION_LABEL_MAP[a.primaryLocation]}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleQuickReplenish(a.skuId, a.variantId, a.primaryLocation)}
                        className="rounded-full bg-[#143f37] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                      >
                        Repor +10
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Resumo clicável por depósito (foca a câmera 3D!) */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {WAREHOUSE_LOCATIONS.map((loc) => {
              const s = locSummary[loc.id];
              const isActive = locFilter === loc.id;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => {
                    onFocusZone(loc.zoneFocus);
                    setLocFilter((prev) => (prev === loc.id ? 'todas' : loc.id));
                  }}
                  className={
                    'rounded-2xl border p-3 text-left transition-colors ' +
                    (isActive
                      ? 'border-[#143f37] bg-surface-secondary'
                      : 'border-border/60 bg-surface hover:bg-surface-secondary/50')
                  }
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-text-primary">{loc.shortLabel}</span>
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: loc.badgeColor }}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-1 text-xs font-mono text-text-secondary">
                    Fís: {s.physical} · Disp: {s.available}
                  </div>
                  <div className="text-[11px] text-text-muted">
                    {s.reserved > 0 ? `${s.reserved} reserv.` : 'Sem reservas'} · {s.skuCount} lote(s)
                  </div>
                </button>
              );
            })}
          </div>

          {/* Busca + Filtro por local */}
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por código, nome, variante ou código de barras..."
              aria-label="Buscar produtos no estoque"
              className="min-w-[200px] flex-1 rounded-full border border-border bg-surface px-3.5 py-2 text-xs text-text-primary placeholder:text-text-muted focus:border-[#143f37] focus:outline-none"
            />
            <select
              value={locFilter}
              onChange={(e) => setLocFilter(e.target.value as 'todas' | WarehouseLocationId)}
              aria-label="Filtrar por depósito"
              className="rounded-full border border-border bg-surface px-3 py-2 text-xs text-text-primary"
            >
              <option value="todas">Todos os depósitos</option>
              {WAREHOUSE_LOCATIONS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.shortLabel}
                </option>
              ))}
            </select>
          </div>

          {/* Lista compacta de variantes */}
          {filteredRows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-5 text-center">
              <p className="text-xs text-text-secondary">
                Nenhuma variante encontrada para este filtro.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setLocFilter('todas');
                }}
                className="mt-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-text-primary"
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {filteredRows.map(({ sku, variant, totals, locPhysical, locReserved }) => {
                const divergent = totals.divergence !== 0;
                const low = totals.available <= variant.minStock;
                return (
                  <div
                    key={variant.id}
                    className={
                      'rounded-2xl border p-3 transition-colors ' +
                      (divergent
                        ? 'border-[#F2CFA0] bg-[#F2CFA0]/12'
                        : 'border-border/60 bg-surface')
                    }
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-text-primary truncate">
                          {sku.skuCode} · {sku.name}
                        </div>
                        <div className="text-[11px] text-text-secondary truncate">
                          {variant.label} · {sku.category}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-surface-secondary px-2 py-0.5 text-[10px] font-mono text-text-secondary">
                        Classe {sku.abcClass}
                      </span>
                    </div>

                    <div className="mt-2 grid grid-cols-4 gap-1 rounded-xl bg-surface-secondary/50 px-2.5 py-1.5 text-center text-[11px] font-mono">
                      <div>
                        <div className="text-[10px] text-text-muted">Físico</div>
                        <div className="font-semibold text-text-primary">
                          {locFilter === 'todas' ? totals.physical : locPhysical}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-text-muted">Reserv.</div>
                        <div className="font-semibold text-text-primary">
                          {locFilter === 'todas' ? totals.reserved : locReserved}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-text-muted">Disp.</div>
                        <div className={low ? 'font-bold text-rose-700 dark:text-rose-300' : 'font-semibold text-emerald-700 dark:text-emerald-300'}>
                          {locFilter === 'todas'
                            ? totals.available
                            : Math.max(0, locPhysical - locReserved)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-text-muted">Sistema</div>
                        <div className="font-semibold text-text-primary">{variant.systemQty}</div>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className={divergent ? 'font-semibold text-amber-700 dark:text-amber-300' : 'font-medium text-emerald-700 dark:text-emerald-300'}>
                        {divergent
                          ? `Divergência: ${totals.divergence > 0 ? `+${totals.divergence}` : totals.divergence} ${sku.unitLabel}`
                          : 'Conferido com o sistema ✓'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setMovSkuId(sku.id);
                          setMovVariantId(variant.id);
                          setMovType(divergent ? 'ajuste' : 'entrada');
                          setMovTo(
                            variant.balancesByLocation.zonaA > 0
                              ? 'zonaA'
                              : variant.balancesByLocation.zonaB > 0
                                ? 'zonaB'
                                : 'zonaC',
                          );
                          setMovQty(
                            divergent
                              ? String(
                                  variant.balancesByLocation[
                                    variant.balancesByLocation.zonaA > 0 ? 'zonaA' : 'zonaB'
                                  ],
                                )
                              : '5',
                          );
                          setTab('movimentar');
                        }}
                        className="rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-text-primary hover:bg-surface-secondary"
                      >
                        {divergent ? 'Ajustar agora' : 'Movimentar'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ABA 2: Movimentar & Reservar */}
      {tab === 'movimentar' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <form onSubmit={handleMovementSubmit} className="space-y-3 rounded-2xl border border-border/60 bg-surface p-4">
            <div>
              <h4 className="text-sm font-bold text-text-primary">Registrar movimentação</h4>
              <p className="text-[11px] text-text-secondary">
                Toda entrada, saída, transferência ou contagem física atualiza o saldo e gera registro na auditoria.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {(['entrada', 'saida', 'transferencia', 'ajuste'] as MovementType[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMovType(m)}
                  className={
                    'rounded-full px-2.5 py-1.5 text-xs font-semibold capitalize transition-colors ' +
                    (movType === m
                      ? 'bg-[#143f37] text-white'
                      : 'bg-surface-secondary text-text-secondary hover:text-text-primary')
                  }
                >
                  {m === 'saida' ? 'Saída' : m === 'transferencia' ? 'Transferir' : m === 'ajuste' ? 'Ajuste' : 'Entrada'}
                </button>
              ))}
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <label className="space-y-1 text-xs">
                <span className="font-medium text-text-secondary">Produto</span>
                <select
                  value={selectedMovSku?.id || ''}
                  onChange={(e) => {
                    const nextSku = inv.skus.find((s) => s.id === e.target.value);
                    setMovSkuId(e.target.value);
                    if (nextSku?.variants[0]) setMovVariantId(nextSku.variants[0].id);
                  }}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text-primary"
                >
                  {inv.skus.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.skuCode} · {s.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-medium text-text-secondary">Variante</span>
                <select
                  value={selectedMovVariant?.id || ''}
                  onChange={(e) => setMovVariantId(e.target.value)}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text-primary"
                >
                  {(selectedMovSku?.variants ?? []).map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-3">
              {(movType === 'saida' || movType === 'transferencia') && (
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-text-secondary">Origem</span>
                  <select
                    value={movFrom}
                    onChange={(e) => setMovFrom(e.target.value as WarehouseLocationId)}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text-primary"
                  >
                    {WAREHOUSE_LOCATIONS.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.shortLabel}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {(movType === 'entrada' || movType === 'transferencia' || movType === 'ajuste') && (
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-text-secondary">
                    {movType === 'ajuste' ? 'Local contado' : 'Destino'}
                  </span>
                  <select
                    value={movTo}
                    onChange={(e) => setMovTo(e.target.value as WarehouseLocationId)}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text-primary"
                  >
                    {WAREHOUSE_LOCATIONS.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.shortLabel}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="space-y-1 text-xs">
                <span className="font-medium text-text-secondary">
                  {movType === 'ajuste' ? 'Qtd. contada' : 'Quantidade'}
                </span>
                <input
                  type="number"
                  min={movType === 'ajuste' ? 0 : 1}
                  value={movQty}
                  onChange={(e) => setMovQty(e.target.value)}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text-primary font-mono"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-text-secondary">
                Motivo {movType === 'ajuste' ? '(obrigatório, mín. 5 letras)' : '(opcional)'}
              </span>
              <input
                type="text"
                value={movReason}
                onChange={(e) => setMovReason(e.target.value)}
                placeholder={
                  movType === 'ajuste'
                    ? 'Ex.: Contagem rotativa confirmou perda de 4 un'
                    : 'Ex.: NF-4821 recebida na doca'
                }
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text-primary"
              />
            </label>

            <button
              type="submit"
              className="w-full rounded-full bg-[#143f37] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              Confirmar {movType === 'saida' ? 'saída' : movType === 'transferencia' ? 'transferência' : movType === 'ajuste' ? 'ajuste de inventário' : 'entrada'}
            </button>
          </form>

          {/* Reservas */}
          <div className="space-y-3 rounded-2xl border border-border/60 bg-surface p-4">
            <div>
              <h4 className="text-sm font-bold text-text-primary">Reservas de pedidos</h4>
              <p className="text-[11px] text-text-secondary">
                Reservar tira do disponível sem baixar o físico até o pedido sair na expedição.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={resOrderRef}
                onChange={(e) => setResOrderRef(e.target.value)}
                placeholder="PED-4901"
                aria-label="Referência do pedido"
                className="rounded-xl border border-border bg-surface px-2.5 py-2 text-xs font-mono text-text-primary"
              />
              <select
                value={resLoc}
                onChange={(e) => setResLoc(e.target.value as WarehouseLocationId)}
                aria-label="Depósito da reserva"
                className="rounded-xl border border-border bg-surface px-2 py-2 text-xs text-text-primary"
              >
                {WAREHOUSE_LOCATIONS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.shortLabel}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                value={resQty}
                onChange={(e) => setResQty(e.target.value)}
                aria-label="Quantidade a reservar"
                className="rounded-xl border border-border bg-surface px-2.5 py-2 text-xs font-mono text-text-primary"
              />
            </div>

            <button
              type="button"
              onClick={handleCreateReservation}
              className="w-full rounded-full border border-[#143f37] bg-[#94DFC8]/20 px-4 py-2 text-xs font-semibold text-text-primary hover:bg-[#94DFC8]/35"
            >
              Reservar {selectedMovSku?.skuCode} ({selectedMovVariant?.label})
            </button>

            <div className="space-y-2 border-t border-border/50 pt-3">
              <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
                Reservas ativas ({activeReservations.length})
              </div>
              {activeReservations.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-3 text-center text-xs text-text-secondary">
                  Nenhuma reserva ativa no momento.
                </p>
              ) : (
                activeReservations.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F2CFA0]/70 bg-[#F2CFA0]/15 p-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-text-primary">
                        {r.orderRef} · {r.qty} un de {r.skuCode}
                      </div>
                      <div className="text-[11px] text-text-secondary">
                        {r.variantLabel} · {LOCATION_LABEL_MAP[r.location]}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const res = fulfillReservation(inv, r.id);
                          if (res.ok) {
                            setInv(res.state);
                            flash('ok', res.message);
                            onJumpToStage?.(3);
                          } else {
                            flash('err', res.error);
                          }
                        }}
                        className="rounded-full bg-[#143f37] px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        Atender
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = releaseReservation(inv, r.id);
                          if (res.ok) {
                            setInv(res.state);
                            flash('ok', res.message);
                          } else {
                            flash('err', res.error);
                          }
                        }}
                        className="rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-text-primary"
                      >
                        Liberar
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ABA 3: Cadastro & Variantes */}
      {tab === 'cadastro' && (
        <form onSubmit={handleRegisterSubmit} className="space-y-3 rounded-2xl border border-border/60 bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-text-primary">Cadastrar produto ou nova variante</h4>
              <p className="text-[11px] text-text-secondary">
                Organize embalagens, tamanhos ou lotes diferentes sob o mesmo código de produto.
              </p>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setRegMode('novo_sku')}
                className={
                  'rounded-full px-3 py-1.5 text-xs font-semibold ' +
                  (regMode === 'novo_sku' ? 'bg-[#143f37] text-white' : 'bg-surface-secondary text-text-secondary')
                }
              >
                Novo produto
              </button>
              <button
                type="button"
                onClick={() => setRegMode('nova_variante')}
                className={
                  'rounded-full px-3 py-1.5 text-xs font-semibold ' +
                  (regMode === 'nova_variante' ? 'bg-[#143f37] text-white' : 'bg-surface-secondary text-text-secondary')
                }
              >
                Nova variante
              </button>
            </div>
          </div>

          {regMode === 'novo_sku' ? (
            <div className="grid gap-2.5 sm:grid-cols-3">
              <label className="space-y-1 text-xs">
                <span className="font-medium text-text-secondary">Código</span>
                <input
                  type="text"
                  value={regCode}
                  onChange={(e) => setRegCode(e.target.value)}
                  placeholder="Ex.: SKU-D4"
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs font-mono text-text-primary"
                />
              </label>
              <label className="space-y-1 text-xs sm:col-span-2">
                <span className="font-medium text-text-secondary">Nome do produto</span>
                <input
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Ex.: Luva de Nitrila Azul"
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text-primary"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-text-secondary">Categoria</span>
                <input
                  type="text"
                  value={regCategory}
                  onChange={(e) => setRegCategory(e.target.value)}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text-primary"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-text-secondary">Classe ABC</span>
                <select
                  value={regAbc}
                  onChange={(e) => setRegAbc(e.target.value as 'A' | 'B' | 'C')}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text-primary"
                >
                  <option value="A">Classe A (Alto giro)</option>
                  <option value="B">Classe B (Giro médio)</option>
                  <option value="C">Classe C (Baixo giro)</option>
                </select>
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-text-secondary">Unidade</span>
                <input
                  type="text"
                  value={regUnit}
                  onChange={(e) => setRegUnit(e.target.value)}
                  placeholder="un, cx, L"
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text-primary"
                />
              </label>
            </div>
          ) : (
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-text-secondary">Produto existente</span>
              <select
                value={regExistingSkuId}
                onChange={(e) => setRegExistingSkuId(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text-primary"
              >
                {inv.skus.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.skuCode} · {s.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="grid gap-2.5 sm:grid-cols-4">
            <label className="space-y-1 text-xs sm:col-span-2">
              <span className="font-medium text-text-secondary">Descrição da variante</span>
              <input
                type="text"
                value={regVariantLabel}
                onChange={(e) => setRegVariantLabel(e.target.value)}
                placeholder="Ex.: Tamanho M · Caixa 100 un"
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text-primary"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-text-secondary">Estoque mínimo</span>
              <input
                type="number"
                min={1}
                value={regMinStock}
                onChange={(e) => setRegMinStock(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs font-mono text-text-primary"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-text-secondary">Saldo inicial</span>
              <input
                type="number"
                min={0}
                value={regInitQty}
                onChange={(e) => setRegInitQty(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs font-mono text-text-primary"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="flex items-center gap-2 text-xs text-text-secondary">
              <span>Depósito inicial:</span>
              <select
                value={regInitLoc}
                onChange={(e) => setRegInitLoc(e.target.value as WarehouseLocationId)}
                className="rounded-xl border border-border bg-surface px-2.5 py-1.5 text-xs text-text-primary"
              >
                {WAREHOUSE_LOCATIONS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.shortLabel}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              className="rounded-full bg-[#143f37] px-5 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              Salvar {regMode === 'novo_sku' ? 'produto' : 'variante'}
            </button>
          </div>
        </form>
      )}

      {/* ABA 4: Trilha de Auditoria */}
      {tab === 'auditoria' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-text-secondary">
              Histórico completo em ordem cronológica (horário de Brasília). Nenhum registro é apagado.
            </p>
            <select
              value={auditFilter}
              onChange={(e) => setAuditFilter(e.target.value as 'todos' | AuditEntryType)}
              aria-label="Filtrar histórico por tipo"
              className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-text-primary"
            >
              <option value="todos">Todas as operações</option>
              <option value="entrada">Entradas</option>
              <option value="saida">Saídas</option>
              <option value="transferencia">Transferências</option>
              <option value="ajuste">Ajustes</option>
              <option value="reserva">Reservas</option>
              <option value="baixa_reserva">Baixas de pedido</option>
              <option value="liberacao_reserva">Liberações</option>
              <option value="cadastro">Cadastros</option>
              <option value="variante">Variantes</option>
            </select>
          </div>

          {filteredAudit.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-5 text-center text-xs text-text-secondary">
              Nenhum registro para este tipo de operação ainda.
            </div>
          ) : (
            <div className="space-y-1.5">
              {filteredAudit.map((entry) => {
                const badge = AUDIT_LABELS[entry.type];
                const route =
                  entry.fromLocation && entry.toLocation
                    ? `${LOCATION_LABEL_MAP[entry.fromLocation]} → ${LOCATION_LABEL_MAP[entry.toLocation]}`
                    : entry.toLocation
                      ? LOCATION_LABEL_MAP[entry.toLocation]
                      : entry.fromLocation
                        ? LOCATION_LABEL_MAP[entry.fromLocation]
                        : '—';
                return (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/50 bg-surface px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.bg} ${badge.fg}`}>
                          {badge.label}
                        </span>
                        <span className="font-bold text-text-primary">{entry.skuCode}</span>
                        <span className="text-text-secondary">{entry.variantLabel}</span>
                        <span className="text-[11px] font-mono text-text-muted">· {route}</span>
                      </div>
                      <div className="text-[11px] text-text-secondary">{entry.reason}</div>
                    </div>

                    <div className="shrink-0 text-right font-mono">
                      <div className="font-bold text-text-primary">
                        {entry.delta > 0 ? `+${entry.delta}` : entry.delta} · Disp: {entry.resultingAvailable}
                      </div>
                      <div className="text-[10px] text-text-muted">{entry.timestamp}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
