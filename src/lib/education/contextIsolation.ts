import type {
  DisciplineChip,
  LessonViewMode,
  StudyNote,
  StudyNoteScope,
  StudyTrack,
} from '@/components/education/types';
import { TRACK_DEFINITIONS } from '@/components/education/educationFixtures';
import { ADM_REAL_LESSONS } from '@/components/education/admRealLessons';
import { ADM_PRODUCAO_LESSONS } from '@/components/education/lessons/admProducaoLessons';
import { ADM_DEMANDA_LESSONS } from '@/components/education/lessons/admDemandaLessons';
import { ADM_PSICOLOGIA_LESSONS } from '@/components/education/lessons/admPsicologiaLessons';
import { ADM_FINANCAS_LESSONS } from '@/components/education/lessons/admFinancasLessons';
import { ADM_TRANSVERSAIS_LESSONS } from '@/components/education/lessons/admTransversaisLessons';
import { ENEM_REAL_LESSONS } from '@/components/education/lessons/enemRealLessons';
import { ENGLISH_REAL_LESSONS } from '@/components/education/lessons/englishRealLessons';

export interface LastOpenedLessonSnapshot {
  track: StudyTrack;
  moduleId: string;
  discipline: string;
  topic: string;
  viewMode: LessonViewMode;
  updatedAt?: string;
}

export interface InterruptedSessionSnapshot {
  track: StudyTrack;
  moduleId?: string | null;
  currentTimeSeconds: number;
  viewMode: LessonViewMode;
  updatedAt?: string;
}

export type LastOpenedLessonsByTrack = Partial<Record<StudyTrack, LastOpenedLessonSnapshot>>;
export type InterruptedSessionsByTrack = Partial<Record<StudyTrack, InterruptedSessionSnapshot>>;

export const LAST_OPENED_BY_TRACK_KEY = 'medusa_last_opened_lessons_by_track_v2';
export const LEGACY_LAST_OPENED_KEY = 'medusa_last_opened_lesson_v1';
export const INTERRUPTED_BY_TRACK_KEY = 'medusa_edu_interrupted_by_track_v3';
export const LEGACY_INTERRUPTED_KEY = 'medusa_edu_interrupted_v2';

const FACULDADE_LESSON_IDS = new Set<string>([
  ...Object.keys(ADM_PRODUCAO_LESSONS),
  ...Object.keys(ADM_DEMANDA_LESSONS),
  ...Object.keys(ADM_PSICOLOGIA_LESSONS),
  ...Object.keys(ADM_FINANCAS_LESSONS),
  ...Object.keys(ADM_TRANSVERSAIS_LESSONS),
]);

const ENEM_LESSON_IDS = new Set<string>(Object.keys(ENEM_REAL_LESSONS));
const ENGLISH_LESSON_IDS = new Set<string>(Object.keys(ENGLISH_REAL_LESSONS));

export function isValidStudyTrack(value: unknown): value is StudyTrack {
  return value === 'faculdade' || value === 'ingles' || value === 'vestibular';
}

/**
 * Determina a qual trilha (Faculdade, Inglês ou ENEM) um moduleId pertence.
 * Garante que um módulo de Faculdade nunca seja aberto sob a trilha Inglês ou vice-versa.
 */
export function getModuleTrack(
  moduleId: string | null | undefined,
  extraDisciplines: DisciplineChip[] = [],
): StudyTrack | null {
  if (!moduleId) return null;
  if (ENGLISH_LESSON_IDS.has(moduleId)) return 'ingles';
  if (ENEM_LESSON_IDS.has(moduleId)) return 'vestibular';
  if (FACULDADE_LESSON_IDS.has(moduleId)) return 'faculdade';

  const facDisciplines = [...(TRACK_DEFINITIONS.faculdade.disciplines ?? []), ...extraDisciplines];
  if (facDisciplines.some((d) => d.content.some((m) => m.id === moduleId))) return 'faculdade';
  if (TRACK_DEFINITIONS.faculdade.modules.some((m) => m.id === moduleId)) return 'faculdade';
  if (TRACK_DEFINITIONS.ingles.modules.some((m) => m.id === moduleId)) return 'ingles';
  if (TRACK_DEFINITIONS.vestibular.modules.some((m) => m.id === moduleId)) return 'vestibular';

  if (moduleId.startsWith('eng-')) return 'ingles';
  if (moduleId.startsWith('enem-')) return 'vestibular';
  if (
    moduleId.startsWith('fac-') ||
    moduleId.startsWith('dem-') ||
    moduleId.startsWith('psi-') ||
    moduleId.startsWith('fin-') ||
    moduleId.startsWith('trn-')
  ) {
    return 'faculdade';
  }
  return null;
}

