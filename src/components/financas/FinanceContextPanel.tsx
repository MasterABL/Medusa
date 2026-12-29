'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useFinance } from '@/context/FinanceContext';
import { openDockedAIChat } from '@/lib/aiPanelBus';
import { playFeedback } from '@/lib/audioFeedback';
import { formatYmLabel, parseBrazilianMoney } from '@/lib/finance/engine';
import { formatBrl } from './AnimatedMoney';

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
    intelligence,
  } = useFinance();

  const reduced = useReducedMotion();
  // Auto-aberto se houver fatura sem caixa; usuário pode recolher/expandir quando quiser
  const [copilotManual, setCopilotManual] = useState<boolean | null>(null);
  const [simInput, setSimInput] = useState('');

  if (!loading && (!bundle || !equation)) {
    return <p role="status" className="text-[12px] text-text-muted">Dados financeiros indisponíveis.</p>;
  }
  if (loading || !bundle || !equation) {
    return (
      <div className="space-y-3 animate-pulse">
        <div className="h-14 rounded-xl bg-surface-secondary/70" />
        <div className="h-24 rounded-xl bg-surface-secondary/70" />
        <div className="h-24 rounded-xl bg-surface-secondary/70" />
      </div>
    );
  }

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

  const copilotOpen = copilotManual !== null ? copilotManual : uncoveredInvoiceIds.size > 0;

  // Mini-simulador "Posso gastar isso?"
  const parsedSim = parseBrazilianMoney(simInput);
  const simAmount = parsedSim !== null && parsedSim > 0 ? parsedSim : 0;
  const projectedBalance =
    simAmount > 0 ? Math.round((equation.saldoReal - simAmount) * 100) / 100 : null;

  // Última parcela agendada (unificado com o palco principal)
  const allOpenInvoices = bundle.invoices.filter((i) => i.status !== 'paga' && i.amount > 0);
  const lastScheduledInvoiceMonth =
    allOpenInvoices.length > 0 ? allOpenInvoices.map((i) => i.reference_month).sort().slice(-1)[0] : null;

  const transition = reduced ? { duration: 0.01 } : { duration: 0.22, ease: [0.16, 1, 0.3, 1] as const };

  return (
    <div className="space-y-4">
      {/* 1. MEDUSA AI CO-PILOT (AUTO-ABERTO QUANDO HÁ FATURA SEM CAIXA) */}
      <section
        aria-label="Medusa AI Co-pilot"
        className="rounded-2xl border border-[#9ACBF5]/30 bg-gradient-to-b from-surface-secondary/85 to-surface dark:from-[#121923] dark:to-[#0E131B] overflow-hidden shadow-subtle"
      >
        <button
          type="button"
          onClick={() => {
            playFeedback('press');
            setCopilotManual(!copilotOpen);
          }}
          className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left hover:bg-surface-secondary/50 transition-colors"
          aria-expanded={copilotOpen}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-[#9ACBF5]/15 border border-[#9ACBF5]/30 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[17px] text-[#3B74A6] dark:text-[#9ACBF5]">
                auto_awesome
              </span>
            </span>
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-text-primary leading-tight truncate">
                Medusa AI Co-pilot
              </div>
              <div className="text-[10.5px] text-[#3B74A6] dark:text-[#9ACBF5] truncate">
                {uncoveredInvoiceIds.size > 0
                  ? `${uncoveredInvoiceIds.size} ${uncoveredInvoiceIds.size === 1 ? 'fatura' : 'faturas'} sem caixa`
                  : `${copilotActions.length} ${copilotActions.length === 1 ? 'sugestão' : 'sugestões'}`}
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
                {copilotActions.map((act) => (
                  <div
                    key={act.id}
                    className={`p-3 rounded-xl border space-y-2 ${
                      act.severity === 'urgent'
                        ? 'bg-[#F0A8B0]/[0.08] border-[#F0A8B0]/30'
                        : 'bg-surface/80 dark:bg-[#151D29]/80 border-border/60 dark:border-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-[12px] font-semibold text-text-primary leading-snug">{act.title}</div>
                      <span
                        className={`material-symbols-outlined text-[16px] shrink-0 ${
                          act.severity === 'urgent'
                            ? 'text-[#B95C68] dark:text-[#F0A8B0]'
                            : act.severity === 'focus'
                              ? 'text-[#8B7AC9] dark:text-[#C6B7F5]'
                              : 'text-[#3B74A6] dark:text-[#9ACBF5]'
                        }`}
                      >
                        {act.icon}
                      </span>
                    </div>
                    <p className="text-[11px] text-text-secondary leading-snug">{act.detail}</p>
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
                          ? 'bg-[#9ACBF5] text-[#111B26] hover:bg-[#B2D7F8]'
                          : 'bg-surface-secondary dark:bg-white/[0.08] border border-border/70 dark:border-white/10 text-text-primary hover:border-[#94DFC8]'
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

      {/* 2. MINI-SIMULADOR RÁPIDO: "POSSO GASTAR ISSO?" (100% COMPLEMENTAR AO PALCO) */}
      <section
        aria-label="Simulador rápido de compra"
        className="rounded-2xl border border-border/70 bg-surface-secondary/45 p-3.5 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px] text-[#2E7D6A] dark:text-[#94DFC8]">
              calculate
            </span>
            <span className="text-[12px] font-semibold text-text-primary">Posso gastar isso?</span>
          </div>
          {simInput && (
            <button
              type="button"
              onClick={() => setSimInput('')}
              className="text-[10.5px] text-text-muted hover:text-text-primary"
            >
              Limpar
            </button>
          )}
        </div>

        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[11.5px] font-mono text-text-muted">
            R$
          </span>
          <input
            type="text"
            inputMode="decimal"
            value={simInput}
            onChange={(e) => setSimInput(e.target.value)}
            placeholder="0,00"
            aria-label="Valor da compra para simular"
            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-surface border border-border/70 focus:border-[#94DFC8] outline-none font-mono text-[12.5px] text-text-primary"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {[50, 150, 300].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => {
                playFeedback('press');
                setSimInput(String(v));
              }}
              className="flex-1 py-1 rounded-lg bg-surface border border-border/60 hover:border-[#94DFC8] text-[10.5px] font-mono text-text-secondary hover:text-text-primary transition-colors"
            >
              R$ {v}
            </button>
          ))}
        </div>

        {projectedBalance !== null ? (
          <div
            className={`p-2.5 rounded-xl border text-[11.5px] space-y-0.5 ${
              projectedBalance >= 0
                ? 'bg-[#94DFC8]/14 border-[#94DFC8]/40 text-[#2E7D6A] dark:text-[#94DFC8]'
                : 'bg-[#F0A8B0]/14 border-[#F0A8B0]/45 text-[#B95C68] dark:text-[#F0A8B0]'
            }`}
          >
            <div className="font-semibold">
              {projectedBalance >= 0
                ? `Cabe em ${formatYmLabel(selectedMonth)}`
                : equation.saldoReal < 0
                  ? `Aumenta o aperto em ${formatYmLabel(selectedMonth)}`
                  : `Estoura o mês (${formatYmLabel(selectedMonth)})`}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-text-primary">
              Saldo ficaria: <strong>{formatBrl(projectedBalance, true)}</strong>
            </div>
          </div>
        ) : (
          <p className="text-[10.5px] text-text-muted leading-snug">
            Simula na hora o impacto no saldo de {formatYmLabel(selectedMonth)} sem lançar nada.
          </p>
        )}
      </section>

      {/* 3. ALERTAS DE VENCIMENTO & JUROS */}
      <div className="space-y-2 pb-3 border-b border-border/60 text-[12px]">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-text-primary">
            Próximos vencimentos
          </span>
          <span className="text-[10px] font-mono text-text-muted">{radar.length}</span>
        </div>
        {radar.length === 0 ? (
          <p className="text-[11.5px] text-text-muted">Nenhum vencimento nos próximos 15 dias.</p>
        ) : (
          <div className="space-y-1.5 max-h-52 overflow-y-auto pr-0.5">
            {radar.slice(0, 6).map((item) => {
              const isUncovered =
                item.kind === 'invoice' && uncoveredInvoiceIds.has(item.id.replace(/^inv-/, ''));
              const absDays = Math.abs(item.daysUntilDue);
              const dueLabel =
                item.daysUntilDue < 0
                  ? `Atrasada há ${absDays} ${absDays === 1 ? 'dia' : 'dias'}`
                  : item.daysUntilDue === 0
                    ? 'Vence hoje'
                    : item.daysUntilDue === 1
                      ? 'Amanhã'
                      : `Em ${item.daysUntilDue} dias (${item.dueDate.slice(8, 10)}/${item.dueDate.slice(5, 7)})`;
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
                    isUncovered ? 'finance-due-soon' : 'border-border/60 hover:border-[#94DFC8]/60'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-text-primary">{item.title}</div>
                    <div
                      className={`text-[10px] font-mono ${
                        item.isUrgent || item.daysUntilDue < 0
                          ? 'text-[#B95C68] dark:text-[#F0A8B0] font-semibold'
                          : 'text-text-muted'
                      }`}
                    >
                      {dueLabel}
                    </div>
                  </div>
                  <span className="font-mono font-semibold text-text-primary shrink-0">{formatBrl(item.amount)}</span>
                </button>
              );
            })}
          </div>
        )}

        {intelligence && intelligence.interestAndFeesTotal >= 15 && (
          <button
            type="button"
            onClick={() => setActiveTab('insights')}
            className="w-full mt-1 px-2.5 py-2 rounded-xl bg-[#F0A8B0]/12 border border-[#F0A8B0]/35 text-[11px] font-medium text-[#B95C68] dark:text-[#F0A8B0] flex items-center justify-between gap-2 hover:bg-[#F0A8B0]/18 transition-colors"
          >
            <span>Juros e multas detectados</span>
            <strong className="font-mono">{formatBrl(intelligence.interestAndFeesTotal)} →</strong>
          </button>
        )}
      </div>

      {/* 4. PLANO ZERAR DÍVIDAS 2027 (UNIFICADO COM O PALCO) */}
      {projection2027 && (
        <div className="space-y-1.5 text-[11.5px]">
          <span className="text-[11px] font-semibold text-text-primary block">Plano Zerar Dívidas 2027</span>
          {lastScheduledInvoiceMonth && (
            <div className="flex items-center justify-between text-text-secondary">
              <span>Última parcela agendada</span>
              <strong className="font-mono text-text-primary">{formatYmLabel(lastScheduledInvoiceMonth)}</strong>
            </div>
          )}
          <div className="text-text-secondary leading-snug">
            Previsão com seu aporte ({formatBrl(projection2027.monthlyCommitment)}/mês):{' '}
            <strong className="text-[#2E7D6A] dark:text-[#94DFC8]">
              {projection2027.totalDebtLoad <= 0
                ? 'zerado ✓'
                : projection2027.estimatedZeroMonth
                  ? `zera em ${formatYmLabel(projection2027.estimatedZeroMonth)}`
                  : 'defina aporte mensal'}
            </strong>
          </div>
        </div>
      )}
    </div>
  );
}
