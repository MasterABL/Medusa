'use client';

export type StudyDeadlineKind = 'revisao' | 'aula';
export type StudyDeadlineStatus = 'atrasada' | 'pendente_hoje' | 'em_dia' | 'concluida';

export interface StudyDeadlineItem {
  id: string;
  moduleId: string;
  discipline: string;
  title: string;
  kind: StudyDeadlineKind;
  /** YYYY-MM-DD */
  dueDate: string;
  completedAt?: string;
  consequence: string;
}

const STORAGE_KEY = 'medusa_study_deadlines_v1';

function offsetIsoDate(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

function buildDefaultDeadlines(): StudyDeadlineItem[] {
  return [
    {
      id: 'dl-rev-u1',
      moduleId: 'fac-mod-1',
      discipline: 'Administração da Produção',
      title: 'Unidade I · Evolução da Produção (Massa vs. Enxuta)',
      kind: 'revisao',
      dueDate: offsetIsoDate(-2),
      consequence:
        'Sem revisar nos primeiros dias, a curva de esquecimento derruba a retenção para ~58% e acumula com os Layouts da Unidade III.',
    },
    {
      id: 'dl-aula-u3',
      moduleId: 'fac-mod-3',
      discipline: 'Administração da Produção',
      title: 'Unidade III · Projetos Produtivos, Layouts e Localização',
      kind: 'aula',
      dueDate: offsetIsoDate(0),
      consequence:
        'Adiar esta aula empurra o estudo de PPCP e cálculo do MRP (Unidade IV) para mais perto da volta do semestre.',
    },
    {
      id: 'dl-rev-fin',
      moduleId: 'fin-mod-2',
      discipline: 'Demonstrações Financeiras',
      title: 'DRE, DMPL e DVA — Leitura Prática',
      kind: 'revisao',
      dueDate: offsetIsoDate(2),
      consequence:
        'Revisar no prazo mantém a diferenciação entre Regime de Competência (DRE) e Caixa (DFC) fresca para trabalho e prova.',
    },
  ];
}

export function loadStudyDeadlines(): StudyDeadlineItem[] {
  if (typeof window === 'undefined') return buildDefaultDeadlines();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  const defaults = buildDefaultDeadlines();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
  } catch {}
  return defaults;
}

export function saveStudyDeadlines(items: StudyDeadlineItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event('medusa:study-deadlines-updated'));
  } catch {}
}

export function computeDeadlineMeta(item: StudyDeadlineItem): {
  status: StudyDeadlineStatus;
  daysOverdue: number;
  retentionPct: number;
  dueLabel: string;
} {
  if (item.completedAt) {
    return {
      status: 'concluida',
      daysOverdue: 0,
      retentionPct: 95,
      dueLabel: 'Concluída',
    };
  }
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayMs = new Date(`${todayStr}T00:00:00`).getTime();
  const dueMs = new Date(`${item.dueDate}T00:00:00`).getTime();
  const diffDays = Math.round((todayMs - dueMs) / 86400000);

  if (diffDays > 0) {
    const retentionPct = Math.max(35, 82 - diffDays * 12);
    return {
      status: 'atrasada',
      daysOverdue: diffDays,
      retentionPct,
      dueLabel: diffDays === 1 ? 'Atrasada há 1 dia' : `Atrasada há ${diffDays} dias`,
    };
  }
  if (diffDays === 0) {
    return {
      status: 'pendente_hoje',
      daysOverdue: 0,
      retentionPct: 82,
      dueLabel: 'Vence hoje',
    };
  }
  const daysLeft = Math.abs(diffDays);
  return {
    status: 'em_dia',
    daysOverdue: 0,
    retentionPct: 90,
    dueLabel: daysLeft === 1 ? 'Vence amanhã' : `Em ${daysLeft} dias`,
  };
}

export function markModuleDeadlineDone(moduleId: string): StudyDeadlineItem[] {
  const items = loadStudyDeadlines();
  const nowIso = new Date().toISOString();
  const next = items.map((it) =>
    it.moduleId === moduleId && !it.completedAt ? { ...it, completedAt: nowIso } : it,
  );
  saveStudyDeadlines(next);
  return next;
}

export function rescheduleDeadlineToToday(id: string): StudyDeadlineItem[] {
  const items = loadStudyDeadlines();
  const today = new Date().toISOString().slice(0, 10);
  const next = items.map((it) => (it.id === id ? { ...it, dueDate: today } : it));
  saveStudyDeadlines(next);
  return next;
}
