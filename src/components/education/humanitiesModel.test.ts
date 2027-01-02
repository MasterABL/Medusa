import { describe, expect, it } from 'vitest';
import { gradeHumanities, humanitiesTopics, urbanTravelMinutes, type HumanitiesTopic } from './humanitiesModel';
import { enemLessonLabs, enemLessonReadiness } from './labs/enemLabPolicy';

describe('Laboratórios de Humanas', () => {
  const topics: HumanitiesTopic[] = ['contratualismo', 'era-vargas', 'urbanizacao'];
  it.each(topics)('%s vincula somente seu laboratório e explica as respostas', topic => {
    expect(enemLessonLabs('enem-v2-' + topic)).toEqual([topic]);
    expect(enemLessonReadiness('enem-v2-' + topic)).toBe('available');
    expect(humanitiesTopics[topic].cases).toHaveLength(3);
    humanitiesTopics[topic].cases.forEach((item, index) => {
      expect(item.options).toHaveLength(3);
      expect(item.explanation.length).toBeGreaterThan(20);
      expect(item.options.filter((_, answer) => gradeHumanities(topic, index, answer))).toHaveLength(1);
      expect(gradeHumanities(topic, index, item.correct)).toBe(true);
    });
    expect(gradeHumanities(topic, -1, 0)).toBe(false);
    expect(gradeHumanities(topic, 99, 0)).toBe(false);
  });
  it('calcula deslocamento em minutos com espera e conexões', () => {
    expect(urbanTravelMinutes(12, 24, 10, 5)).toBe(45);
    expect(urbanTravelMinutes(24, 24, 10, 5)).toBe(75);
    expect(urbanTravelMinutes(12, 48, 10, 5)).toBe(30);
    expect(urbanTravelMinutes(12, 0, 10, 5)).toBeNull();
    expect(urbanTravelMinutes(-1, 24, 10, 5)).toBeNull();
    expect(urbanTravelMinutes(12, 24, NaN, 5)).toBeNull();
  });
});
