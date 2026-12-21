'use client';

import React, { useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';
import { FinanceRealDecisionsPanel } from './FinanceRealDecisionsPanel';
import { getFinanceStrategyAdvice } from '@/lib/medusaIntelligence';

type FinanceSubView = 'resumo' | 'faturas' | 'fixos';

const REAL_INVOICES = [
  {
    card: 'PicPay',
    dueDay: 'Dia 25 (paga dia 30)',
    months: [
      { m: 'Jan', v: 309.0 },
      { m: 'Fev', v: 309.0 },
      { m: 'Mar', v: 309.0 },
      { m: 'Abr', v: 309.0 },
      { m: 'Mai', v: 0 },
    ],
  },
  {
    card: 'Nubank',
    dueDay: 'Fatura mensal',
    months: [
      { m: 'Jan', v: 547.86 },
      { m: 'Fev', v: 332.67 },
      { m: 'Mar', v: 133.65 },
      { m: 'Abr', v: 36.8 },
      { m: 'Mai', v: 36.8 },
    ],
  },
  {
    card: 'Banco Inter',
    dueDay: 'Fatura mensal',
    months: [
      { m: 'Jan', v: 750.8 },
      { m: 'Fev', v: 401.05 },
      { m: 'Mar', v: 306.34 },
      { m: 'Abr', v: 0 },
      { m: 'Mai', v: 0 },
    ],
  },
];

const REAL_FIXED_BILLS = [
  { id: 'fix-facul', title: 'Faculdade (ADM)', amount: 270, due: 'Todo dia 10', status: 'essencial' },
  { id: 'fix-aluguel', title: 'Aluguel', amount: 150, due: 'Final do mês', status: 'essencial' },
  { id: 'fix-net', title: 'Internet', amount: 70, due: 'Todo dia 15', status: 'essencial' },
  { id: 'fix-assin', title: 'Assinaturas', amount: 100, due: 'Mensal', status: 'revisar' },
  { id: 'fix-acad', title: 'Smart Fit (Academia)', amount: 150, due: 'Cancelar amanhã (21/12)', status: 'cortar' },
  { id: 'fix-cab', title: 'Cabeleireiro', amount: null, due: 'Variável', status: 'variavel' },
];

function brl(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function FinanceContainer() {
  const [subView, setSubView] = useState<FinanceSubView>('resumo');

  const monthlyTotals = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai'].map((label, idx) => ({
    month: label,
    total: REAL_INVOICES.reduce((acc, c) => acc + c.months[idx].v, 0),
  }));

  const janCardsTotal = monthlyTotals[0].total; // 1.607,66
  const essentialFixedTotal = 270 + 150 + 70; // 490
  const allFixedWithoutGym = 270 + 150 + 70 + 100; // 590
  const strategy = getFinanceStrategyAdvice();

  return (
    <main
      id="financas-main"
      className="w-full pb-20 px-4 sm:px-8 max-w-5xl mx-auto flex flex-col gap-6 pt-6 flex-1"
      aria-label="Finanças reais"
    >
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
            Finanças
          </h1>
          <p className="text-[12px] text-text-muted mt-0.5">
            Plano 2027: zerar faturas e dívidas, ficando só com o essencial · Renda cai dias 15 e 30
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-2xl bg-surface border border-border/70 shadow-subtle w-fit">
          {[
            { id: 'resumo', label: 'Resumo' },
            { id: 'faturas', label: 'Faturas (Jan–Mai)' },
            { id: 'fixos', label: 'Contas Fixas' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                playFeedback('press');
                setSubView(t.id as FinanceSubView);
              }}
              className={`px-3 py-1.5 rounded-xl text-[12px] font-medium transition-colors duration-75 ${
                subView === t.id
                  ? 'bg-surface-elevated text-text-primary font-semibold shadow-subtle border border-border/60'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {subView === 'resumo' && (
        <div className="flex flex-col gap-6">
          {/* 4 Cards Reais */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-2xl bg-surface border border-border/70 shadow-calm space-y-1">
              <span className="text-[11px] font-mono text-text-muted uppercase">Em conta agora</span>
              <div className="text-2xl font-bold font-mono text-text-primary tabular-nums">
                {brl(282.76)}
              </div>
              <div className="text-[11.5px] text-text-secondary">
                Salário mínimo (dias 15 e 30)
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-surface border border-medusa-alert/40 shadow-calm space-y-1">
              <span className="text-[11px] font-mono text-text-muted uppercase">Cartões Janeiro</span>
              <div className="text-2xl font-bold font-mono text-medusa-alert tabular-nums">
                {brl(janCardsTotal)}
              </div>
              <div className="text-[11.5px] text-text-secondary">
                PicPay + Nubank + Inter
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-surface border border-border/70 shadow-calm space-y-1">
              <span className="text-[11px] font-mono text-text-muted uppercase">Fixos essenciais</span>
              <div className="text-2xl font-bold font-mono text-text-primary tabular-nums">
                {brl(allFixedWithoutGym)}
              </div>
              <div className="text-[11.5px] text-text-secondary">
                {brl(essentialFixedTotal)} base + {brl(100)} assinaturas (sem Smart Fit)
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-surface border border-medusa-primary/45 shadow-calm space-y-1">
              <span className="text-[11px] font-mono text-text-muted uppercase">Dívida Pai + Óculos</span>
              <div className="text-2xl font-bold font-mono text-text-primary tabular-nums">
                {brl(292)}
              </div>
              <div className="text-[11.5px] text-text-secondary">
                + óculos (R$ 600–800) na queda das faturas
              </div>
            </div>
          </div>

          {/* O que o Medusa calcula e recomenda com seus dados reais */}
          <section className="bg-surface rounded-2xl p-5 border border-medusa-primary/45 shadow-calm space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-[15px] font-semibold text-text-primary">
                Plano de ação automático para zerar dívidas em 2027
              </h2>
              <span className="text-[11.5px] font-mono text-medusa-alert font-semibold">
                Saída total prevista Jan: {brl(strategy.janTotalOutflow)}
              </span>
            </div>
            <ul className="space-y-1.5 text-[12.5px] text-text-secondary">
              {strategy.steps.map((step) => (
                <li key={step} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ul>
          </section>

          {/* Curva de Queda das Faturas até Maio */}
          <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-[15px] font-semibold text-text-primary">
                  Desafogo progressivo das faturas (Jan → Mai)
                </h2>
                <p className="text-[12px] text-text-muted">
                  Em maio os cartões caem de {brl(janCardsTotal)} para {brl(36.8)} — foco em não parcelar nada novo.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2.5">
              {monthlyTotals.map((m) => {
                const pct = Math.min(100, Math.round((m.total / janCardsTotal) * 100));
                return (
                  <div
                    key={m.month}
                    className="p-3 rounded-xl bg-surface-secondary/50 border border-border/60 flex flex-col justify-between gap-2"
                  >
                    <span className="text-[11px] font-mono text-text-muted">{m.month}</span>
                    <div className="text-[13px] sm:text-[14px] font-bold font-mono text-text-primary tabular-nums">
                      {brl(m.total)}
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-surface overflow-hidden">
                      <div
                        className="h-full bg-medusa-primary rounded-full"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <FinanceRealDecisionsPanel />
        </div>
      )}

      {subView === 'faturas' && (
        <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-4">
          <h2 className="text-[15px] font-semibold text-text-primary">
            Faturas reais por cartão (PicPay, Nubank e Inter)
          </h2>
          <div className="space-y-3">
            {REAL_INVOICES.map((c) => (
              <div
                key={c.card}
                className="p-4 rounded-2xl bg-surface-secondary/50 border border-border/60 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-[14px] font-bold text-text-primary">{c.card}</span>
                  <span className="text-[11.5px] font-mono text-text-muted">{c.dueDay}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {c.months.map((m) => (
                    <div
                      key={m.m}
                      className="p-2.5 rounded-xl bg-surface border border-border/60 text-center"
                    >
                      <div className="text-[10.5px] font-mono text-text-muted">{m.m}</div>
                      <div className="text-[13px] font-bold font-mono text-text-primary tabular-nums mt-0.5">
                        {m.v > 0 ? brl(m.v) : 'Zerada'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {subView === 'fixos' && (
        <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-4">
          <h2 className="text-[15px] font-semibold text-text-primary">
            Contas fixas e prioridades
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {REAL_FIXED_BILLS.map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-xl bg-surface-secondary/50 border border-border/60 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-[13.5px] font-semibold text-text-primary">{b.title}</div>
                  <div className="text-[11.5px] text-text-muted">{b.due}</div>
                </div>
                <div className="text-right">
                  <div className="text-[14px] font-bold font-mono text-text-primary tabular-nums">
                    {b.amount !== null ? brl(b.amount) : 'Variável'}
                  </div>
                  <span className="text-[10.5px] font-mono text-text-muted uppercase">
                    {b.status === 'cortar' ? 'Cancelar amanhã' : b.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