export function isModuleInTrack(
  moduleId: string | null | undefined,
  track: StudyTrack,
  extraDisciplines: DisciplineChip[] = [],
): boolean {
  if (!moduleId) return false;
  return getModuleTrack(moduleId, extraDisciplines) === track;
}

/**
 * Resolve o módulo efetivo para a trilha ativa, rejeitando qualquer moduleId órfão ou de outra trilha.
 */
export function resolveTrackModuleId(params: {
  track: StudyTrack;
  activeModuleId: string | null | undefined;
  faculdadeDisciplineCode?: string;
  facultyExtraDisciplines?: DisciplineChip[];
}): string | null {
  const { track, activeModuleId, faculdadeDisciplineCode, facultyExtraDisciplines = [] } = params;

  if (
    activeModuleId &&
    ADM_REAL_LESSONS[activeModuleId] &&
    isModuleInTrack(activeModuleId, track, facultyExtraDisciplines)
  ) {
    return activeModuleId;
  }

  const baseTrackDef = TRACK_DEFINITIONS[track];
  if (track === 'faculdade') {
    const allDisciplines = [...(baseTrackDef.disciplines ?? []), ...facultyExtraDisciplines];
    const disc = allDisciplines.find((d) => d.code === faculdadeDisciplineCode) ?? allDisciplines[0];
    const inProg = disc?.content.find((m) => m.status === 'in_progress') ?? disc?.content[0];
    if (inProg && ADM_REAL_LESSONS[inProg.id] && isModuleInTrack(inProg.id, 'faculdade', facultyExtraDisciplines)) {
      return inProg.id;
    }
    return 'fac-mod-3';
  }

  const firstTrackMod =
    baseTrackDef.modules.find((m) => m.status === 'in_progress') ?? baseTrackDef.modules[0];
  if (firstTrackMod && ADM_REAL_LESSONS[firstTrackMod.id] && isModuleInTrack(firstTrackMod.id, track)) {
    return firstTrackMod.id;
  }

  if (track === 'ingles') {
    return Object.keys(ENGLISH_REAL_LESSONS)[0] ?? null;
  }
  if (track === 'vestibular') {
    return Object.keys(ENEM_REAL_LESSONS)[0] ?? null;
  }
  return null;
}

/**
 * Sanitiza um snapshot de "Último estudo" garantindo que o módulo realmente pertence à trilha registrada.
 */
export function sanitizeLastOpenedSnapshot(
  raw: unknown,
  extraDisciplines: DisciplineChip[] = [],
): LastOpenedLessonSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const moduleId = typeof obj.moduleId === 'string' ? obj.moduleId : '';
  const declaredTrack = isValidStudyTrack(obj.track) ? obj.track : null;
  const realTrack = getModuleTrack(moduleId, extraDisciplines);
  const effectiveTrack = realTrack ?? declaredTrack;
  if (!effectiveTrack || !moduleId) return null;
  if (realTrack && declaredTrack && realTrack !== declaredTrack) {
    // Corrige contaminação cruzada legada atribuindo à trilha verdadeira do módulo
    return {
      track: realTrack,
      moduleId,
      discipline: typeof obj.discipline === 'string' ? obj.discipline : ADM_REAL_LESSONS[moduleId]?.discipline ?? '',
      topic: typeof obj.topic === 'string' ? obj.topic : ADM_REAL_LESSONS[moduleId]?.topic ?? '',
      viewMode:
        obj.viewMode === 'aula' || obj.viewMode === 'aula-resumo' || obj.viewMode === 'resumo'
          ? obj.viewMode
          : 'aula-resumo',
      updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : undefined,
    };
  }
  return {
    track: effectiveTrack,
    moduleId,
    discipline: typeof obj.discipline === 'string' ? obj.discipline : '',
    topic: typeof obj.topic === 'string' ? obj.topic : '',
    viewMode:
      obj.viewMode === 'aula' || obj.viewMode === 'aula-resumo' || obj.viewMode === 'resumo'
        ? obj.viewMode
        : 'aula-resumo',
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : undefined,
  };
}

export function loadLastOpenedLessonsByTrack(
  storage: Pick<Storage, 'getItem'> | null | undefined,
  extraDisciplines: DisciplineChip[] = [],
): LastOpenedLessonsByTrack {
  const result: LastOpenedLessonsByTrack = {};
  if (!storage) return result;
  try {
    const rawV2 = storage.getItem(LAST_OPENED_BY_TRACK_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object') {
        for (const value of Object.values(parsed)) {
          const snap = sanitizeLastOpenedSnapshot(value, extraDisciplines);
          if (snap) result[snap.track] = snap;
        }
      }
    }
    const rawLegacy = storage.getItem(LEGACY_LAST_OPENED_KEY);
    if (rawLegacy) {
      const legacySnap = sanitizeLastOpenedSnapshot(JSON.parse(rawLegacy), extraDisciplines);
      if (legacySnap && !result[legacySnap.track]) {
        result[legacySnap.track] = legacySnap;
      }
    }
  } catch {
    // mantém o que já foi recuperado
  }
  return result;
}

