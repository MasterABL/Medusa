'use client';

import React, { useEffect, useState } from 'react';

interface RealDecisions {
  reservaTarget?: string;
  reservaCurrent?: string;
  smartFitStatus?: string;
  timStatus?: string;
}

const SMART: Record<string, string> = {
  pendente_21_12: 'Ir pessoalmente (21/12)',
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

/**
 * Painel lateral de Finanças: mostra apenas o que o usuário informou.
 * Nenhum saldo/vencimento de demonstração é exibido como dado real.
 */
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
    <div className="space-y-5">
      <div className="p-3 rounded-xl bg-surface-secondary/50 border border-border/60 text-[12px] text-text-secondary">
        Sem contas bancárias conectadas. Os valores abaixo são apenas o que você informou.
      </div>

      <div className="space-y-2 pb-4 border-b border-border/60">
        <span className="text-[11px] font-semibold text-text-primary">Reserva 2027</span>
        {hasGoal ? (
          <>
            <div className="text-[13px] text-text-primary tabular-nums">
              R$ {current.toLocaleString('pt-BR')} de R$ {target.toLocaleString('pt-BR')} ({pct}%)
            </div>
            <div className="w-full h-1.5 rounded-full bg-surface-subtle overflow-hidden">
              <div className="h-full bg-medusa-primary" style={{ width: `${pct}%` }} />
            </div>
          </>
        ) : (
          <p className="text-[12px] text-text-muted">Meta a configurar.</p>
        )}
      </div>

      <div className="space-y-2 pb-4 border-b border-border/60">
        <span className="text-[11px] font-semibold text-text-primary">Smart Fit</span>
        <p className="text-[12px] text-text-secondary">{SMART[s?.smartFitStatus || 'pendente_21_12']}</p>
      </div>

      <div className="space-y-2">
        <span className="text-[11px] font-semibold text-text-primary">Telefonia TIM → Claro</span>
        <p className="text-[12px] text-text-secondary">{TIM[s?.timStatus || 'em_analise']}</p>
      </div>
    </div>
  );
}
