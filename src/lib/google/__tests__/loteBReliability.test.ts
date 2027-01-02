import { describe, expect, it, vi } from 'vitest';
import { analyzeOverdueTasks } from '@/lib/google/overdueTasksCleaner';
import { enforceGuardianExecution, evaluateAutonomyGate } from '@/lib/guardian/autonomyContract';
import { computeRealEquation } from '@/lib/finance/engine';
import type { FinanceBundle } from '@/lib/finance/types';

function makeEmptyBundle(overrides: Partial<FinanceBundle['settings']> = {}): FinanceBundle {
  return {
    settings: {
      current_balance: 1000,
      salary_day_15: 1500,
      salary_day_30: 1500,
      payday_1: 15,
      payday_2: 30,
      include_current_balance_in_equation: true,
      balance_anchor_month: '2027-01',
      balance_purpose: 'Faculdade',
      va_amount: 230,
      va_pass_through_mother: true,
      monthly_premium_amount: 150,
      plan_2027_monthly_commitment: 400,
      ...overrides,
    },
    extraIncomes: [],
    fixedBills: [],
    variableExpenses: [],
    creditCards: [],
    invoices: [],
    debts: [],
    goals: [],
    pluggyConnections: [],
    pluggyAccounts: [],
    pluggyTransactions: [],
  } as unknown as FinanceBundle;
}

describe('TASK-20270101-A738 Lote B — Confiabilidade de Dados & Guardrails', () => {
  it('overdueTasksCleaner preserva saúde/finanças e lida com data malformada ou futura sem apagar', () => {
    const result = analyzeOverdueTasks(
      [
        { id: '1', title: 'Pagar fatura Nubank', dueDate: '2026-12-10', isOverdue: true },
        { id: '2', title: 'Beber água e vitamina', dueDate: '2026-12-01', isOverdue: true },
        { id: '3', title: 'Aniversário João', dueDate: '2026-12-20', isOverdue: true },
        { id: '4', title: 'Lembrete sem data válida', dueDate: 'invalid', isOverdue: true },
        { id: '5', title: 'Lembrete futuro', dueDate: '2027-01-10', isOverdue: true },
      ],
      '2027-01-02',
    );
    expect(result.toPreserve.map((d) => d.task.id)).toEqual(expect.arrayContaining(['1', '2', '4', '5']));
    expect(result.toDelete.map((d) => d.task.id)).toEqual(['3']);
  });

  it('Guardian bloqueia efeito externo em L1 e escrita financeira sem aprovação humana', async () => {
    const executor = vi.fn(async () => 'should-not-run');
    const l1External = await enforceGuardianExecution(
      {
        actionCategory: 'observe_suggest',
        declaredLevel: 'L1',
        hasExternalEffect: true,
        description: 'Enviar e-mail disfarçado de observação',
        actorAgent: 'medusa_test',
        basis: 'Teste de bloqueio',
      },
      executor,
    );
    expect(l1External.executed).toBe(false);
    expect(l1External.decision.allowed).toBe(false);
    expect(executor).not.toHaveBeenCalled();

    const financeNoApproval = evaluateAutonomyGate({
      actionCategory: 'finance_write',
      description: 'Baixar fatura',
      actorAgent: 'medusa_test',
      basis: 'Sem aprovação humana',
    });
    expect(financeNoApproval.allowed).toBe(false);
    expect(financeNoApproval.requiredLevel).toBe('L3');
  });

  it('Finanças isola virada/sobra apenas no mês âncora e ignora faturas já pagas', () => {
    const bundle = makeEmptyBundle();
    bundle.invoices = [
      { id: 'inv-1', reference_month: '2027-01', amount: 400, status: 'paga' },
      { id: 'inv-2', reference_month: '2027-01', amount: 600, status: 'aberta' },
      { id: 'inv-3', reference_month: '2027-02', amount: 300, status: 'aberta' },
    ] as FinanceBundle['invoices'];

    const jan = computeRealEquation(bundle, '2027-01');
    expect(jan.balanceAppliedThisMonth).toBe(true);
    expect(jan.saldoInicial).toBe(1000);
    expect(jan.faturas).toBe(600); // fatura paga NÃO entra na subtração

    const feb = computeRealEquation(bundle, '2027-02');
    expect(feb.balanceAppliedThisMonth).toBe(false);
    expect(feb.saldoInicial).toBe(0); // sobra de jan NÃO vaza para fev
    expect(feb.faturas).toBe(300);
  });
});
