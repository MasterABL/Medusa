'use client';

export type StudyDeadlineKind = 'revisao' | 'aula';
export type StudyDeadlineOrigin = 'revisao_sugerida' | 'prazo_oficial';
export type StudyDeadlineStatus = 'atrasada' | 'pendente_hoje' | 'em_dia' | 'concluida';
export type StudyPaceMode = 'ferias' | 'normal' | 'pausa';

export interface StudyDeadlineItem {
  id: string;
  moduleId: string;
  discipline: string;
  title: string;
  kind: StudyDeadlineKind;
  origin?: StudyDeadlineOrigin;
  /** YYYY-MM-DD */
  dueDate: string;
  completedAt?: string;
  skippedAt?: string;
  consequence: string;
}

const STORAGE_KEY = 'medusa_study_deadlines_v1';
const PACE_KEY = 'medusa_study_pace_mode_v1';

function offsetIsoDate(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

const FIXED_HOLIDAYS_MM_DD = new Set(['12-25', '01-01']);

export function computeSafeStudyDate(daysAhead: number, skipHolidays: boolean): string {
  const d = new Date();
  d.setDate(d.getDate() + Math.max(0, daysAhead));
  if (skipHolidays) {
    let guard = 0;
    while (guard < 5) {
      const mmdd = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (!FIXED_HOLIDAYS_MM_DD.has(mmdd)) break;
      d.setDate(d.getDate() + 1);
      guard += 1;
    }
  }
  return d.toISOString().slice(0, 10);
}

export interface StudyPaceConfig {
  mode: StudyPaceMode;
  label: string;
  maxVisibleQueue: number;
  agendaDurationMinutes: number;
  defaultStartTime: string;
  defaultEndTime: string;
  skipHolidays: boolean;
  summaryText: string;
}

export function getStudyPaceConfig(mode: StudyPaceMode): StudyPaceConfig {
  if (mode === 'ferias') {
    return {
      mode: 'ferias',
      label: 'Férias · leve',
      maxVisibleQueue: 1,
      agendaDurationMinutes: 25,
      defaultStartTime: '14:30',
      defaultEndTime: '14:55',
      skipHolidays: true,
      summaryText: '1 sessão curta/dia (25 min) · meta 3x/sem · pula 25/12 e 01/01',
    };
  }
  if (mode === 'normal') {
    return {
      mode: 'normal',
      label: 'Normal',
      maxVisibleQueue: 3,
      agendaDurationMinutes: 45,
      defaultStartTime: '14:00',
      defaultEndTime: '14:45',
      skipHolidays: false,
      summaryText: 'Até 3 frentes/dia (45 min) · prazos oficiais priorizados na Agenda',
    };
  }
  return {
    mode: 'pausa',
    label: 'Pausa',
    maxVisibleQueue: 0,
    agendaDurationMinutes: 0,
    defaultStartTime: '14:30',
    defaultEndTime: '14:55',
    skipHolidays: true,
    summaryText: 'Descanso ativo · fila oculta e alertas de estudo silenciados',
  };
}

function buildDefaultDeadlines(): StudyDeadlineItem[] {
  return [
    {
      id: 'dl-rev-u1',
      moduleId: 'fac-mod-1',
      discipline: 'Administração da Produção',
      title: 'Unidade I · Evolução da Produção (Massa vs. Enxuta)',
      kind: 'revisao',
      origin: 'revisao_sugerida',
      dueDate: offsetIsoDate(0),
      consequence: 'Revisão curta de 20 min para fixar Produção em Massa vs. Enxuta (TPS/Lean).',
    },
    {
      id: 'dl-aula-u3',
      moduleId: 'fac-mod-3',
      discipline: 'Administração da Produção',
      title: 'Unidade III · Projetos Produtivos, Layouts e Localização',
      kind: 'aula',
      origin: 'revisao_sugerida',
      dueDate: offsetIsoDate(1),
      consequence: 'Prepara a base para PPCP e cálculo do MRP (Unidade IV) sem acumular na volta às aulas.',
    },
    {
      id: 'dl-rev-fin',
      moduleId: 'fin-mod-2',
      discipline: 'Demonstrações Financeiras',
      title: 'DRE, DMPL e DVA — Leitura Prática',
      kind: 'revisao',
      origin: 'revisao_sugerida',
      dueDate: offsetIsoDate(3),
      consequence: 'Mantém fresca a diferença entre Regime de Competência (DRE) e Caixa (DFC).',
    },
  ];
}

export async function syncEducationStateToCloud(partial: Record<string, unknown>): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    await fetch('/api/educacao/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(partial),
    });
  } catch {
    // Offline draft já salvo no localStorage; sincroniza na próxima sessão
  }
}

