import { describe, expect, it } from 'vitest';
import { contourLevels, contourRadius } from './contourModel';
import { CARTOGRAPHY_ID, cartographyLesson, cartographyModule } from './lessons/cartographyLesson';
import { enemLessonLabs } from './labs/enemLabPolicy';
describe('Curvas de nível',()=>{
  it('reduz o raio das curvas com o aumento da altitude',()=>{
    const levels=contourLevels(1);
    expect(levels).toHaveLength(4);
    expect(levels[0].radius).toBeGreaterThan(levels[3].radius);
    expect(contourRadius(0)).toBeNull();
    expect(contourRadius(5)).toBeNull();
  });
  it('respeita a equidistância e os limites',()=>{
    expect(contourLevels(.5)).toHaveLength(9);
    expect(contourLevels(2)).toHaveLength(2);
    expect(contourLevels(NaN)).toEqual([]);
    expect(contourLevels(0)).toEqual([]);
  });
  it('registra aula e laboratório pelo mesmo ID',()=>{
    expect(cartographyModule.id).toBe(CARTOGRAPHY_ID);
    expect(cartographyLesson.moduleId).toBe(CARTOGRAPHY_ID);
    expect(enemLessonLabs(CARTOGRAPHY_ID)).toEqual(['cartografia']);
  });
});
