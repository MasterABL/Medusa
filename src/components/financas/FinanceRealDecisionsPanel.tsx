'use client';

import React, { useEffect, useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';

type SmartFitStatus = 'pendente_21_12' | 'solicitado' | 'aguardando_confirmacao' | 'concluido';
type TimStatus = 'em_analise' | 'decisao_aprovada' | 'portabilidade_solicitada' | 'concluida';

interface RealDecisionsState {
  reservaTarget: string;
  reservaCurrent: string;
  reservaTargetDate: string;
  smartFitStatus: SmartFitStatus;
  timStatus: TimStatus;
  timNotes: string;
  cltConfirmed: boolean;
}

const STORAGE_KEY = 'medusa_finance_real_decisions_v1';

const DEFAULT_STATE: RealDecisionsState = {
  reservaTarget: '',
  reservaCurrent: '',
  reservaTargetDate: '2027-12-31',
  smartFitStatus: 'pendente_21_12',
  timStatus: 'em_analise',
  timNotes: '',
  cltConfirmed: false,
};

const SMARTFIT_LABELS: Record<SmartFitStatus, string> = {
  pendente_21_12: 'Ir pessoalmente (21/12)',
  solicitado: 'Cancelamento solicitado',
  aguardando_confirmacao: 'Aguardando confirmação / última cobrança',
  concluido: 'Cancelamento concluído',
};

const TIM_LABELS: Record<TimStatus, string> = {
  em_analise: 'Em análise (TIM ativa)',
  decisao_aprovada: 'Mudança aprovada',
  portabilidade_solicitada: 'Portabilidade solicitada',
  concluida: 'Portabilidade concluída',
};

/**
 * Painel de Decisões & Metas Reais (especificação ChatGPT — Fase 2):
 * Zero valores fictícios: Reserva 2027 exibe "Meta a configurar" até o usuário informar
 * alvo/saldo/data; Smart Fit e TIM → Claro acompanham status real; mudança Aprendiz → CLT
 * fica como cenário previsto até confirmação.
 */
export function FinanceRealDecisionsPanel() {
  const [state, setState] = useState<RealDecisionsState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setState({ ...DEFAULT_STATE, ...JSON.parse(raw) });
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state, hydrated]);

  const targetNum = Number(state.reservaTarget.replace(',', '.'));
  const currentNum = Number(state.reservaCurrent.replace(',', '.')) || 0;
  const hasGoalConfigured = !Number.isNaN(targetNum) && targetNum > 0;
  const remaining = hasGoalConfigured ? Math.max(0, targetNum - currentNum) : 0;
  const pct = hasGoalConfigured ? Math.min(100, Math.round((currentNum / targetNum) * 100)) : 0;

  let monthsLeft = 12;
  if (state.reservaTargetDate) {
    const targetDt = new Date(`${state.reservaTargetDate}T00:00:00`);
    const now = new Date();
    const diff = (targetDt.getFullYear() - now.getFullYear()) * 12 + (targetDt.getMonth() - now.getMonth());
    monthsLeft = Math.max(1, diff);
  }
  const suggestedMonthly = hasGoalConfigured ? Math.ceil(remaining / monthsLeft) : 0;

  return (
    <section aria-label="Decisões e metas reais" className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-[15px] font-semibold text-text-primary">
          Suas decisões reais (sem números inventados)
        </h2>
        <span className="text-[11px] font-mono text-text-muted">
          TOPPAN · {state.cltConfirmed ? 'CLT Confirmado' : 'Jovem Aprendiz (previsão CLT fev/2027)'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 1. Reserva 2027 */}
        <div className="p-4 rounded-2xl bg-surface-secondary/50 border border-border/60 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-text-primary">Reserva 2027</span>
            <span className="text-[11px] font-mono text-text-muted">
              {hasGoalConfigured ? `${pct}%` : 'Meta a configurar'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-[11px] text-text-muted">
              <span>Alvo (R$)</span>
              <input
                type="number"
                min={0}
                placeholder="Ex: 5000"
                value={state.reservaTarget}
                onChange={(e) => setState((s) => ({ ...s, reservaTarget: e.target.value }))}
                className="px-2.5 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] text-text-primary focus:outline-none focus:border-medusa-primary"
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] text-text-muted">
              <span>Guardado (R$)</span>
              <input
                type="number"
                min={0}
                placeholder="0"
                value={state.reservaCurrent}
                onChange={(e) => setState((s) => ({ ...s, reservaCurrent: e.target.value }))}
                className="px-2.5 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] text-text-primary focus:outline-none focus:border-medusa-primary"
              />
            </label>
          </div>

          {hasGoalConfigured ? (
            <div className="space-y-1.5">
              <div className="w-full h-2 rounded-full bg-surface overflow-hidden">
                <div className="h-full bg-medusa-support rounded-full transition-all" style={{ width: `${pct}%` }} />
              </div>
              <p className="text-[11.5px] text-text-secondary">
                Faltam R$ {remaining.toLocaleString('pt-BR')} · sugestão de R$ {suggestedMonthly.toLocaleString('pt-BR')}/mês ({monthsLeft} meses).
              </p>
            </div>
          ) : (
            <p className="text-[11.5px] text-text-muted">
              Informe o valor-alvo para calcular o aporte mensal sugerido.
            </p>
          )}
        </div>

        {/* 2. Cancelamento Smart Fit */}
        <div className="p-4 rounded-2xl bg-surface-secondary/50 border border-border/60 flex flex-col justify-between gap-3">
          <div>
            <div className="text-[13px] font-semibold text-text-primary">Cancelamento Smart Fit</div>
            <p className="text-[11.5px] text-text-muted mt-1">
              Só encerrar cobrança recorrente após protocolo e conferência da última fatura.
            </p>
          </div>

          <select
            aria-label="Status do cancelamento Smart Fit"
            value={state.smartFitStatus}
            onChange={(e) => {
              playFeedback('toggle');
              setState((s) => ({ ...s, smartFitStatus: e.target.value as SmartFitStatus }));
            }}
            className="w-full px-3 py-2 rounded-xl bg-surface border border-border/70 text-[12px] text-text-primary focus:outline-none focus:border-medusa-primary"
          >
            {(Object.keys(SMARTFIT_LABELS) as SmartFitStatus[]).map((k) => (
              <option key={k} value={k}>
                {SMARTFIT_LABELS[k]}
              </option>
            ))}
          </select>
        </div>

        {/* 3. Portabilidade TIM -> Claro */}
        <div className="p-4 rounded-2xl bg-surface-secondary/50 border border-border/60 flex flex-col justify-between gap-3">
          <div>
            <div className="text-[13px] font-semibold text-text-primary">Telefonia · TIM para Claro</div>
            <p className="text-[11.5px] text-text-muted mt-1">
              Mantém TIM como operadora ativa até confirmação real da portabilidade.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <select
              aria-label="Status portabilidade TIM para Claro"
              value={state.timStatus}
              onChange={(e) => {
                playFeedback('toggle');
                setState((s) => ({ ...s, timStatus: e.target.value as TimStatus }));
              }}
              className="w-full px-3 py-2 rounded-xl bg-surface border border-border/70 text-[12px] text-text-primary focus:outline-none focus:border-medusa-primary"
            >
              {(Object.keys(TIM_LABELS) as TimStatus[]).map((k) => (
                <option key={k} value={k}>
                  {TIM_LABELS[k]}
                </option>
              ))}
            </select>

            <label className="flex items-center gap-2 text-[11.5px] text-text-secondary cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={state.cltConfirmed}
                onChange={(e) => setState((s) => ({ ...s, cltConfirmed: e.target.checked }))}
                className="rounded border-border text-medusa-primary"
              />
              <span>Efetivação CLT TOPPAN confirmada</span>
            </label>
          </div>
        </div>
      </div>
    </section>
  );
}
