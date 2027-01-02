import { describe, expect, it } from 'vitest';
import { rainfallPartition } from './hydrologyModel';
import { HYDROLOGY_ID, hydrologyLesson, hydrologyModule } from './lessons/hydrologyLesson';
import { enemLessonLabs } from './labs/enemLabPolicy';
describe('Ciclo hidrológico', () => {
  it('mantém o balanço da chuva no modelo simplificado', () => {
    expect(rainfallPartition(40, 25)).toEqual({ infiltration: 25, runoff: 15 });
    expect(rainfallPartition(10, 25)).toEqual({ infiltration: 10, runoff: 0 });
    expect(rainfallPartition(40, 0)).toEqual({ infiltration: 0, runoff: 40 });
    expect(rainfallPartition(-1, 2)).toBeNull();
    expect(rainfallPartition(2, NaN)).toBeNull();
  });
  it('preserva o vínculo do módulo e o gabarito', () => {
    expect(hydrologyModule.id).toBe(HYDROLOGY_ID);
    expect(hydrologyLesson.moduleId).toBe(HYDROLOGY_ID);
    expect(enemLessonLabs(HYDROLOGY_ID)).toEqual(['hidrologia']);
    const question = hydrologyLesson.exercises[0];
    expect(question.options.filter(o => o.id === question.correctOptionId)).toHaveLength(1);
  });
});
