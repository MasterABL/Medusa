import { expect, it } from 'vitest';
import { curveY, lessonLab, stretchCm } from './model';
it('converte deformação para cm e respeita rigidez', () => {
  expect(stretchCm(0,50)).toBe(0);
  expect(stretchCm(4,100)).toBe(4);
  expect(stretchCm(4,200)).toBe(2);
});
it('move o vértice e inverte a concavidade', () => {
  expect(curveY(-2,1,1)).toBe(0);
  expect(curveY(-2,-1,1)).toBe(-8);
  expect(curveY(0,1,0)).toBe(0);
});
it('apresenta experimentos pelo tema', () => {
  expect(lessonLab('Lei de Hooke')).toBe('spring');
  expect(lessonLab('Função do 2º grau')).toBe('curve');
  expect(lessonLab('Ecossistemas')).toBeNull();
});
