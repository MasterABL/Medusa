import { describe, expect, it } from 'vitest';
import { createFixtureRecurringCommitment } from '../../../domains/finance/fixtures';
import { computeNextOccurrence } from '../../../domains/finance/services/recurringCommitmentEngine';
import { occurrencesInWindow } from '../../../domains/finance/services/obligations';

describe('recorrências financeiras no calendário', () => {
  it('mantém o vencimento no último dia de meses curtos sem deslocar o seguinte', () => {
    const commitment = createFixtureRecurringCommitment({ dueDayOfMonth: 31 });
    expect(occurrencesInWindow(commitment, '2027-01-01', '2027-04-30')).toEqual([
      '2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30',
    ]);
    expect(computeNextOccurrence(commitment, '2028-02-01')).toBe('2028-02-29');
  });

  it('respeita início e fim inclusivos para mensal e semanal', () => {
    const monthly = createFixtureRecurringCommitment({ startDate: '2027-03-15', endDate: '2027-04-10' });
    expect(occurrencesInWindow(monthly, '2027-01-01', '2027-05-01')).toEqual(['2027-04-10']);
    const weekly = createFixtureRecurringCommitment({ frequency: 'weekly', dueDayOfWeek: 1,
      startDate: '2027-01-06', endDate: '2027-01-11' });
    expect(occurrencesInWindow(weekly, '2027-01-01', '2027-02-01')).toEqual(['2027-01-11']);
  });

  it('trata aniversário bissexto e datas inválidas sem lançar exceção', () => {
    const yearly = createFixtureRecurringCommitment({ frequency: 'yearly', startDate: '2024-02-29' });
    expect(computeNextOccurrence(yearly, '2027-01-01')).toBe('2027-02-28');
    expect(computeNextOccurrence(yearly, '2027-02-29')).toBeNull();
    expect(computeNextOccurrence({ ...yearly, startDate: 'inválida' }, '2027-01-01')).toBeNull();
  });
});
