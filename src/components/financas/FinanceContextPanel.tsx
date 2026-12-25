'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useFinance } from '@/context/FinanceContext';
import { openDockedAIChat } from '@/lib/aiPanelBus';
import { playFeedback } from '@/lib/audioFeedback';
import { formatYmLabel } from '@/lib/finance/engine';
import { AnimatedMoney, formatBrl } from './AnimatedMoney';

export function FinanceContextPanel() {
  const {
    bundle,
    loading,
    equation,
    cashflow,
    radar,
    projection2027,
    selectedMonth,
    setActiveTab,
    agendaSyncedCount,
    intelligence,
  } = useFinance();

  const reduced = useReducedMotion();
  // Expansível e recolhível no painel lateral para não ocupar espaço quando o usuário não quiser
  const [copilotOpen, setCopilotOpen] = useState(false);

  if (loading || !bundle || !equation) {
    return (
      <div className="space-y-3 animate-pulse">
        <div className="h-14 rounded-xl bg-surface-secondary/70" />
        <div className="h-20 rounded-xl bg-surface-secondary/70" />
        <div className="h-24 rounded-xl bg-surface-secondary/70" />
      </div>
    );
  }

  const activeDebts = bundle.debts.filter((d) => !d.is_paid_off);
  const oculosGoal = bundle.goals.find((g) => g.slug === 'meta-oculos') || bundle.goals[0];
  const copilotActions = cashflow?.copilotActions || [];

  // Identifica faturas descobertas no mês para destacar de forma honesta
  const availableForInvoices = Math.max(
    0,
    Math.round((equation.entradas - equation.fixos - equation.variaveis - equation.parcelaDivida) * 100) / 100,
  );
  const uncoveredInvoiceIds = new Set<string>();
  let running = 0;
  for (const inv of bundle.invoices
    .filter((i) => i.reference_month === selectedMonth && i.status !== 'paga' && i.amount > 0)
    .sort((a, b) => (a.due_date || '').localeCompare(b.due_date || ''))) {
    running = Math.round((running + inv.amount) * 100) / 100;
    if (running > availableForInvoices) uncoveredInvoiceIds.add(inv.id);
  }

  const transition = reduced ? { duration: 0.01 } : { duration: 0.22, ease: [0.16, 1, 0.3, 1] as const };

  return (
    <div className="space-y-4">
      {/* 1. MEDUSA AI CO-PILOT (EXPANSÍVEL / RECOLHÍVEL NO PAINEL LATERAL) */}
      <section
        aria-label="Medusa AI Co-pilot"
        className="rounded-2xl border border-medusa-primary/35 dark:border-[#38BDF8]/30 bg-gradient-to-b from-surface-secondary/85 to-surface dark:from-[#101829] dark:to-[#0B101B] overflow-hidden shadow-subtle"
      >
        <button
          type="button"
          onClick={() => {
            playFeedback('press');
            setCopilotOpen((v) => !v);
          }}
          className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left hover:bg-surface-secondary/50 transition-colors"
          aria-expanded={copilotOpen}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-medusa-primary/15 dark:bg-[#38BDF8]/15 border border-medusa-primary/35 dark:border-[#38BDF8]/35 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[17px] text-medusa-primary dark:text-[#38BDF8]">
                auto_awesome
              </span>
            </span>
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-text-primary leading-tight truncate">
                Medusa AI Co-pilot
              </div>
              <div className="text-[10.5px] text-medusa-primary dark:text-[#38BDF8] truncate">
                {uncoveredInvoiceIds.size > 0
                  ? `${uncoveredInvoiceIds.size} fatura sem caixa · ${copilotActions.length} ações`
                  : `Otimização em tempo real · ${copilotActions.length} ações`}
              </div>
            </div>
          </div>

          <span
            className={`material-symbols-outlined text-[18px] text-text-muted transition-transform duration-200 ${
              copilotOpen ? 'rotate-180' : ''
            }`}
          >
            expand_more
          </span>
        </button>

        <AnimatePresence initial={false}>
          {copilotOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={transition}
              className="overflow-hidden border-t border-border/50 dark:border-white/10"
            >
              <div className="p-3 space-y-2.5">
                <p className="text-[11.5px] text-text-secondary leading-snug">
                  {uncoveredInvoiceIds.size > 0 ? (
                    <>
                      Detectamos{' '}
                      <strong className="text-rose-500 dark:text-rose-300">
                        {uncoveredInvoiceIds.size} fatura aberta sem cobertura
                      </strong>{' '}
                      em {formatYmLabel(selectedMonth)}. Aplique ações com 1 clique:
                    </>
                  ) : (
                    <>
                      Fluxo de {formatYmLabel(selectedMonth)} monitorado em tempo real. Atalhos inteligentes:
                    </>
                  )}
                </p>

                {copilotActions.map((act) => (
                  <div
                    key={act.id}
                    className={`p-3 rounded-xl border space-y-2 ${
                      act.severity === 'urgent'
                        ? 'bg-rose-500/[0.06] border-rose-500/35'
                        : 'bg-surface/80 dark:bg-[#141D2F]/80 border-border/60 dark:border-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-[12px] font-semibold text-text-primary leading-snug">{act.title}</div>
                      <span
                        className={`material-symbols-outlined text-[16px] shrink-0 ${
                          act.severity === 'urgent'
                            ? 'text-rose-400'
                            : act.severity === 'focus'
                              ? 'text-violet-400'
                              : 'text-[#38BDF8]'
                        }`}
                      >
                        {act.icon}
                      </span>
                    </div>
                    <p className="text-[11px] text-text-secondary leading-snug">{act.detail}</p>
                    <p className="text-[10px] font-mono text-text-muted leading-tight">Por quê: {act.because}</p>
                    <motion.button
                      type="button"
                      whileTap={reduced ? undefined : { scale: 0.97 }}
                      onClick={() => {
                        playFeedback('action');
                        if (act.actionKind === 'open_tab' && act.targetTab) {
                          setActiveTab(act.targetTab);
                        } else if (act.aiPrompt) {
                          openDockedAIChat({ prompt: act.aiPrompt });
                        }
                      }}
                      className={`w-full py-1.5 px-3 rounded-lg text-[11.5px] font-semibold transition-colors ${
                        act.severity === 'urgent'
                          ? 'bg-[#38BDF8] text-[#09101D] hover:bg-[#56CCF9]'
                          : 'bg-surface-secondary dark:bg-white/[0.08] border border-border/70 dark:border-white/10 text-text-primary hover:border-medusa-primary'
                      }`}
                    >
                      {act.ctaLabel}
                    </motion.button>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 2. SALDO REAL & RESUMO DO MÊS */}
      <div className="space-y-1 pb-3 border-b border-border/60">
        <span className="text-[11px] font-semibold text-text-primary">
          Saldo Real · {formatYmLabel(selectedMonth)}
        </span>
        <div
          className={`text-xl font-bold font-mono tabular-nums ${
            equation.isNegative ? 'text-rose-500 dark:text-rose-400' : 'text-emerald-600 dark:text-[#34D399]'
          }`}
        >
          <AnimatedMoney value={equation.saldoReal} showSign />
        </div>
        <div className="text-[11px] text-text-muted">
          Entradas: <strong className="font-mono text-text-primary">{formatBrl(equation.entradas)}</strong>
          {equation.balanceAppliedThisMonth && (
            <> · Virada {formatBrl(equation.saldoInicial)}</>
          )}
        </div>
        {equation.vaAmount > 0 && (
          <div className="text-[10.5px] font-mono text-text-muted">
            VA {formatBrl(equation.vaAmount)} {equation.vaPassThroughMother ? '→ Mãe (repasse)' : '· livre'}
          </div>
        )}
        {agendaSyncedCount > 0 && (
          <div className="text-[10.5px] font-mono text-medusa-primary">
            ✓ {agendaSyncedCount} vencimento(s) na Agenda
          </div>
        )}
      </div>

      {/* 3. COMPOSIÇÃO CLICÁVEL (ATALHOS DIRETOS PARA AS ABAS) */}
      <div className="space-y-1.5 pb-3 border-b border-border/60 text-[12px]">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-text-primary">Composição do mês</span>
          <button
            type="button"
            onClick={() => setActiveTab('fluxo')}
            className="text-[10.5px] text-medusa-primary hover:underline font-medium"
          >
            + Lançar
          </button>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab('fluxo')}
          className="w-full flex justify-between text-text-secondary hover:text-text-primary transition-colors"
        >
          <span>Fixos ativos</span>
          <span className="font-mono text-text-primary">{formatBrl(equation.fixos)}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('fluxo')}
          className="w-full flex justify-between text-text-secondary hover:text-text-primary transition-colors"
        >
          <span>Variáveis</span>
          <span className="font-mono text-text-primary">{formatBrl(equation.variaveis)}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('cartoes')}
          className="w-full flex justify-between text-text-secondary hover:text-text-primary transition-colors"
        >
          <span>Faturas abertas</span>
          <span className="font-mono text-medusa-alert font-semibold">{formatBrl(equation.faturas)}</span>
        </button>
        <div className="flex justify-between text-text-secondary">
          <span>Parcelas dívidas</span>
          <span className="font-mono text-text-primary">{formatBrl(equation.parcelaDivida)}</span>
        </div>
      </div>

      {/* 4. RADAR DE VENCIMENTOS (PRÓXIMOS 15 DIAS · SEMPRE VISÍVEL NA LATERAL) */}
      <div className="space-y-2 pb-3 border-b border-border/60 text-[12px]">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-text-primary">
            Radar de vencimentos (15d)
          </span>
          <span className="text-[10px] font-mono text-text-muted">{radar.length} item(ns)</span>
        </div>
        {radar.length === 0 ? (
          <p className="text-[11.5px] text-text-muted">Nenhum vencimento nos próximos 15 dias.</p>
        ) : (
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
            {radar.slice(0, 6).map((item) => {
              const isUncovered =
                item.kind === 'invoice' && uncoveredInvoiceIds.has(item.id.replace(/^inv-/, ''));
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setActiveTab(
                      item.targetSection === 'cartoes'
                        ? 'cartoes'
                        : item.targetSection === 'fixos' || item.targetSection === 'variaveis'
                          ? 'fluxo'
                          : 'visao',
                    )
                  }
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-surface-secondary/60 border text-[11.5px] text-left transition-colors ${
                    isUncovered ? 'finance-due-soon' : 'border-border/60 hover:border-medusa-primary/60'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-text-primary">{item.title}</div>
                    <div className={`text-[10px] font-mono ${item.isUrgent ? 'text-rose-500' : 'text-text-muted'}`}>
                      {item.daysUntilDue === 0
                        ? 'Vence hoje'
                        : item.daysUntilDue === 1
                          ? 'Amanhã'
                          : `Em ${item.daysUntilDue}d (${item.dueDate.slice(8, 10)}/${item.dueDate.slice(5, 7)})`}
                    </div>
                  </div>
                  <span className="font-mono font-semibold text-text-primary shrink-0">{formatBrl(item.amount)}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. METAS, DÍVIDAS & OPEN FINANCE */}
      <div className="space-y-2 text-[12px]">
        <span className="text-[11px] font-semibold text-text-primary block">Longo prazo &amp; Open Finance</span>
        {activeDebts.map((d) => (
          <div key={d.id} className="space-y-0.5">
            <div className="flex justify-between text-text-secondary">
              <span className="truncate">{d.name}</span>
              <span className="font-mono text-text-primary shrink-0">
                {d.paid_installments}/{d.total_installments} · {formatBrl(d.total_amount)}
              </span>
            </div>
            {cashflow?.debtCountdownText && (
              <p className="text-[10px] text-text-muted">{cashflow.debtCountdownText}</p>
            )}
          </div>
        ))}
        {oculosGoal && (
          <div className="space-y-1">
            <div className="flex justify-between text-text-secondary">
              <span>{oculosGoal.name}</span>
              <span className="font-mono text-text-primary">
                {formatBrl(oculosGoal.current_amount)} / {formatBrl(oculosGoal.target_amount)}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-surface-secondary overflow-hidden">
              <div
                className="h-full bg-[#34D399] rounded-full"
                style={{
                  width: `${oculosGoal.target_amount > 0 ? Math.min(100, Math.round((oculosGoal.current_amount / oculosGoal.target_amount) * 100)) : 0}%`,
                }}
              />
            </div>
            {cashflow?.goalOculosProjectionText && (
              <p className="text-[10px] text-text-muted">{cashflow.goalOculosProjectionText}</p>
            )}
          </div>
        )}
        {projection2027 && (
          <div className="text-[11px] text-text-muted pt-1">
            Plano 2027:{' '}
            <strong className="text-text-primary">
              {projection2027.estimatedZeroMonth
                ? `zera em ${formatYmLabel(projection2027.estimatedZeroMonth)}`
                : 'defina aporte mensal'}
            </strong>
          </div>
        )}
        {intelligence && intelligence.interestAndFeesTotal >= 15 && (
          <button
            type="button"
            onClick={() => setActiveTab('insights')}
            className="text-[10.5px] font-mono text-rose-500 hover:underline text-left"
          >
            ⚠ Juros no Raio-X: {formatBrl(intelligence.interestAndFeesTotal)} →
          </button>
        )}
      </div>
    </div>
  );
}
