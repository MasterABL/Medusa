import { ExerciseQuestion, LiveSummaryPoint, WrittenLesson } from './types';
import { ADM_PRODUCAO_LESSONS } from './lessons/admProducaoLessons';
import { ADM_DEMANDA_LESSONS } from './lessons/admDemandaLessons';
import { ADM_PSICOLOGIA_LESSONS } from './lessons/admPsicologiaLessons';
import { ADM_FINANCAS_LESSONS } from './lessons/admFinancasLessons';
import { ADM_TRANSVERSAIS_LESSONS } from './lessons/admTransversaisLessons';

export interface RichModuleLesson {
  moduleId: string;
  disciplineCode: string;
  discipline: string;
  topic: string;
  estimatedDuration: string;
  youtubeQuery: string;
  sessionObjective: string;
  /** Analogia simples do dia a dia para fixar a ideia central em 15 segundos */
  simpleAnalogy: string;
  /** Dica prática de prova A1/A2 da Cruzeiro do Sul */
  examTip: string;
  summaryPoints: LiveSummaryPoint[];
  writtenLesson: WrittenLesson;
  flashcards: Array<{ front: string; back: string }>;
  exercises: ExerciseQuestion[];
  showOperationsLab?: boolean;
}

/**
 * Catálogo completo com TODAS as 28 unidades reais extraídas dos PDFs oficiais
 * do semestre 2026/2 de Administração (Cruzeiro do Sul Virtual):
 * - Administração da Produção e Operações (Unidades I–VI)
 * - Gestão da Demanda e dos Estoques (Unidades I–VI)
 * - Psicologia do Trabalho (Unidades I–VI)
 * - Estrutura das Demonstrações Financeiras (Unidades I–VI)
 * - Temas Transversais (Unidades I–IV)
 */
export const ADM_REAL_LESSONS: Record<string, RichModuleLesson> = {
  ...ADM_PRODUCAO_LESSONS,
  ...ADM_DEMANDA_LESSONS,
  ...ADM_PSICOLOGIA_LESSONS,
  ...ADM_FINANCAS_LESSONS,
  ...ADM_TRANSVERSAIS_LESSONS,
};

export function getRealModuleLesson(moduleId: string | null | undefined): RichModuleLesson | null {
  if (!moduleId) return null;
  return ADM_REAL_LESSONS[moduleId] || null;
}
