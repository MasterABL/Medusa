'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import {
  FINAL_CHECK_QUESTION,
  INVENTORY_AUDIT_SKUS,
  WAREHOUSE_STAGES,
  WAREHOUSE_ZONES,
  calculateInventoryAccuracy,
  getNextStageProgress,
  getStageFromProgress,
  type WarehouseZoneId,
} from './warehouseModel';

const WarehouseLiveViewer = dynamic(() => import('./WarehouseLiveViewer'), {
  ssr: false,
  loading: () => <div className="aspect-[1400/680] min-h-[220px] w-full bg-[#344b53]" />,
});

const ZONE_BUTTONS: { id: WarehouseZoneId; label: string }[] = [
  { id: 'overview', label: 'Visão geral' },
  { id: 'doca', label: 'Doca' },
  { id: 'zonaA', label: 'Zona A' },
  { id: 'zonaB', label: 'Zona B' },
  { id: 'zonaC', label: 'Zona C' },
  { id: 'empilhadeira', label: 'Empilhadeira' },
];

export default function WarehouseVisualLesson() {
  const [focus, setFocus] = useState<WarehouseZoneId>('overview');
  const [focusVersion, setFocusVersion] = useState(0);
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Auditoria de Inventário Rotativo (estado único ligado ao foco 3D)
  const [selectedSkuId, setSelectedSkuId] = useState<string>(INVENTORY_AUDIT_SKUS[0].id);
  const [adjustedIds, setAdjustedIds] = useState<string[]>([]);
  const [selectedAnswerId, setSelectedAnswerId] = useState<string | null>(null);

  const rafRef = useRef(0);
  const lastTsRef = useRef<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) setRunning(false);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Motor único de avanço contínuo (0..1 em ~10s a 1x, ~5s a 2x) sem loops independentes
  useEffect(() => {
    if (!running || reducedMotion) {
      lastTsRef.current = null;
      return;
    }
    const tick = (ts: number) => {
      if (lastTsRef.current !== null) {
        const dt = Math.min((ts - lastTsRef.current) / 1000, 0.1);
        setProgress((prev) => {
          const next = prev + (dt * speed) / 10;
          if (next >= 1) {
            setRunning(false);
            return 1;
          }
          return next;
        });
      }
      lastTsRef.current = ts;
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
    };
  }, [running, speed, reducedMotion]);

  function focusZone(next: WarehouseZoneId) {
    setFocus(next);
    setFocusVersion((v) => v + 1);
  }

  function handleAdvanceStage() {
    setRunning(false);
    const nextProgress = getNextStageProgress(progress);
    setProgress(nextProgress);
    const nextStage = getStageFromProgress(nextProgress);
    focusZone(nextStage.focusZone);
  }

  function handleReplay() {
    setRunning(false);
    setProgress(0);
    focusZone('overview');
  }

  function handleSelectSku(skuId: string) {
    setSelectedSkuId(skuId);
    const sku = INVENTORY_AUDIT_SKUS.find((s) => s.id === skuId);
    if (sku) focusZone(sku.zone);
  }

  function handleAdjustDivergence(skuId: string) {
    setAdjustedIds((prev) => (prev.includes(skuId) ? prev : [...prev, skuId]));
  }

  const activeStage = getStageFromProgress(progress);
  const nextStageDef = WAREHOUSE_STAGES[(activeStage.index + 1) % WAREHOUSE_STAGES.length];
  const zoneInfo = WAREHOUSE_ZONES[focus];
  const accuracy = calculateInventoryAccuracy(INVENTORY_AUDIT_SKUS, adjustedIds);
  const selectedSku =
    INVENTORY_AUDIT_SKUS.find((s) => s.id === selectedSkuId) ?? INVENTORY_AUDIT_SKUS[0];
  const selectedSkuAdjusted = adjustedIds.includes(selectedSku.id);
  const selectedSkuDivergent = selectedSku.systemQty !== selectedSku.physicalQty && !selectedSkuAdjusted;
  const chosenOption = FINAL_CHECK_QUESTION.options.find((o) => o.id === selectedAnswerId) ?? null;

  return (
    <section
      aria-label="Experimento 3D de Depósito Curva ABC e Inventário Rotativo"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      {/* Palco 3D amplo à esquerda + Painel de Controles compacto à direita no desktop (sem rolagem!), responsivo no celular */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_370px] lg:items-stretch border-b border-border/50">
        {/* Coluna Esquerda: Etapas + Cena 3D */}
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 p-3 sm:px-5 sm:py-3">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Etapas do fluxo no depósito">
              {WAREHOUSE_STAGES.map((stage) => {
                const active = activeStage.id === stage.id;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setRunning(false);
                      setProgress(stage.progressTarget);
                      focusZone(stage.focusZone);
                    }}
                    className={
                      'rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ' +
                      (active
                        ? 'bg-[#143f37] text-white'
                        : 'bg-surface-secondary text-text-secondary hover:text-text-primary')
                    }
                  >
                    {stage.label}
                  </button>
                );
              })}
            </div>
            <span className="text-xs font-mono text-text-muted tabular-nums">
              Fluxo: {Math.round(progress * 100)}%
            </span>
          </div>

          <WarehouseLiveViewer
            focus={focus}
            focusVersion={focusVersion}
            progress={progress}
            highlightedZone={focus !== 'overview' ? focus : activeStage.focusZone}
            onSelectZone={focusZone}
          />
        </div>

        {/* Coluna Direita: Controles + Explicação da Etapa (sem rolar no desktop) */}
        <aside className="flex min-w-0 flex-col justify-between gap-4 border-t border-border/50 lg:border-l lg:border-t-0 p-4 sm:p-5 bg-surface-secondary/25">
          <div className="space-y-4">
            {/* Reprodução + Avançar etapa explícito */}
            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
                Controle da simulação
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={reducedMotion}
                  aria-pressed={running}
                  onClick={() => {
                    if (progress >= 1) setProgress(0);
                    setRunning((v) => !v);
                  }}
                  className="rounded-full bg-[#143f37] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 sm:text-sm"
                >
                  {running ? 'Pausar' : progress >= 1 ? 'Rodar novamente' : 'Rodar fluxo'}
                </button>
                <button
                  type="button"
                  onClick={handleAdvanceStage}
                  className="rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-secondary transition-colors sm:text-sm"
                >
                  Próxima: {nextStageDef.shortLabel} →
                </button>
                <button
                  type="button"
                  onClick={() => setSpeed((v) => (v === 1 ? 2 : 1))}
                  className="rounded-full border border-border bg-surface px-2.5 py-2 text-xs font-mono"
                >
                  {speed}×
                </button>
                <button
                  type="button"
                  onClick={handleReplay}
                  className="rounded-full border border-border bg-surface px-3 py-2 text-xs font-medium"
                >
                  Reiniciar
                </button>
              </div>
            </div>

            {reducedMotion && (
              <p className="rounded-xl bg-surface-secondary px-3 py-2 text-xs text-text-secondary">
                Movimento automático desativado pela preferência do sistema. Use &quot;Avançar etapa&quot; para percorrer cada fase sem animação contínua.
              </p>
            )}

            {/* Foco da câmera por zona */}
            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
                Aproximar câmera na zona
              </div>
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Foco da câmera por zona">
                {ZONE_BUTTONS.map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    aria-pressed={focus === btn.id}
                    onClick={() => focusZone(btn.id)}
                    className={
                      'rounded-full border border-border px-3 py-1.5 text-xs font-medium transition-colors ' +
                      (focus === btn.id
                        ? 'border-[#143f37] bg-[#143f37] text-white'
                        : 'bg-surface text-text-primary hover:bg-surface-secondary')
                    }
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-text-muted">
                Arraste para girar · role para aproximar · clique direto nas zonas do 3D.
              </p>
            </div>

            {/* Explicação sincronizada da etapa e zona ativa */}
            <div aria-live="polite" className="border-t border-border/50 pt-3.5 space-y-2.5">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
                  Etapa ativa · {activeStage.label}
                </span>
                <p className="mt-1 text-sm leading-relaxed text-text-primary">{activeStage.summary}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-text-secondary">
                  <strong className="text-text-primary">Causa e efeito:</strong> {activeStage.causeEffect}
                </p>
              </div>
              <div className="border-t border-border/40 pt-2.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
                  {zoneInfo.badge}
                </span>
                <h3 className="mt-0.5 text-sm font-bold text-text-primary">{zoneInfo.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                  <strong className="text-text-primary">Conceito ABC:</strong> {zoneInfo.abcRule}
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <div className="space-y-5 px-4 py-4 sm:px-6 sm:py-5">

        {/* 5. Auditoria prática de Inventário Rotativo & Acuracidade (estado único) */}
        <div className="border-t border-border/60 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-text-primary">
                Auditoria do Inventário Rotativo (Físico × Sistema)
              </h3>
              <p className="mt-0.5 text-xs text-text-secondary">
                Selecione um SKU para aproximar a zona correspondente na maquete 3D, compare o saldo físico com o sistema e corrija as divergências.
              </p>
            </div>
            <div className="rounded-2xl bg-surface-secondary px-4 py-2 text-right">
              <div className="text-[11px] text-text-muted">Acuracidade</div>
              <div
                data-testid="warehouse-accuracy"
                className="text-xl font-bold font-mono tabular-nums text-text-primary"
              >
                {accuracy.accuracyPct}%
              </div>
              <div className="text-[11px] text-text-muted">
                {accuracy.accurateCount}/{accuracy.totalCount} SKUs batendo
              </div>
            </div>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {INVENTORY_AUDIT_SKUS.map((sku) => {
              const adjusted = adjustedIds.includes(sku.id);
              const divergent = sku.systemQty !== sku.physicalQty && !adjusted;
              const isSelected = sku.id === selectedSku.id;
              return (
                <button
                  key={sku.id}
                  type="button"
                  onClick={() => handleSelectSku(sku.id)}
                  aria-pressed={isSelected}
                  className={
                    'flex flex-col items-start gap-1 rounded-2xl border p-3 text-left transition-colors ' +
                    (isSelected
                      ? 'border-[#143f37] bg-surface-secondary/90'
                      : 'border-border/60 bg-surface hover:bg-surface-secondary/40')
                  }
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-text-primary">
                      {sku.code} · {sku.name}
                    </span>
                    <span className="rounded-full bg-surface-secondary px-2 py-0.5 text-[11px] font-mono text-text-secondary">
                      Classe {sku.abcClass}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-text-secondary">
                    Sistema: {divergent ? sku.systemQty : sku.physicalQty} un · Físico: {sku.physicalQty} un
                  </div>
                  <div className="flex w-full items-center justify-between text-[11px]">
                    <span className="text-text-muted">{sku.cycleFrequency}</span>
                    <span className={divergent ? 'font-semibold text-amber-600 dark:text-amber-300' : 'font-semibold text-emerald-700 dark:text-emerald-300'}>
                      {divergent ? `Divergência (${sku.physicalQty - sku.systemQty} un)` : 'Conferido ✓'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Painel de inspeção do SKU selecionado */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/60 bg-surface-secondary/40 p-3.5">
            <div className="max-w-xl">
              <div className="text-xs font-semibold text-text-primary">
                Inspeção ativa: {selectedSku.code} · {selectedSku.name} ({selectedSku.valueShareNote})
              </div>
              <p className="mt-1 text-xs text-text-secondary">{selectedSku.rootCauseHint}</p>
            </div>
            {selectedSkuDivergent ? (
              <button
                type="button"
                onClick={() => handleAdjustDivergence(selectedSku.id)}
                className="rounded-full bg-[#143f37] px-4 py-2 text-xs font-semibold text-white"
              >
                Registrar ajuste ({selectedSku.physicalQty - selectedSku.systemQty} un)
              </button>
            ) : (
              <span className="rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                Saldo sincronizado com o físico ✓
              </span>
            )}
          </div>
        </div>

        {/* 6. Questão rápida final (verificação de compreensão) */}
        <div className="border-t border-border/60 pt-4">
          <h3 className="text-sm font-bold text-text-primary">Checagem rápida</h3>
          <p className="mt-1 text-sm text-text-secondary">{FINAL_CHECK_QUESTION.prompt}</p>
          <div className="mt-2.5 flex flex-col gap-2">
            {FINAL_CHECK_QUESTION.options.map((opt) => {
              const picked = selectedAnswerId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={picked}
                  onClick={() => setSelectedAnswerId(opt.id)}
                  className={
                    'rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors sm:text-sm ' +
                    (picked
                      ? opt.correct
                        ? 'border-emerald-600 bg-emerald-500/10 text-text-primary'
                        : 'border-amber-600 bg-amber-500/10 text-text-primary'
                      : 'border-border/60 bg-surface text-text-secondary hover:text-text-primary')
                  }
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          {chosenOption && (
            <p aria-live="polite" className="mt-2 text-xs font-medium text-text-primary">
              {chosenOption.feedback}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
