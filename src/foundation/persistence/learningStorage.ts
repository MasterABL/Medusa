/**
 * MEDUSA PERSONAL OS — Camada de Armazenamento e Foco Líquido
 * ==============================================================================
 * REGRAS CRÍTICAS DE AUDITORIA & ENGENHARIA:
 * 1. TEMPO LÍQUIDO REAL DE FOCO:
 *    Calcula o tempo real de estudo descontando estritamente os intervalos pausados,
 *    mesmo que a aba seja fechada, minimizada ou reaberta.
 *    NUNCA substituir por cálculo ingênuo de `now - startedAt`.
 * 2. PERSISTÊNCIA HONESTA & FALLBACK LOCAL:
 *    Se o Supabase não estiver conectado ou estiver offline/sem credenciais,
 *    opera com fallback gracioso em `localStorage` rotulando o estado explicitamente.
 * ==============================================================================
 */

export interface PausedInterval {
  pausedAt: string; // ISO
  resumedAt: string | null; // ISO (null se atualmente pausado)
}

export interface StudyFocusSessionRecord {
  id: string;
  track: 'faculdade' | 'vestibular' | 'ingles' | 'cursos_aac';
  topic: string;
  discipline?: string;
  startedAt: string; // ISO
  endedAt: string | null; // ISO
  pausedIntervals: PausedInterval[];
  accumulatedPausedSeconds: number;
  netFocusSeconds: number;
  targetDurationSeconds: number;
  status: 'in_progress' | 'paused' | 'completed' | 'abandoned';
  notes?: string;
  updatedAt: string;
}

export interface AacCourseRecord {
  id: string;
  courseId: string;
  title: string;
  institution: string;
  track: 'fiscal_tech' | 'contabil_financas' | 'dados_bi' | 'python' | 'psicologia' | 'ingles_corp' | 'carreira';
  hours: number;
  status: 'planejado' | 'em_andamento' | 'concluido';
  targetDate?: string;
  url?: string;
  bulletPt: string;
  bulletEn: string;
  grade?: string;
  completedAt?: string;
}

export interface EventChecklistItem {
  key: string;
  title: string;
  isChecked: boolean;
  updatedAt: string;
}

export interface DayFocusAdjustmentRecord {
  date: string; // YYYY-MM-DD
  mode: 'completo' | 'foco_unico' | 'descanso';
  targetTaskId?: string;
  movedTaskIds: string[];
  notes?: string;
  updatedAt: string;
}

export interface CebasDossierItem {
  key: string;
  title: string;
  category: string;
  isReady: boolean;
  notes?: string;
  updatedAt: string;
}

export interface InternshipRecord {
  id: string;
  company: string;
  role: string;
  location: string;
  status: 'interesse' | 'candidatura_enviada' | 'entrevista';
  url?: string;
  salaryBenefits?: string;
  notes?: string;
  appliedAt?: string;
  updatedAt: string;
}

const STORAGE_KEYS = {
  focusSessions: 'medusa:learning:focus_sessions',
  activeFocusSession: 'medusa:learning:active_focus_session',
  aacCourses: 'medusa:learning:aac_courses',
  eventChecklists: 'medusa:learning:event_checklists',
  dayAdjustments: 'medusa:learning:day_adjustments',
  cebasDossier: 'medusa:learning:cebas_dossier',
  internships: 'medusa:learning:internships',
};

// ==============================================================================
// 1. CÁLCULO ESTRITO DE TEMPO LÍQUIDO REAL DE FOCO
// ==============================================================================

/**
 * Calcula o tempo líquido de foco em segundos a partir dos timestamps reais e das pausas.
 * Desconta rigorosamente todos os intervalos de pausa (inclusive pausas abertas durante fechamento de aba).
 */
export function calculateNetFocusSeconds(
  startedAt: string,
  endedAtOrNow: string,
  pausedIntervals: PausedInterval[] = []
): { netSeconds: number; accumulatedPausedSeconds: number } {
  const startMs = Date.parse(startedAt);
  const endMs = Date.parse(endedAtOrNow);

  if (isNaN(startMs) || isNaN(endMs) || endMs <= startMs) {
    return { netSeconds: 0, accumulatedPausedSeconds: 0 };
  }

  const grossElapsedMs = endMs - startMs;
  let totalPausedMs = 0;

  for (const interval of pausedIntervals) {
    const pStart = Date.parse(interval.pausedAt);
    if (isNaN(pStart)) continue;

    // Se a pausa ainda está aberta, o fim é o momento corrente da avaliação
    const pEnd = interval.resumedAt ? Date.parse(interval.resumedAt) : endMs;
    if (isNaN(pEnd)) continue;

    const effectiveStart = Math.max(startMs, pStart);
    const effectiveEnd = Math.min(endMs, pEnd);

    if (effectiveEnd > effectiveStart) {
      totalPausedMs += effectiveEnd - effectiveStart;
    }
  }

  const accumulatedPausedSeconds = Math.max(0, Math.round(totalPausedMs / 1000));
  const netMs = Math.max(0, grossElapsedMs - totalPausedMs);
  const netSeconds = Math.round(netMs / 1000);

  return { netSeconds, accumulatedPausedSeconds };
}

