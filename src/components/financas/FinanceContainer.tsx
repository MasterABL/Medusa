'use client';

import React, { useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';
import { FinanceRealDecisionsPanel } from './FinanceRealDecisionsPanel';
import { useMedusaLiveProfile } from '@/context/MedusaLiveProfileContext';

type FinanceSubView = 'resumo' | 'faturas' | 'fixos';

function brl(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function FinanceContainer() {
  const [subView, setSubView] = useState<FinanceSubView>('resumo');
  const {
    profile,
    janCardsOpen,
    activeFixedTotal,
    smartFitActive,
    cloudSynced,
    updateProfile,
    toggleInvoicePaid,
    toggleFixedActive,
  } = useMedusaLiveProfile();

  const [editingSaldo, setEditingSaldo] = useState(false);
  const [saldoDraft, setSaldoDraft] = useState('');

  const monthlyTotals = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai'].map((label, idx) => ({
    month: label,
    total: profile.faturas.reduce((acc, c) => {
      const m = c.months[idx];
      return acc + (m && !m.paid ? m.v : 0);
    }, 0),
  }));

  const maxCardTotal = Math.max(1, ...monthlyTotals.map((m) => m.total));
  const janTotalOutflow = janCardsOpen + activeFixedTotal;

  const liveSteps = [
    `1) Dia 30/12 (salário): pagar PicPay (R$ 309,00) + separar Aluguel (R$ 150,00).`,
    smartFitActive
      ? `2) Cancelar Smart Fit (R$ 150,00/mês) — clique em "Contas Fixas" quando concluir para atualizar todo o site.`
      : `2) Smart Fit já marcada como cancelada (R$ 150,00/mês economizados!).`,
    `3) Dia 10/01: pagar Faculdade (R$ 270,00) para liberar as matérias do 3º semestre de ADM.`,
    `4) Saída prevista em Janeiro: ${brl(janTotalOutflow)} (em Maio os cartões caem para ${brl(monthlyTotals[4].total)}).`,
    profile.dividaPaiPaid
      ? `5) Dívida com seu pai quitada ✓${profile.oculosBought ? ' · Óculos comprados ✓' : ` · Próximo foco: óculos (R$ ${profile.oculosMin}–${profile.oculosMax}).`}`
      : `5) Na folga de Março–Maio, quitar os ${brl(profile.dividaPai)} com seu pai${profile.oculosBought ? '' : ` e comprar os óculos (R$ ${profile.oculosMin}–${profile.oculosMax})`}.`,
  ];

  return (
    <main
      id="financas-main"
      className="w-full pb-20 px-4 sm:px-8 max-w-5xl mx-auto flex flex-col gap-6 pt-6 flex-1"
      aria-label="Finanças reais"
    >
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
              Finanças
            </h1>
            {cloudSynced && (
              <span className="text-[10.5px] font-mono px-2 py-0.5 rounded-full bg-medusa-primary/15 text-[#2A7A73] dark:text-medusa-primary">
                D1 ao vivo
              </span>
            )}
          </div>
          <p className="text-[12px] text-text-muted mt-0.5">
            Qualquer alteração aqui recalcula Hoje, Faturas e os Mascotes automaticamente.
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* Saldo editável */}
            <div className="p-4 rounded-2xl bg-surface border border-border/70 shadow-calm space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-text-muted uppercase">Em conta agora</span>
                <button
                  type="button"
                  onClick={() => {
                    setSaldoDraft(String(profile.saldoAtual));
                    setEditingSaldo((v) => !v);
                  }}
                  className="text-[11px] text-medusa-primary hover:underline"
                >
                  {editingSaldo ? 'Fechar' : 'Editar'}
                </button>
              </div>
              {editingSaldo ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const n = Number(saldoDraft.replace(',', '.'));
                    if (!Number.isNaN(n) && n >= 0) {
                      updateProfile((p) => ({ ...p, saldoAtual: n }));
                      playFeedback('success');
                    }
                    setEditingSaldo(false);
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="number"
                    step="0.01"
                    value={saldoDraft}
                    onChange={(e) => setSaldoDraft(e.target.value)}
                    className="w-28 px-2 py-1 rounded-lg bg-surface-secondary border border-border/70 text-[13px] text-text-primary"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1 rounded-lg bg-medusa-primary text-[#1C2420] text-[11.5px] font-semibold"
                  >
                    OK
                  </button>
                </form>
              ) : (
                <div className="text-2xl font-bold font-mono text-text-primary tabular-nums">
                  {brl(profile.saldoAtual)}
                </div>
              )}
              <div className="text-[11.5px] text-text-secondary">Salário mínimo (dias 15 e 30)</div>
            </div>

            <div className="p-4 rounded-2xl bg-surface border border-medusa-alert/40 shadow-calm space-y-1">
              <span className="text-[11px] font-mono text-text-muted uppercase">Cartões Janeiro</span>
              <div className="text-2xl font-bold font-mono text-medusa-alert tabular-nums">
                {brl(janCardsOpen)}
              </div>
              <div className="text-[11.5px] text-text-secondary">Em aberto · PicPay, Nubank, Inter</div>
            </div>

            <div className="p-4 rounded-2xl bg-surface border border-border/70 shadow-calm space-y-1">
              <span className="text-[11px] font-mono text-text-muted uppercase">Fixos ativos</span>
              <div className="text-2xl font-bold font-mono text-text-primary tabular-nums">
                {brl(activeFixedTotal)}
              </div>
              <div className="text-[11.5px] text-text-secondary">
                {smartFitActive ? 'Inclui Smart Fit (R$ 150)' : 'Sem Smart Fit (cancelada)'}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-surface border border-medusa-primary/45 shadow-calm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-text-muted uppercase">Dívida Pai + Óculos</span>
                <button
                  type="button"
                  onClick={() => {
                    playFeedback('action');
                    updateProfile((p) => ({ ...p, dividaPaiPaid: !p.dividaPaiPaid }));
                  }}
                  className="text-[11px] text-medusa-primary hover:underline"
                >
                  {profile.dividaPaiPaid ? 'Reabrir' : 'Quitar pai'}
                </button>
              </div>
              <div className={`text-2xl font-bold font-mono tabular-nums ${profile.dividaPaiPaid ? 'line-through text-text-muted' : 'text-text-primary'}`}>
                {brl(profile.dividaPai)}
              </div>
              <button
                type="button"
                onClick={() => {
                  playFeedback('action');
                  updateProfile((p) => ({ ...p, oculosBought: !p.oculosBought }));
                }}
                className="text-[11.5px] text-text-secondary hover:text-text-primary text-left"
              >
                {profile.oculosBought
                  ? '✓ Óculos comprados'
                  : `+ óculos (R$ ${profile.oculosMin}–${profile.oculosMax}) · marcar comprado`}
              </button>
            </div>
          </div>

          <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-[15px] font-semibold text-text-primary">
                  Desafogo progressivo das faturas (Jan → Mai)
                </h2>
                <p className="text-[12px] text-text-muted">
                  Em maio os cartões em aberto caem para {brl(monthlyTotals[4].total)}.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2.5">
              {monthlyTotals.map((m) => {
                const pct = Math.min(100, Math.round((m.total / maxCardTotal) * 100));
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
                      <div className="h-full bg-medusa-primary rounded-full" style={{ width: `${Math.max(4, pct)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="bg-surface rounded-2xl p-5 border border-medusa-primary/45 shadow-calm space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-[15px] font-semibold text-text-primary">
                Plano automático para zerar dívidas em 2027
              </h2>
              <span className="text-[11.5px] font-mono text-medusa-alert font-semibold">
                Saída prevista Jan: {brl(janTotalOutflow)}
              </span>
            </div>
            <ul className="space-y-1.5 text-[12.5px] text-text-secondary">
              {liveSteps.map((step) => (
                <li key={step} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ul>
          </section>

          <FinanceRealDecisionsPanel />
        </div>
      )}

      {subView === 'faturas' && (
        <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-[15px] font-semibold text-text-primary">
              Faturas reais por cartão (clique no mês para marcar como paga)
            </h2>
          </div>
          <div className="space-y-3">
            {profile.faturas.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-2xl bg-surface-secondary/50 border border-border/60 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-[14px] font-bold text-text-primary">{c.card}</span>
                  <span className="text-[11.5px] font-mono text-text-muted">{c.dueDay}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {c.months.map((m) => (
                    <button
                      key={m.m}
                      type="button"
                      onClick={() => {
                        playFeedback(m.paid ? 'press' : 'success');
                        toggleInvoicePaid(c.id, m.m);
                      }}
                      className={`p-2.5 rounded-xl border text-center transition-colors ${
                        m.paid
                          ? 'bg-medusa-support/15 border-medusa-support/50 opacity-75'
                          : 'bg-surface border-border/60 hover:border-medusa-primary'
                      }`}
                    >
                      <div className="text-[10.5px] font-mono text-text-muted flex items-center justify-center gap-1">
                        <span>{m.m}</span>
                        {m.paid && <span>✓</span>}
                      </div>
                      <div className={`text-[13px] font-bold font-mono tabular-nums mt-0.5 ${m.paid ? 'line-through text-text-muted' : 'text-text-primary'}`}>
                        {m.v > 0 ? brl(m.v) : 'Zerada'}
                      </div>
                    </button>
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
            Contas fixas (ative ou cancele para recalcular o orçamento)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {profile.fixos.map((b) => (
              <div
                key={b.id}
                className={`p-4 rounded-xl border flex items-center justify-between gap-3 transition-opacity ${
                  b.active
                    ? 'bg-surface-secondary/50 border-border/60'
                    : 'bg-surface-secondary/25 border-border/40 opacity-60'
                }`}
              >
                <div>
                  <div className={`text-[13.5px] font-semibold ${b.active ? 'text-text-primary' : 'line-through text-text-muted'}`}>
                    {b.title}
                  </div>
                  <div className="text-[11.5px] text-text-muted">{b.due}</div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-[14px] font-bold font-mono text-text-primary tabular-nums">
                      {b.amount !== null ? brl(b.amount) : 'Variável'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playFeedback('action');
                      toggleFixedActive(b.id);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                      b.active
                        ? 'bg-surface border-border/70 text-text-secondary hover:text-medusa-alert'
                        : 'bg-medusa-primary/20 border-medusa-primary/50 text-text-primary'
                    }`}
                  >
                    {b.active ? 'Cancelar' : 'Reativar'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
