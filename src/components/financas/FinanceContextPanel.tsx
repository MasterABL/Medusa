'use client';

import React, { useEffect, useState } from 'react';

interface RealDecisions {
  reservaTarget?: string;
  reservaCurrent?: string;
  smartFitStatus?: string;
  timStatus?: string;
}

const SMART: Record<string, string> = {
  pendente_21_12: 'Ir direto da TOPPAN (21/12)',
  solicitado: 'Cancelamento solicitado',
  aguardando_confirmacao: 'Aguardando confirmação',
  concluido: 'Concluído',
};
const TIM: Record<string, string> = {
  em_analise: 'Em análise (TIM ativa)',
  decisao_aprovada: 'Mudança aprovada',
  portabilidade_solicitada: 'Portabilidade solicitada',
  concluida: 'Concluída',
};

export function FinanceContextPanel() {
  const [s, setS] = useState<RealDecisions | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('medusa_finance_real_decisions_v1');
      setS(raw ? JSON.parse(raw) : {});
    } catch {
      setS({});
    }
  }, []);

  const target = Number(String(s?.reservaTarget || '').replace(',', '.'));
  const current = Number(String(s?.reservaCurrent || '').replace(',', '.')) || 0;
  const hasGoal = target > 0;
  const pct = hasGoal ? Math.min(100, Math.round((current / target) * 100)) : 0;

  return (
    <div className="space-y-4">
      <div className="space-y-1 pb-3 border-b border-border/60">
        <span className="text-[11px] font-semibold text-text-primary">Saldo informado</span>
        <div className="text-xl font-bold font-mono text-text-primary tabular-nums">R$ 282,76</div>
        <div className="text-[11px] text-text-muted">Salário mínimo · cai dias 15 e 30</div>
      </div>

      <div className="space-y-1 pb-3 border-b border-border/60 text-[12px]">
        <span className="text-[11px] font-semibold text-text-primary block">Faturas Janeiro</span>
        <div className="font-mono text-medusa-alert font-semibold">Total: R$ 1.607,66</div>
        <div className="text-[11px] text-text-muted">
          Inter R$ 750,80 · Nubank R$ 547,86 · PicPay R$ 309,00 (dia 30)
        </div>
      </div>

      <div className="space-y-1 pb-3 border-b border-border/60 text-[12px]">
        <span className="text-[11px] font-semibold text-text-primary block">Pendências reais</span>
        <div className="text-text-secondary">Dívida pai: R$ 292,00</div>
        <div className="text-text-secondary">Prioridade: comprar óculos</div>
        <div className="text-text-secondary">Smart Fit: {SMART[s?.smartFitStatus || 'pendente_21_12']}</div>
        <div className="text-text-secondary">TIM → Claro: {TIM[s?.timStatus || 'em_analise']}</div>
      </div>

      <div className="space-y-1.5">
        <span className="text-[11px] font-semibold text-text-primary">Meta 2027 · Zerar dívidas</span>
        {hasGoal ? (
          <>
            <div className="text-[12.5px] text-text-primary tabular-nums">
              R$ {current.toLocaleString('pt-BR')} / R$ {target.toLocaleString('pt-BR')} ({pct}%)
            </div>
            <div className="w-full h-1.5 rounded-full bg-surface-subtle overflow-hidden">
              <div className="h-full bg-medusa-primary" style={{ width: `${pct}%` }} />
            </div>
          </>
        ) : (
          <p className="text-[11.5px] text-text-muted">Configure o alvo no card Reserva 2027.</p>
        )}
      </div>
    </div>
  );
}
