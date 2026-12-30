'use client';

import { useId, useMemo } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { getTodayBrtIso } from '@/lib/dateBrt';
import { formatYmLabel } from '@/lib/finance/engine';
import { buildMonthlyReportAndGoals } from '@/lib/finance/monthlyReportAndGoals';
import { formatBrl } from './AnimatedMoney';

const percentFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const sourceLabels = {
  settings: 'Configuração',
  extraIncome: 'Entrada adicional',
  fixedBill: 'Conta fixa',
  variableExpense: 'Gasto variável',
  invoice: 'Fatura',
  debt: 'Dívida',
  pluggy: 'Open Finance',
};

function money(cents: number | null): string {
  return cents === null ? '—' : formatBrl(cents / 100);
}

function percent(value: number | null): string {
  return value === null ? '—' : `${percentFormat.format(value)}%`;
}

function dateLabel(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

export function MonthlyReportAndGoalsCard() {
  const headingId = useId();
  const { bundle, selectedMonth, loading, error } = useFinance();
  const today = getTodayBrtIso();
  const report = useMemo(() => buildMonthlyReportAndGoals(bundle, selectedMonth, today), [bundle, selectedMonth, today]);

  return (
    <section aria-labelledby={headingId} className="orbita-finance-analysis min-w-0 space-y-4 rounded-2xl border border-[#94DFC8]/40 bg-surface p-3.5 shadow-calm sm:p-5">
      <h2 id={headingId} className="text-sm font-semibold text-text-primary">
        Relatório mensal · {formatYmLabel(selectedMonth)}
      </h2>
      {!report ? (
        <p role="status" className="text-xs text-text-secondary">
          {loading ? 'Carregando relatório…' : 'Relatório indisponível.'}
        </p>
      ) : (
        <>
          {error && <p className="text-xs text-text-secondary">Última leitura disponível.</p>}
          {report.gaps.length > 0 && <p className="text-xs text-text-secondary">Dados parciais. Consulte as origens.</p>}
          <dl className="grid grid-cols-2 gap-2 rounded-xl bg-[#94DFC8]/15 dark:bg-surface-secondary p-3 text-xs text-text-secondary">
            <div className="min-w-0">
              <dt>Renda comprometida</dt>
              <dd className="mt-1 font-semibold tabular-nums text-text-primary">{percent(report.incomeCommitmentPercent)}</dd>
            </div>
            <div className="min-w-0 rounded-lg" data-orbita-tone={report.projectedBalanceCents !== null && report.projectedBalanceCents < 0 ? 'urgent' : undefined}>
              <dt>Saldo livre projetado</dt>
              <dd className="mt-1 break-words font-semibold tabular-nums text-text-primary">
                {report.projectedBalanceCents === null ? 'Indisponível' : money(report.projectedBalanceCents)}
              </dd>
            </div>
          </dl>

          <table className="orbita-finance-table w-full table-fixed text-xs">
            <caption className="sr-only">Valores planejados e realizados no mês</caption>
            <thead className="text-text-secondary">
              <tr>
                <th scope="col" className="w-2/5 py-2 text-left font-medium">Categoria</th>
                <th scope="col" className="w-[30%] py-2 text-right font-medium">Planejado</th>
                <th scope="col" className="w-[30%] py-2 text-right font-medium">Realizado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70 border-y border-border/70 text-text-primary">
              {([
                ['income', 'Receitas', report.income],
                ['expense', 'Despesas', report.expenses],
              ] as const).map(([direction, label, totals]) => (
                <tr key={direction}>
                  <th scope="row" className="break-words py-2 pr-1 text-left font-semibold">{label}</th>
                  <td className="break-words py-2 pl-1 text-right font-semibold tabular-nums">{money(totals.plannedCents)}</td>
                  <td className="break-words py-2 pl-1 text-right font-semibold tabular-nums">{money(totals.recordedCents)}</td>
                </tr>
              ))}
              {report.categories.map((category) => (
                <tr key={category.id}>
                  <th scope="row" className="break-words py-2 pr-1 text-left font-normal">
                    {category.category}
                    {category.direction === 'income' && <span className="block text-text-secondary">Receita</span>}
                  </th>
                  <td className="break-words py-2 pl-1 text-right tabular-nums">{money(category.plannedCents)}</td>
                  <td className="break-words py-2 pl-1 text-right tabular-nums">{money(category.recordedCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-text-primary">Metas financeiras</h3>
            {report.goals.length === 0 ? <p className="text-xs text-text-secondary">Sem metas cadastradas.</p> : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {report.goals.map((goal) => (
                  <li key={goal.id} className="min-w-0 space-y-1 rounded-xl border border-[#C6B7F5]/40 bg-[#C6B7F5]/10 p-2.5 text-xs">
                    <p className="break-words font-semibold text-text-primary">{goal.name}</p>
                    {goal.recordedPercent === null ? <p className="text-text-secondary">Valores indisponíveis.</p> : (
                      <>
                        <p className="break-words tabular-nums text-text-secondary">
                          {money(goal.savedCents)} de {money(goal.targetCents)} · {percent(goal.recordedPercent)}
                        </p>
                        <progress aria-label={`Progresso registrado de ${goal.name}`} value={goal.recordedPercent} max={100}
                          className="block h-1.5 w-full accent-medusa-primary" />
                        {goal.projectedPercent !== null && (
                          <p className="break-words tabular-nums text-text-primary">
                            Projeção · {percent(goal.projectedPercent)}{goal.contributionCents ? ` (+${money(goal.contributionCents)})` : ''}
                          </p>
                        )}
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {report.alerts.length > 0 && (
            <div className="space-y-1.5 rounded-xl border border-medusa-alert/35 bg-medusa-alert/10 p-2.5 text-xs">
              <h3 className="font-semibold text-text-primary">Cobranças para revisar</h3>
              <ul className="space-y-2">
                {report.alerts.map((alert) => (
                  <li key={`${alert.charge.source.kind}:${alert.charge.source.id}`} className="break-words text-text-secondary">
                    <strong className="text-text-primary">
                      {alert.kind === 'possibleDuplicate' ? 'Possível duplicidade' : 'Possível encargo'}
                    </strong>
                    <span className="block">{alert.charge.source.label} · {money(alert.charge.cents)}</span>
                    <span>{dateLabel(alert.charge.date)} · {sourceLabels[alert.charge.source.kind]}</span>
                    {alert.kind === 'possibleDuplicate' && (
                      <span> / {dateLabel(alert.previous.date)} · {sourceLabels[alert.previous.source.kind]}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(report.entries.length > 0 || report.openingBalance || report.gaps.length > 0) && (
            <details className="text-xs text-text-secondary">
              <summary className="min-h-9 cursor-pointer py-2 font-medium text-text-primary">Origem dos valores</summary>
              <ul className="max-h-48 space-y-1 overflow-y-auto break-words">
                {report.openingBalance && (
                  <li>{report.openingBalance.source.label} · {money(report.openingBalance.cents)}</li>
                )}
                {report.entries.map(({ source, planned, recorded, cents, date }) => (
                  <li key={`${source.kind}:${source.id}:${planned}`}>
                    {source.label} · {sourceLabels[source.kind]} · {recorded ? 'Realizado' : 'Planejado'} · {money(cents)}
                    {date && ` · ${dateLabel(date)}`}
                  </li>
                ))}
                {report.gaps.map(({ kind, id, label }) => <li key={`${kind}:${id}`}>{label} · Dados incompletos</li>)}
              </ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}