export async function fetchEducationStateFromCloud(): Promise<Record<string, unknown> | null> {
  if (typeof window === 'undefined') return null;
  try {
    const res = await fetch('/api/educacao/state', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; state?: Record<string, unknown> | null };
    return data?.ok && data.state ? data.state : null;
  } catch {
    return null;
  }
}

export function loadStudyPaceMode(): StudyPaceMode {
  if (typeof window === 'undefined') return 'ferias';
  try {
    const raw = localStorage.getItem(PACE_KEY);
    if (raw === 'ferias' || raw === 'normal' || raw === 'pausa') return raw;
  } catch {}
  return 'ferias';
}

export function saveStudyPaceMode(mode: StudyPaceMode): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PACE_KEY, mode);
    window.dispatchEvent(new Event('medusa:study-pace-updated'));
  } catch {}
  void syncEducationStateToCloud({ study_mode: mode });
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

export function saveStudyDeadlines(items: StudyDeadlineItem[], syncCloud = true): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event('medusa:study-deadlines-updated'));
  } catch {}
  if (syncCloud) {
    void syncEducationStateToCloud({ deadlines: items });
  }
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
    const retentionPct = Math.max(45, 82 - diffDays * 8);
    return {
      status: 'atrasada',
      daysOverdue: diffDays,
      retentionPct,
      dueLabel: diffDays === 1 ? 'Pendente (1 dia)' : `Pendente (${diffDays} dias)`,
    };
  }
  if (diffDays === 0) {
    return {
      status: 'pendente_hoje',
      daysOverdue: 0,
      retentionPct: 84,
      dueLabel: 'Sugerida para hoje',
    };
  }
  const daysLeft = Math.abs(diffDays);
  return {
    status: 'em_dia',
    daysOverdue: 0,
    retentionPct: 90,
    dueLabel: daysLeft === 1 ? 'Amanhã' : `Em ${daysLeft} dias`,
  };
}

export function markModuleDeadlineDone(moduleId: string): StudyDeadlineItem[] {
  const items = loadStudyDeadlines();
  const nowIso = new Date().toISOString();
  const next = items.map((it) =>
    it.moduleId === moduleId && !it.completedAt ? { ...it, completedAt: nowIso, skippedAt: undefined } : it,
  );
  saveStudyDeadlines(next);
  return next;
}

export function markDeadlineDoneById(id: string): StudyDeadlineItem[] {
  const items = loadStudyDeadlines();
  const nowIso = new Date().toISOString();
  const next = items.map((it) => (it.id === id ? { ...it, completedAt: nowIso, skippedAt: undefined } : it));
  saveStudyDeadlines(next);
  return next;
}

export function skipStudyDeadline(id: string): StudyDeadlineItem[] {
  const items = loadStudyDeadlines();
  const nowIso = new Date().toISOString();
  const next = items.map((it) => (it.id === id ? { ...it, skippedAt: nowIso } : it));
  saveStudyDeadlines(next);
  return next;
}

/**
 * Regra Zapia (revisão sem culpa): recalcula a próxima data SEMPRE a partir de hoje,
 * sem empilhar revisões retroativas em cascata.
 */
export function rescheduleDeadlineFromToday(
  id: string,
  daysAhead = 2,
  skipHolidays = loadStudyPaceMode() === 'ferias',
): StudyDeadlineItem[] {
  const items = loadStudyDeadlines();
  const targetDate = computeSafeStudyDate(Math.max(0, daysAhead), skipHolidays);
  const next = items.map((it) =>
    it.id === id ? { ...it, dueDate: targetDate, skippedAt: undefined } : it,
  );
  saveStudyDeadlines(next);
  return next;
}

export function rescheduleDeadlineToToday(id: string): StudyDeadlineItem[] {
  return rescheduleDeadlineFromToday(id, 0);
}
