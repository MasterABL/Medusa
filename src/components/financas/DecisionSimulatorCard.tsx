'use client';

import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSystemReducedMotion } from '@/lib/useSystemReducedMotion';
import { useFinance } from '@/context/FinanceContext';
import { MAX_SIMULATED_INSTALLMENTS, simulateCashDecision } from '@/lib/finance/decisionSimulator';
import { formatYmLabel, parseBrazilianMoney } from '@/lib/finance/engine';
import { formatBrl } from './AnimatedMoney';

const fieldClass = 'min-h-10 w-full rounded-lg border border-border bg-surface px-2.5 text-sm text-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-medusa-primary';
const gapLabels = {
  balance: 'saldo indisponível',
  amount: 'valor indisponível',
  date: 'data indisponível',
  invoice: 'fatura não cadastrada',
  records: 'dados indisponíveis',
};

function brl(cents: number | null, signed = false): string {
  return cents === null ? '—' : formatBrl(cents / 100, signed);
}

function shortDate(date: string): string {
  return `${date.slice(8, 10)}/${date.slice(5, 7)}`;
}

export function DecisionSimulatorCard() {
  const reducedMotion = useSystemReducedMotion();
  const headingId = useId();
  const { bundle, loading, error } = useFinance();
  const [pix, setPix] = useState('');
  const [cardId, setCardId] = useState('');
  const [total, setTotal] = useState('');
  const [installments, setInstallments] = useState('');
  const cards = bundle?.creditCards.filter((card) => card.is_active) ?? [];

  const result = simulateCashDecision({
    bundle,
    now: new Date(),
    pixAmount: parseBrazilianMoney(pix) ?? undefined,
    cardOffer: cardId && total.trim() && installments
      ? { cardId, total: parseBrazilianMoney(total) ?? NaN, installments: Number(installments) }
      : undefined,
  });
  const payments = result.card?.status === 'ready' ? result.card.payments : [];
  const lastMonth = result.months[result.months.length - 1].month;
  const laterPayments = payments.filter(({ date }) => date.slice(0, 7) > lastMonth);
  const options = [
    { key: 'before', label: 'Antes' },
    { key: 'pix', label: 'Após Pix' },
    { key: 'card', label: 'Após parcelar' },
  ] as const;
  const warnings = options.flatMap(({ key, label }) => {
    const month = result.months.find((entry) => entry.shortfalls[key]);
    const shortfall = month?.shortfalls[key];
    return month && shortfall ? [{ key, label, shortfall, partial: month.partial }] : [];
  });

  return (
    <motion.section
      aria-labelledby={headingId}
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-3 rounded-2xl border border-medusa-primary/30 bg-surface p-4 shadow-calm sm:p-5"
    >
      <h2 id={headingId} className="text-sm font-semibold text-text-primary">Simulador de decisões</h2>
      {!bundle ? (
        <p role="status" className="text-xs text-text-secondary">
          {loading ? 'Carregando compromissos…' : 'Dados financeiros indisponíveis.'}
        </p>
      ) : (
        <>
          {error && <p className="text-xs text-text-secondary">Exibindo a última leitura disponível.</p>}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <label className="space-y-1 text-xs text-text-secondary">
              <span>Pix à vista (R$)</span>
              <input className={fieldClass} inputMode="decimal" value={pix} onChange={(event) => setPix(event.target.value)} />
            </label>
            <label className="space-y-1 text-xs text-text-secondary">
              <span>Cartão</span>
              <select className={fieldClass} value={cardId} onChange={(event) => setCardId(event.target.value)}>
                <option value="">{cards.length ? 'Selecione' : 'Sem cartão ativo'}</option>
                {cardId && !cards.some((card) => card.id === cardId) && <option value={cardId}>Cartão indisponível</option>}
                {cards.map((card) => <option key={card.id} value={card.id}>{card.name}</option>)}
              </select>
            </label>
            {cardId && (
              <>
                <label className="space-y-1 text-xs text-text-secondary">
                  <span>Total no cartão (R$)</span>
                  <input className={fieldClass} inputMode="decimal" value={total} onChange={(event) => setTotal(event.target.value)} />
                </label>
                <label className="space-y-1 text-xs text-text-secondary">
                  <span>Parcelas</span>
                  <input className={fieldClass} type="number" min={2} max={MAX_SIMULATED_INSTALLMENTS} step={1}
                    value={installments} onChange={(event) => setInstallments(event.target.value)} />
                </label>
              </>
            )}
          </div>
          {pix.trim() && !result.pixPayment && <p className="text-xs text-text-secondary">Informe um valor válido para o Pix.</p>}
          {result.card?.status === 'unavailable' && (
            <p className="text-xs text-text-secondary">
              {result.card.reason === 'cycle' ? 'Ciclo de cobrança indisponível.'
                : result.card.reason === 'card' ? 'Selecione um cartão ativo.'
                  : `Informe o total e de 2 a ${MAX_SIMULATED_INSTALLMENTS} parcelas válidas.`}
            </p>
          )}
          {payments.length > 0 && (
            <p className="text-xs text-text-secondary">
              1ª parcela em {shortDate(payments[0].date)} · {brl(-payments[0].cents)}
              {laterPayments.length > 0 && ` · ${laterPayments.length} após ${formatYmLabel(lastMonth)}`}
            </p>
          )}
          <div className="overflow-x-auto rounded-xl border border-border/70">
            <table className="w-full text-xs">
              <caption className="sr-only">Caixa projetado no fim de cada mês</caption>
              <thead className="bg-medusa-primary/10 text-text-secondary">
                <tr>
                  <th scope="col" className="px-2.5 py-2 text-left">Fim do mês</th>
                  {options.map(({ key, label }) => <th key={key} scope="col" className="px-2.5 py-2 text-right">{label}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {result.months.map((month) => (
                  <tr key={month.month}>
                    <th scope="row" className="px-2.5 py-2 text-left font-medium text-text-primary">
                      {formatYmLabel(month.month)}
                      {month.partial && <span className="block font-normal text-text-secondary">{month.beforeCents === null ? 'Saldo indisponível' : 'Parcial'}</span>}
                    </th>
                    {[month.beforeCents, month.pixCents, month.cardCents].map((cents, index) => (
                      <td key={options[index].key} className="whitespace-nowrap px-2.5 py-2 text-right tabular-nums text-text-primary">{brl(cents)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AnimatePresence>
            {warnings.length > 0 && (
              <motion.ul
                aria-live="polite"
                initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="space-y-1 rounded-xl border border-[#F0A8B0]/65 bg-[#F0A8B0]/18 px-3 py-2.5 text-xs text-text-primary"
              >
                {warnings.map(({ key, label, shortfall, partial }) => (
                  <li key={key} className="flex items-center gap-2">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#D96B7A] living-pulse" aria-hidden="true" />
                    <span>
                      <strong>{label}</strong> · {partial ? 'Possível falta de saldo' : 'Saldo insuficiente'} em {shortDate(shortfall.date)} · {brl(shortfall.missingCents)}
                    </span>
                  </li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
          <details className="text-xs text-text-secondary">
            <summary className="min-h-9 cursor-pointer py-2 font-medium text-text-primary">Origem dos valores</summary>
            <ul className="max-h-48 space-y-1 overflow-y-auto">
              {result.months.map((month) => {
                const entries = [
                  ...(result.openingBalance?.date.startsWith(month.month) ? [result.openingBalance] : []),
                  ...month.entries,
                  ...(result.pixPayment?.date.startsWith(month.month) ? [result.pixPayment] : []),
                  ...payments.filter((payment) => payment.date.startsWith(month.month)),
                ].sort((a, b) => a.date.localeCompare(b.date));
                return (
                  <li key={month.month}>
                    <strong>{formatYmLabel(month.month)}</strong>
                    <ul className="pb-2">
                      {entries.map(({ date, cents, source }) => (
                        <li key={`${source.kind}-${source.id}-${date}`}>{shortDate(date)} · {source.label} · {brl(cents, true)}</li>
                      ))}
                      {result.gaps.filter((gap) => gap.month === month.month).map((gap) => (
                        <li key={`${gap.kind}-${gap.id}-${gap.field}`}>{gap.label} · {gapLabels[gap.field]}</li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          </details>
        </>
      )}
    </motion.section>
  );
}
