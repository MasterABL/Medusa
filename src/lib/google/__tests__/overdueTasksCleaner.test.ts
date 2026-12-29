import { describe, it, expect } from 'vitest';
import { analyzeOverdueTasks } from '../overdueTasksCleaner';

describe('Analisador inteligente de tarefas atrasadas (Google Tasks)', () => {
  it('preserva saúde, hábitos recorrentes e finanças, e sugere excluir aniversários e trabalhos passados', () => {
    const result = analyzeOverdueTasks(
      [
        { id: '1', title: 'Beber 2L de água', dueDate: '2026-12-20', isOverdue: true },
        { id: '2', title: 'Aniversário do João', dueDate: '2026-12-25', isOverdue: true },
        { id: '3', title: 'Entrega do trabalho de Produção', dueDate: '2026-12-22', isOverdue: true },
        { id: '4', title: 'Pagar fatura PicPay', dueDate: '2026-12-26', isOverdue: true },
        { id: '5', title: 'Comprar cabo USB', dueDate: '2026-12-20', isOverdue: true },
        { id: '6', title: 'Ligar para tia', dueDate: '2026-12-28', isOverdue: true },
        { id: '7', title: 'Tarefa futura', dueDate: '2027-01-10', isOverdue: false },
      ],
      '2026-12-29',
    );

    expect(result.toPreserve.map((x) => x.task.id)).toEqual(['1', '4', '6']);
    expect(result.toDelete.map((x) => x.task.id)).toEqual(['2', '3', '5']);
    expect(result.toDelete[0].reason).toContain('Aniversário');
    expect(result.toDelete[1].reason).toContain('Prazo/trabalho');
  });
});