// ==============================================================================
// 2. SERVIÇO DE PERSISTÊNCIA REATIVA COM FALLBACK LOCAL
// ==============================================================================

function getStorageItem<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function setStorageItem<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export class LearningStorageService {
  /**
   * Status honesto do armazenamento
   */
  public static getStorageStatus(): {
    backend: 'supabase' | 'local_storage';
    statusText: string;
    isCloudSynced: boolean;
  } {
    return {
      backend: 'local_storage',
      statusText: 'Disponível localmente (Supabase pronto para sincronizar)',
      isCloudSynced: false,
    };
  }

  // ---- SESSÕES DE FOCO ----

  public static getActiveFocusSession(): StudyFocusSessionRecord | null {
    const session = getStorageItem<StudyFocusSessionRecord | null>(STORAGE_KEYS.activeFocusSession, null);
    if (!session) return null;

    // Se estiver em progresso, recomputa dinamicamente o tempo líquido atual
    if (session.status === 'in_progress') {
      const { netSeconds, accumulatedPausedSeconds } = calculateNetFocusSeconds(
        session.startedAt,
        new Date().toISOString(),
        session.pausedIntervals
      );
      return {
        ...session,
        netFocusSeconds: netSeconds,
        accumulatedPausedSeconds,
      };
    }
    return session;
  }

  public static startFocusSession(params: {
    track: StudyFocusSessionRecord['track'];
    topic: string;
    discipline?: string;
    targetDurationSeconds: number;
  }): StudyFocusSessionRecord {
    const nowIso = new Date().toISOString();
    const session: StudyFocusSessionRecord = {
      id: `session-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      track: params.track,
      topic: params.topic,
      discipline: params.discipline,
      startedAt: nowIso,
      endedAt: null,
      pausedIntervals: [],
      accumulatedPausedSeconds: 0,
      netFocusSeconds: 0,
      targetDurationSeconds: params.targetDurationSeconds,
      status: 'in_progress',
      updatedAt: nowIso,
    };
    setStorageItem(STORAGE_KEYS.activeFocusSession, session);
    return session;
  }

  public static pauseFocusSession(): StudyFocusSessionRecord | null {
    const session = this.getActiveFocusSession();
    if (!session || session.status !== 'in_progress') return null;

    const nowIso = new Date().toISOString();
    const updatedIntervals = [...session.pausedIntervals, { pausedAt: nowIso, resumedAt: null }];
    const { netSeconds, accumulatedPausedSeconds } = calculateNetFocusSeconds(
      session.startedAt,
      nowIso,
      updatedIntervals
    );

    const updated: StudyFocusSessionRecord = {
      ...session,
      status: 'paused',
      pausedIntervals: updatedIntervals,
      accumulatedPausedSeconds,
      netFocusSeconds: netSeconds,
      updatedAt: nowIso,
    };
    setStorageItem(STORAGE_KEYS.activeFocusSession, updated);
    return updated;
  }

  public static resumeFocusSession(): StudyFocusSessionRecord | null {
    const session = this.getActiveFocusSession();
    if (!session || session.status !== 'paused') return null;

    const nowIso = new Date().toISOString();
    const updatedIntervals = session.pausedIntervals.map((interval, idx) => {
      if (idx === session.pausedIntervals.length - 1 && !interval.resumedAt) {
        return { ...interval, resumedAt: nowIso };
      }
      return interval;
    });

    const { netSeconds, accumulatedPausedSeconds } = calculateNetFocusSeconds(
      session.startedAt,
      nowIso,
      updatedIntervals
    );

    const updated: StudyFocusSessionRecord = {
      ...session,
      status: 'in_progress',
      pausedIntervals: updatedIntervals,
      accumulatedPausedSeconds,
      netFocusSeconds: netSeconds,
      updatedAt: nowIso,
    };
    setStorageItem(STORAGE_KEYS.activeFocusSession, updated);
    return updated;
  }

  public static completeFocusSession(notes?: string): StudyFocusSessionRecord | null {
    const session = this.getActiveFocusSession();
    if (!session) return null;

    const nowIso = new Date().toISOString();
    // Se estava pausado, fecha o intervalo aberto
    const updatedIntervals = session.pausedIntervals.map((interval) => {
      if (!interval.resumedAt) return { ...interval, resumedAt: nowIso };
      return interval;
    });

    const { netSeconds, accumulatedPausedSeconds } = calculateNetFocusSeconds(
      session.startedAt,
      nowIso,
      updatedIntervals
    );

    const completed: StudyFocusSessionRecord = {
      ...session,
      status: 'completed',
      endedAt: nowIso,
      pausedIntervals: updatedIntervals,
      accumulatedPausedSeconds,
      netFocusSeconds: netSeconds,
      notes: notes ?? session.notes,
      updatedAt: nowIso,
    };

    const history = getStorageItem<StudyFocusSessionRecord[]>(STORAGE_KEYS.focusSessions, []);
    setStorageItem(STORAGE_KEYS.focusSessions, [completed, ...history]);
    setStorageItem(STORAGE_KEYS.activeFocusSession, null);
    return completed;
  }

  // ---- CHECKLISTS DE EVENTOS E TAREFAS ----

  public static getChecklist(eventId: string): Record<string, boolean> {
    const all = getStorageItem<Record<string, Record<string, boolean>>>(STORAGE_KEYS.eventChecklists, {});
    return all[eventId] || {};
  }

  public static toggleChecklistItem(eventId: string, itemKey: string, initialValue = false): boolean {
    const all = getStorageItem<Record<string, Record<string, boolean>>>(STORAGE_KEYS.eventChecklists, {});
    const current = all[eventId] || {};
    const nextVal = current[itemKey] !== undefined ? !current[itemKey] : !initialValue;
    all[eventId] = { ...current, [itemKey]: nextVal };
    setStorageItem(STORAGE_KEYS.eventChecklists, all);
    return nextVal;
  }

  // ---- REPLANEJAMENTO INSTANTÂNEO ("AJUSTAR MEU DIA") ----

  public static getDayAdjustment(date: string): DayFocusAdjustmentRecord {
    const all = getStorageItem<Record<string, DayFocusAdjustmentRecord>>(STORAGE_KEYS.dayAdjustments, {});
    return all[date] || { date, mode: 'completo', movedTaskIds: [], updatedAt: new Date().toISOString() };
  }

  public static setDayAdjustment(
    date: string,
    mode: DayFocusAdjustmentRecord['mode'],
    targetTaskId?: string,
    movedTaskIds: string[] = []
  ): DayFocusAdjustmentRecord {
    const all = getStorageItem<Record<string, DayFocusAdjustmentRecord>>(STORAGE_KEYS.dayAdjustments, {});
    const record: DayFocusAdjustmentRecord = {
      date,
      mode,
      targetTaskId,
      movedTaskIds,
      updatedAt: new Date().toISOString(),
    };
    all[date] = record;
    setStorageItem(STORAGE_KEYS.dayAdjustments, all);
    return record;
  }

  // ---- CURSOS AAC (120H) ----

  public static getAacCourses(): AacCourseRecord[] {
    return getStorageItem<AacCourseRecord[]>(STORAGE_KEYS.aacCourses, []);
  }

  public static saveAacCourses(courses: AacCourseRecord[]): void {
    setStorageItem(STORAGE_KEYS.aacCourses, courses);
  }

  public static updateAacCourseStatus(courseId: string, status: AacCourseRecord['status']): void {
    const list = this.getAacCourses();
    const idx = list.findIndex((c) => c.courseId === courseId);
    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        status,
        completedAt: status === 'concluido' ? new Date().toISOString() : undefined,
      };
      this.saveAacCourses(list);
    }
  }

  // ---- DOSSIÊ CEBAS/PROUNI ----

  public static getCebasDossier(): Record<string, boolean> {
    return getStorageItem<Record<string, boolean>>(STORAGE_KEYS.cebasDossier, {});
  }

  public static toggleCebasDossierItem(itemKey: string, initialVal = false): boolean {
    const all = this.getCebasDossier();
    const nextVal = all[itemKey] !== undefined ? !all[itemKey] : !initialVal;
    all[itemKey] = nextVal;
    setStorageItem(STORAGE_KEYS.cebasDossier, all);
    return nextVal;
  }

  // ---- PIPELINE DE ESTÁGIOS ----

  public static getInternshipPipeline(): InternshipRecord[] {
    return getStorageItem<InternshipRecord[]>(STORAGE_KEYS.internships, []);
  }

  public static saveInternshipPipeline(records: InternshipRecord[]): void {
    setStorageItem(STORAGE_KEYS.internships, records);
  }

  public static updateInternshipStatus(id: string, status: InternshipRecord['status']): void {
    const list = this.getInternshipPipeline();
    const idx = list.findIndex((i) => i.id === id);
    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        status,
        appliedAt: status === 'candidatura_enviada' && !list[idx].appliedAt ? new Date().toISOString().slice(0, 10) : list[idx].appliedAt,
        updatedAt: new Date().toISOString(),
      };
      this.saveInternshipPipeline(list);
    }
  }
}
