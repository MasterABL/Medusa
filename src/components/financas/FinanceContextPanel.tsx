'use client';

import React from 'react';
import { useFinance } from '@/context/FinanceContext';
import { formatYmLabel } from '@/lib/finance/engine';
import { AnimatedMoney, formatBrl } from './AnimatedMoney';

export function FinanceContextPanel() {
  const { bundle, loading, equation, radar, projection2027, selectedMonth, agendaSyncedCount, intelligence } = useFinance();

  if (loading || !bundle || !equation) {
    return (
      <div className="space-y-3 animate-pulse">
        <div className="h-16 rounded-xl bg-surface-secondary/70" />
        <div className="h-20 rounded-xl bg-surface-secondary/70" />
        <div className="h-24 rounded-xl bg-surface-secondary/70" />
      </div>
    );
  }

  const urgentRadar = radar.filter((r) => r.isUrgent);
  const activeDebts = bundle.debts.filter((d) => !d.is_paid_off);
  const oculosGoal = bundle.goals.find((g) => g.slug === 'meta-oculos') || bundle.goals[0];

  return (
    <div className="space-y-4">
      <div className="space-y-1 pb-3 border-b border-border/60">
        <span className="text-[11px] font-semibold text-text-primary">
          Saldo Real · {formatYmLabel(selectedMonth)}
        </span>
        <div
          className={`text-xl font-bold font-mono ${
            equation.isNegative ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
          }`}
        >
          <AnimatedMoney value={equation.saldoReal} showSign />
        </div>
        <div className="text-[11px] text-text-muted">
          Em conta: <strong className="font-mono text-text-primary">{formatBrl(bundle.settings.current_balance)}</strong> · Entradas {formatBrl(equation.entradas)}
        </div>
        {equation.entradasExtras > 0 && (
          <div className="text-[10.5px] font-mono text-emerald-600 dark:text-emerald-400">
            + Extras no mês: {formatBrl(equation.entradasExtras)}
          </div>
        )}
        {agendaSyncedCount > 0 && (
          <div className="text-[10.5px] font-mono text-medusa-primary">
            ✓ {agendaSyncedCount} vencimento(s) sincronizados na Agenda
          </div>
        )}
        {intelligence && intelligence.interestAndFeesTotal >= 15 && (
          <div className="text-[10.5px] font-mono text-rose-500">
            ⚠ Juros/multas detectados: {formatBrl(intelligence.interestAndFeesTotal)}
          </div>
        )}
      </div>

      <div className="space-y-1.5 pb-3 border-b border-border/60 text-[12px]">
        <span className="text-[11px] font-semibold text-text-primary block">Composição do mês</span>
        <div className="flex justify-between text-text-secondary">
          <span>Fixos ativos</span>
          <span className="font-mono text-text-primary">{formatBrl(equation.fixos)}</span>
        </div>
        <div className="flex justify-between text-text-secondary">
          <span>Variáveis</span>
          <span className="font-mono text-text-primary">{formatBrl(equation.variaveis)}</span>
        </div>
        <div className="flex justify-between text-text-secondary">
          <span>Faturas abertas</span>
          <span className="font-mono text-medusa-alert font-semibold">{formatBrl(equation.faturas)}</span>
        </div>
        <div className="flex justify-between text-text-secondary">
          <span>Parcelas dívidas</span>
          <span className="font-mono text-text-primary">{formatBrl(equation.parcelaDivida)}</span>
        </div>
      </div>

      <div className="space-y-1.5 pb-3 border-b border-border/60 text-[12px]">
        <span className="text-[11px] font-semibold text-text-primary block">
          Radar urgente (≤ 5 dias)
        </span>
        {urgentRadar.length === 0 ? (
          <p className="text-[11.5px] text-text-muted">Nenhum vencimento crítico nos próximos 5 dias.</p>
        ) : (
          <div className="space-y-1.5">
            {urgentRadar.slice(0, 4).map((item) => (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-surface-secondary/60 border text-[11.5px] ${
                  item.kind === 'invoice' && equation.isNegative ? 'finance-due-soon' : 'border-border/60'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate font-medium text-text-primary">{item.title}</div>
                  <div className="text-[10px] font-mono text-rose-500">
                    {item.daysUntilDue === 0 ? 'Vence hoje' : `Em ${item.daysUntilDue}d`}
                  </div>
                </div>
                <span className="font-mono font-semibold text-text-primary shrink-0">{formatBrl(item.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-2 text-[12px]">
        <span className="text-[11px] font-semibold text-text-primary block">Longo prazo &amp; Open Finance</span>
        {activeDebts.map((d) => (
          <div key={d.id} className="flex justify-between text-text-secondary">
            <span className="truncate">{d.name}</span>
            <span className="font-mono text-text-primary shrink-0">
              {d.paid_installments}/{d.total_installments} · {formatBrl(d.total_amount)}
            </span>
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
                className="h-full bg-medusa-primary rounded-full"
                style={{
                  width: `${oculosGoal.target_amount > 0 ? Math.min(100, Math.round((oculosGoal.current_amount / oculosGoal.target_amount) * 100)) : 0}%`,
                }}
              />
            </div>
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
        <div className="text-[11px] text-text-muted">
          Bancos Pluggy:{' '}
          <strong className="text-text-primary">
            {bundle.pluggyConnections.length > 0
              ? bundle.pluggyConnections.map((c) => c.connector_name).join(', ')
              : 'Nenhum conectado'}
          </strong>
        </div>
      </div>
    </div>
  );
}