export function sanitizeInterruptedSession(
  raw: unknown,
  extraDisciplines: DisciplineChip[] = [],
): InterruptedSessionSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const moduleId = typeof obj.moduleId === 'string' ? obj.moduleId : null;
  const declaredTrack = isValidStudyTrack(obj.track) ? obj.track : null;
  const realTrack = getModuleTrack(moduleId, extraDisciplines);
  const effectiveTrack = realTrack ?? declaredTrack;
  if (!effectiveTrack) return null;
  return {
    track: effectiveTrack,
    moduleId: realTrack && declaredTrack && realTrack !== declaredTrack ? moduleId : moduleId,
    currentTimeSeconds: typeof obj.currentTimeSeconds === 'number' && Number.isFinite(obj.currentTimeSeconds)
      ? Math.max(0, Math.floor(obj.currentTimeSeconds))
      : 0,
    viewMode:
      obj.viewMode === 'aula' || obj.viewMode === 'aula-resumo' || obj.viewMode === 'resumo'
        ? obj.viewMode
        : 'aula-resumo',
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : undefined,
  };
}

export function loadInterruptedSessionsByTrack(
  storage: Pick<Storage, 'getItem'> | null | undefined,
  extraDisciplines: DisciplineChip[] = [],
): InterruptedSessionsByTrack {
  const result: InterruptedSessionsByTrack = {};
  if (!storage) return result;
  try {
    const rawV3 = storage.getItem(INTERRUPTED_BY_TRACK_KEY);
    if (rawV3) {
      const parsed = JSON.parse(rawV3) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object') {
        for (const value of Object.values(parsed)) {
          const snap = sanitizeInterruptedSession(value, extraDisciplines);
          if (snap) result[snap.track] = snap;
        }
      }
    }
    const rawLegacy = storage.getItem(LEGACY_INTERRUPTED_KEY);
    if (rawLegacy) {
      const legacySnap = sanitizeInterruptedSession(JSON.parse(rawLegacy), extraDisciplines);
      if (legacySnap && !result[legacySnap.track]) {
        result[legacySnap.track] = legacySnap;
      }
    }
  } catch {
    // mantém o que já foi recuperado
  }
  return result;
}

/**
 * Normaliza anotações preservando 100% das notas legadas (sem apagar nada).
 * Notas antigas sem escopo/módulo são explicitamente classificadas como `global`.
 */
export function normalizeStudyNote(note: StudyNote): StudyNote {
  if (note.scope === 'global' || note.scope === 'lesson') {
    return note;
  }
  const inferredScope: StudyNoteScope = note.track || note.moduleId ? 'lesson' : 'global';
  return {
    ...note,
    scope: inferredScope,
  };
}

export interface StudyNoteContext {
  track: StudyTrack;
  moduleId?: string | null;
  discipline?: string;
}

export interface PartitionedStudyNotes {
  lessonNotes: StudyNote[];
  globalNotes: StudyNote[];
}

/**
 * Separa notas específicas da aula/disciplina atual das notas globais.
 * Nunca exibe uma nota de Faculdade dentro de Inglês ou ENEM, nem apaga notas existentes.
 */
export function partitionStudyNotes(
  notes: StudyNote[],
  ctx: StudyNoteContext,
): PartitionedStudyNotes {
  const lessonNotes: StudyNote[] = [];
  const globalNotes: StudyNote[] = [];

  for (const raw of notes) {
    const note = normalizeStudyNote(raw);
    if (note.scope === 'global') {
      globalNotes.push(note);
      continue;
    }

    if (note.track && note.track !== ctx.track) {
      continue;
    }

    if (ctx.moduleId && note.moduleId) {
      if (note.moduleId === ctx.moduleId) {
        lessonNotes.push(note);
      }
      continue;
    }

    if (ctx.discipline && note.discipline && note.discipline === ctx.discipline) {
      lessonNotes.push(note);
    }
  }

  return { lessonNotes, globalNotes };
}

/**
 * Gera uma chave estável de contexto para isolar o histórico do Tutor IA por trilha e aula.
 */
export function buildStudyTutorContextKey(
  track: StudyTrack,
  moduleId?: string | null,
  discipline?: string,
): string {
  const target = moduleId || (discipline ? discipline.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'default');
  return `edu:${track}:${target}`;
}
