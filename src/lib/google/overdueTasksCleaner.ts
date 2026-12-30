export interface OverdueTaskCandidate {
  id: string;
  title: string;
  notes?: string | null;
  dueDate?: string | null;
  isOverdue: boolean;
}

export interface OverdueTaskDecision {
  task: OverdueTaskCandidate;
  action: 'delete' | 'preserve';
  reason: string;
}

export interface OverdueAnalysisResult {
  toDelete: OverdueTaskDecision[];
  toPreserve: OverdueTaskDecision[];
}

const PRESERVE_HEALTH_HABIT_RE =
  /\b([aá]gua|beber|hidrata[çc][aã]o|rem[eé]dio|medicamento|vitamina|treino|academia|exerc[ií]cio|caminhada|corrida|m[eé]dico|consulta|dentista|exame|sa[uú]de|h[aá]bito|rotina|ora[çc][aã]o|b[ií]blia|devocional|dormir|sono|cabelo|skincare|cuidados|di[aá]rio|semanal|todo dia)\b/i;

const PRESERVE_FINANCE_RE =
  /\b(fatura|boleto|pagar|pagamento|banco|picpay|nubank|inter|aluguel|mensalidade|faculdade|conta de|imposto|irpf|pix)\b/i;

const EXPIRED_BIRTHDAY_RE = /\b(anivers[aá]rio|niver|parab[eé]ns)\b/i;
const EXPIRED_DEADLINE_RE = /\b(trabalho|entrega|prova|semin[aá]rio|atividade|apresenta[çc][aã]o|reuni[aã]o|evento|inscri[çc][aã]o|prazo)\b/i;

function daysBetweenIso(dueIso: string, todayIso: string): number {
  const dueMs = Date.parse(`${dueIso.slice(0, 10)}T12:00:00-03:00`);
  const todayMs = Date.parse(`${todayIso.slice(0, 10)}T12:00:00-03:00`);
  if (Number.isNaN(dueMs) || Number.isNaN(todayMs)) return 0;
  return Math.floor((todayMs - dueMs) / 86_400_000);
}

/**
 * Classifica tarefas atrasadas do Google Tasks de forma determinística (0 tokens IA):
 * - Preserva saúde, hábitos recorrentes e pendências financeiras reais.
 * - Sugere excluir aniversários passados, trabalhos/entregas vencidos ou lembretes pontuais antigos (> 3 dias).
 * Nunca exclui automaticamente — exige confirmação explícita do usuário.
 */
export function analyzeOverdueTasks(
  tasks: OverdueTaskCandidate[],
  todayBrtIso: string,
): OverdueAnalysisResult {
  const toDelete: OverdueTaskDecision[] = [];
  const toPreserve: OverdueTaskDecision[] = [];

  for (const task of tasks) {
    if (!task.isOverdue) continue;
    const text = `${task.title} ${task.notes || ''}`.trim();
    const daysLate = task.dueDate ? daysBetweenIso(task.dueDate, todayBrtIso) : 0;

    if (PRESERVE_HEALTH_HABIT_RE.test(text)) {
      toPreserve.push({ task, action: 'preserve', reason: 'Saúde ou hábito recorrente' });
      continue;
    }

    if (PRESERVE_FINANCE_RE.test(text)) {
      toPreserve.push({ task, action: 'preserve', reason: 'Pendência financeira' });
      continue;
    }

    if (EXPIRED_BIRTHDAY_RE.test(text)) {
      toDelete.push({ task, action: 'delete', reason: 'Aniversário já passou' });
      continue;
    }

    if (EXPIRED_DEADLINE_RE.test(text)) {
      toDelete.push({ task, action: 'delete', reason: 'Prazo/trabalho expirado' });
      continue;
    }

    if (daysLate >= 3) {
      toDelete.push({
        task,
        action: 'delete',
        reason: `Lembrete vencido há ${daysLate} dias`,
      });
      continue;
    }

    toPreserve.push({ task, action: 'preserve', reason: 'Atraso recente (revisar)' });
  }

  return { toDelete, toPreserve };
}
