import { describe, expect, it } from 'vitest';
import { ADM_FINANCAS_LESSONS } from './admFinancasLessons';
import { ADM_DEMANDA_LESSONS } from './admDemandaLessons';
import { ADM_PRODUCAO_LESSONS } from './admProducaoLessons';
import { ADM_PSICOLOGIA_LESSONS } from './admPsicologiaLessons';
import { ADM_TRANSVERSAIS_LESSONS } from './admTransversaisLessons';
import type { RichModuleLesson } from '../admRealLessons';

const EMOJI_RE = /[\u2600-\u27BF]|[\uD83C-\uDBFF][\uDC00-\uDFFF]|\uFE0F/;

const ALL_FACULTY_GROUPS: Array<{ name: string; lessons: Record<string, RichModuleLesson> }> = [
  { name: 'Demonstrações Financeiras', lessons: ADM_FINANCAS_LESSONS },
  { name: 'Gestão da Demanda e Estoques', lessons: ADM_DEMANDA_LESSONS },
  { name: 'Administração da Produção', lessons: ADM_PRODUCAO_LESSONS },
  { name: 'Psicologia do Trabalho', lessons: ADM_PSICOLOGIA_LESSONS },
  { name: 'Temas Transversais', lessons: ADM_TRANSVERSAIS_LESSONS },
];

describe('Revisão pedagógica das aulas da Faculdade (29/12/2026)', () => {
  it('mantém todas as 28 unidades com gabarito válido, opções sem duplicação e sem emojis', () => {
    let totalModules = 0;
    let totalExercises = 0;

    for (const group of ALL_FACULTY_GROUPS) {
      for (const [key, lesson] of Object.entries(group.lessons)) {
        totalModules++;
        expect(lesson.moduleId).toBe(key);
        expect(lesson.writtenLesson.intro.length).toBeGreaterThan(30);
        expect(lesson.writtenLesson.blocks.length).toBeGreaterThanOrEqual(1);
        expect(lesson.exercises.length).toBeGreaterThanOrEqual(1);
        expect(EMOJI_RE.test(lesson.topic)).toBe(false);
        expect(EMOJI_RE.test(lesson.writtenLesson.intro)).toBe(false);

        for (const ex of lesson.exercises) {
          totalExercises++;
          const optionIds = ex.options.map((o) => o.id);
          expect(new Set(optionIds).size).toBe(ex.options.length);
          expect(optionIds).toContain(ex.correctOptionId);
          const optionTexts = ex.options.map((o) => o.text.trim().toLowerCase());
          expect(new Set(optionTexts).size).toBe(ex.options.length);
          expect(ex.explanation.length).toBeGreaterThan(15);
        }
      }
    }

    // Distribuição real de gabaritos em TODAS as 5 disciplinas (nenhuma disciplina pode ficar só na letra A)
    for (const group of ALL_FACULTY_GROUPS) {
      const letters = Object.values(group.lessons).flatMap((l) =>
        l.exercises.map((e) => e.options.find((o) => o.id === e.correctOptionId)?.letter),
      );
      expect(new Set(letters).size, `${group.name} precisa ter gabaritos distribuídos`).toBeGreaterThanOrEqual(3);
    }
    expect(totalModules).toBe(28);
    expect(totalExercises).toBeGreaterThanOrEqual(58);
  });

  it('aprofundou FIN U1 e U2 (estudo de hoje 16h35/18h35) com 4 blocos escritos, 4 flashcards e 3 questões cada', () => {
    for (const id of ['fin-mod-1', 'fin-mod-2']) {
      const lesson = ADM_FINANCAS_LESSONS[id];
      expect(lesson).toBeDefined();
      expect(lesson.writtenLesson.blocks.length).toBeGreaterThanOrEqual(4);
      expect(lesson.flashcards.length).toBeGreaterThanOrEqual(4);
      expect(lesson.exercises.length).toBeGreaterThanOrEqual(3);
    }
    // Distribuição real de gabaritos em FIN (não tudo letra A)
    const finLetters = Object.values(ADM_FINANCAS_LESSONS).flatMap((l) =>
      l.exercises.map((e) => e.options.find((o) => o.id === e.correctOptionId)?.letter),
    );
    expect(new Set(finLetters).size).toBeGreaterThanOrEqual(3);
  });
});
