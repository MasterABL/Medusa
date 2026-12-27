'use client';

import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useFinance } from '@/context/FinanceContext';
import { openDockedAIChat, triggerReactiveHighlight } from '@/lib/aiPanelBus';
import { playFeedback } from '@/lib/audioFeedback';
import { AnimatedMoney, formatBrl } from './AnimatedMoney';

export function FinanceCategoryInsights() {
  const { intelligence, setActiveTab } = useFinance();
  const reduced = useReducedMotion();
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);

  if (!intelligence) return null;

  const activeCategory =
    intelligence.categories.find((c) => c.id === selectedCatId) || intelligence.categories[0] || null;

  // Build SVG Donut geometry (radius 54, circumference ~339.29)
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let cumulativePct = 0;
  const slices = intelligence.categories.slice(0, 7).map((cat) => {
    const startPct = cumulativePct;
    cumulativePct += cat.pct;
    const strokeDasharray = `${(cat.pct / 100) * circumference} ${circumference}`;
    const strokeDashoffset = -((startPct / 100) * circumference);
    return { ...cat, strokeDasharray, strokeDashoffset };
  });

  const handleAskAiPlan = () => {
    playFeedback('action');
    const topLines = intelligence.categories
      .slice(0, 5)
      .map((c) => `- ${c.label}: ${formatBrl(c.total)} (${c.pct}%, ${c.count} lançamentos)`)
      .join('\n');
    const subs = intelligence.subscriptions
      .slice(0, 4)
      .map((s) => `${s.merchant} (~${formatBrl(s.estimatedMonthly)}/mês)`)
      .join(', ');

    openDockedAIChat({
      prompt: `Analise meu raio-x real de gastos categorizados dos últimos 60 dias e monte um plano objetivo de corte para eu economizar pelo menos R$ 250/mês e zerar minhas dívidas em 2027:\n${topLines}\nJuros/Multas detectados: ${formatBrl(intelligence.interestAndFeesTotal)}\nAssinaturas recorrentes: ${subs || 'nenhuma'}`,
    });
  };

  return (
    <div className="space-y-5">
      {/* BLOCO PRINCIPAL: DONUT ANIMADO + BARRAS POR CATEGORIA */}
      <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm space-y-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-[15px] font-semibold text-text-primary flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-[#2E7D6A] dark:text-[#94DFC8]">donut_large</span>
            Raio-X de Gastos
          </h2>
          <motion.button
            type="button"
            whileTap={reduced ? undefined : { scale: 0.96 }}
            onClick={handleAskAiPlan}
            className="px-3.5 py-2 rounded-xl bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold flex items-center gap-1.5 shadow-subtle"
          >
            <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
            Pedir plano de corte à IA
          </motion.button>
        </div>

        {intelligence.categories.length === 0 ? (
          <p className="text-[12.5px] text-text-muted py-4">
            Sincronize suas contas no Open Finance ou lance variáveis para ver a distribuição por categoria.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6 items-center">
            {/* Gráfico Donut SVG animado a 60fps */}
            <div className="relative w-44 h-44 mx-auto flex items-center justify-center">
              <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  className="text-surface-secondary"
                  strokeWidth="16"
                />
                {slices.map((s, idx) => {
                  const isActive = activeCategory?.id === s.id;
                  return (
                    <motion.circle
                      key={s.id}
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={isActive ? 20 : 15}
                      strokeDasharray={s.strokeDasharray}
                      strokeDashoffset={s.strokeDashoffset}
                      strokeLinecap="butt"
                      initial={reduced ? false : { opacity: 0 }}
                      animate={{ opacity: isActive || !selectedCatId ? 1 : 0.45 }}
                      transition={{ duration: 0.35, delay: idx * 0.04 }}
                      onClick={() => {
                        playFeedback('press');
                        setSelectedCatId(s.id === selectedCatId ? null : s.id);
                      }}
                      className="cursor-pointer transition-all"
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                <span className="text-[10px] font-mono uppercase text-text-muted">
                  {activeCategory ? activeCategory.label.split(' ')[0] : 'Consumo real'}
                </span>
                <span className="text-[16px] font-bold font-mono text-text-primary mt-0.5">
                  <AnimatedMoney value={activeCategory ? activeCategory.total : intelligence.totalConsumed} />
                </span>
                {activeCategory && (
                  <span className="text-[10.5px] font-mono text-text-muted">{activeCategory.pct}%</span>
                )}
              </div>
            </div>

            {/* Barras clicáveis por categoria */}
            <div className="space-y-2.5">
              {intelligence.categories.map((cat, idx) => {
                const isSelected = activeCategory?.id === cat.id;
                return (
                  <motion.button
                    key={cat.id}
                    type="button"
                    whileTap={reduced ? undefined : { scale: 0.99 }}
                    onClick={() => {
                      playFeedback('press');
                      setSelectedCatId(cat.id);
                    }}
                    className={`w-full text-left p-2.5 rounded-xl border transition-colors ${
                      isSelected
                        ? 'bg-surface-secondary/75 border-medusa-primary/60'
                        : 'bg-surface-secondary/35 border-border/50 hover:border-border'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[12.5px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                        <span className="font-semibold text-text-primary truncate">{cat.label}</span>
                        <span className="text-[10.5px] font-mono text-text-muted shrink-0">({cat.count})</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 font-mono">
                        <span className="text-[11px] text-text-muted">{cat.pct}%</span>
                        <span className="font-bold text-text-primary">{formatBrl(cat.total)}</span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-surface mt-2 overflow-hidden">
                      <motion.div
                        initial={reduced ? false : { width: 0 }}
                        animate={{ width: `${Math.max(3, cat.pct)}%` }}
                        transition={{ duration: 0.5, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}

        {/* Maiores lançamentos da categoria selecionada */}
        {activeCategory && activeCategory.topItems.length > 0 && (
          <div className="pt-3 border-t border-border/50 space-y-2">
            <span className="text-[11.5px] font-semibold text-text-secondary">
              Maiores lançamentos em {activeCategory.label}:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {activeCategory.topItems.map((it, idx) => (
                <div
                  key={`${it.description}-${idx}`}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface-secondary/45 border border-border/50 text-[12px]"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-text-primary">{it.description}</div>
                    <div className="text-[10.5px] font-mono text-text-muted">
                      {it.date ? `${it.date.slice(8, 10)}/${it.date.slice(5, 7)}` : ''}
                    </div>
                  </div>
                  <span className="font-mono font-bold text-text-primary shrink-0">{formatBrl(it.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* CONSELHOS ACIONÁVEIS DA IA + DETECTOR DE ASSINATURAS RECORRENTES */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm space-y-3">
          <h3 className="text-[14.5px] font-semibold text-text-primary flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-[#9E6F32] dark:text-[#F2CFA0]">psychology</span>
            Diagnóstico &amp; Sugestões
          </h3>
          <div className="space-y-2.5">
            {intelligence.advices.map((adv) => {
              const tone =
                adv.severity === 'urgent'
                  ? 'border-[#F0A8B0]/40 bg-[#F0A8B0]/[0.08]'
                  : adv.severity === 'warning'
                    ? 'border-[#F2CFA0]/40 bg-[#F2CFA0]/[0.08]'
                    : 'border-[#94DFC8]/35 bg-[#94DFC8]/[0.07]';
              return (
                <div key={adv.id} className={`p-3.5 rounded-xl border space-y-1.5 ${tone}`}>
                  <div className="text-[13px] font-semibold text-text-primary">{adv.title}</div>
                  <p className="text-[12px] text-text-secondary leading-relaxed">{adv.detail}</p>
                  {adv.highlightTarget && (
                    <button
                      type="button"
                      onClick={() => {
                        playFeedback('action');
                        const targetTab =
                          adv.highlightTarget === 'finance-cards'
                            ? 'cartoes'
                            : adv.highlightTarget === 'finance-fixed' || adv.highlightTarget === 'finance-variables'
                              ? 'fluxo'
                              : adv.highlightTarget === 'finance-pluggy'
                                ? 'openfinance'
                                : 'visao';
                        setActiveTab(targetTab);
                        window.setTimeout(() => {
                          triggerReactiveHighlight(
                            adv.highlightTarget!,
                            adv.severity === 'urgent' ? 'urgent' : 'focus',
                            adv.title,
                          );
                        }, 120);
                      }}
                      className="text-[11px] font-semibold text-[#2E7D6A] dark:text-[#94DFC8] hover:underline pt-0.5"
                    >
                      Destacar bloco →
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm space-y-3">
          <h3 className="text-[14.5px] font-semibold text-text-primary flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-[#8B7AC9] dark:text-[#C6B7F5]">autorenew</span>
            Assinaturas Recorrentes
          </h3>
          {intelligence.subscriptions.length === 0 ? (
            <p className="text-[12px] text-text-muted">Nenhuma assinatura recorrente detectada ainda.</p>
          ) : (
            <div className="space-y-2">
              {intelligence.subscriptions.map((sub) => (
                <div
                  key={sub.merchant}
                  className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-surface-secondary/45 border border-border/50 text-[12px]"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-text-primary truncate">{sub.merchant}</div>
                    <div className="text-[10.5px] font-mono text-text-muted">
                      {sub.occurrences} ocorrência(s) · última {sub.lastDate.slice(8, 10)}/{sub.lastDate.slice(5, 7)}
                    </div>
                  </div>
                  <span className="font-mono font-bold text-text-primary shrink-0">
                    ~{formatBrl(sub.estimatedMonthly)}/mês
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
