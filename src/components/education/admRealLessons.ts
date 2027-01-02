import { ExerciseQuestion, LiveSummaryPoint, WrittenLesson } from './types';
import { ADM_PRODUCAO_LESSONS } from './lessons/admProducaoLessons';
import { ADM_DEMANDA_LESSONS } from './lessons/admDemandaLessons';
import { ADM_PSICOLOGIA_LESSONS } from './lessons/admPsicologiaLessons';
import { ADM_FINANCAS_LESSONS } from './lessons/admFinancasLessons';
import { ADM_TRANSVERSAIS_LESSONS } from './lessons/admTransversaisLessons';
import { ENEM_EXPANSION_LESSONS } from './lessons/enemExpansionLessons';
import { ENEM_REAL_LESSONS } from './lessons/enemRealLessons';
import { ENGLISH_REAL_LESSONS } from './lessons/englishRealLessons';
import { CARTOGRAPHY_ID, cartographyLesson } from './lessons/cartographyLesson';

export interface RichModuleLesson {
  moduleId: string;
  disciplineCode: string;
  discipline: string;
  topic: string;
  estimatedDuration: string;
  youtubeQuery: string;
  /** Fonte oficial verificada (ex.: PDF Cruzeiro do Sul, Raio X SAS/Inep, Cambridge EGP CEFR) */
  sourceVerification?: string;
  sessionObjective: string;
  /** Analogia simples do dia a dia para fixar a ideia central em 15 segundos */
  simpleAnalogy: string;
  /** Dica prática de prova (A1/A2, ENEM ou Cambridge CEFR) */
  examTip: string;
  summaryPoints: LiveSummaryPoint[];
  writtenLesson: WrittenLesson;
  flashcards: Array<{ front: string; back: string }>;
  exercises: ExerciseQuestion[];
  showOperationsLab?: boolean;
}

/**
 * Catálogo unificado com 40 unidades reais e verificadas:
 * - 28 unidades de Administração 2026/2 (PDFs oficiais Cruzeiro do Sul Virtual)
 * - 6 unidades ENEM de alta incidência (Raio X SAS Educação 2009–2024 + Matriz/Cartilha Inep)
 * - 6 unidades Inglês A2→B2 (Cambridge English Grammar Profile + Council of Europe CEFR)
 */
export const ADM_REAL_LESSONS: Record<string, RichModuleLesson> = {
  [CARTOGRAPHY_ID]: cartographyLesson,
  ...ADM_PRODUCAO_LESSONS,
  ...ADM_DEMANDA_LESSONS,
  ...ADM_PSICOLOGIA_LESSONS,
  ...ADM_FINANCAS_LESSONS,
  ...ADM_TRANSVERSAIS_LESSONS,
  ...ENEM_REAL_LESSONS,
  ...ENEM_EXPANSION_LESSONS,
  ...ENGLISH_REAL_LESSONS,
};

export function getRealModuleLesson(moduleId: string | null | undefined): RichModuleLesson | null {
  if (!moduleId) return null;
  return ADM_REAL_LESSONS[moduleId] || null;
}
