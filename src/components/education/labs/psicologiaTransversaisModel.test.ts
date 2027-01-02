import { describe, expect, it } from 'vitest';
import {
  evaluateAdamsEquity,
  evaluateHerzberg,
  evaluateIpm,
  evaluateLeadershipGrid,
  evaluatePreventionBalance,
  evaluateWorkStrain,
} from './psicologiaTransversaisModel';

describe('psicologiaTransversaisModel — Psicologia (U2–U6) e Transversais (U1–U4)', () => {
  it('PSIC U3a: Herzberg distingue ausência de insatisfação (higiênicos) de motivação real', () => {
    const neutral = evaluateHerzberg(85, 25);
    expect(neutral.dissatisfaction).toContain('Sem Insatisfação');
    expect(neutral.motivation).toContain('Sem Motivação');
    expect(neutral.isHealthy).toBe(false);

    const healthy = evaluateHerzberg(85, 85);
    expect(healthy.isHealthy).toBe(true);
  });

  it('PSIC U3b: Teoria da Equidade de Adams detecta iniquidade negativa e equidade', () => {
    expect(evaluateAdamsEquity(50, 90, 80, 70).status).toBe('sub');
    expect(evaluateAdamsEquity(70, 70, 70, 70).status).toBe('equidade');
  });

  it('PSIC U4: Grid Gerencial 9x9 classifica corretamente os 5 estilos de Blake & Mouton', () => {
    expect(evaluateLeadershipGrid(9, 9).code).toBe('(9,9)');
    expect(evaluateLeadershipGrid(9, 1).code).toBe('(9,1)');
    expect(evaluateLeadershipGrid(1, 9).code).toBe('(1,9)');
    expect(evaluateLeadershipGrid(1, 1).code).toBe('(1,1)');
    expect(evaluateLeadershipGrid(5, 5).code).toBe('(5,5)');
  });

  it('PSIC U5: Psicodinâmica (Dejours) reduz carga de estresse quando autonomia e reconhecimento sobem', () => {
    const burnout = evaluateWorkStrain(90, 10, 10);
    const prazer = evaluateWorkStrain(55, 85, 80);
    expect(burnout.zone).toBe('burnout');
    expect(prazer.zone).toBe('prazer');
  });

  it('TRANSV U1: IPM classifica pobreza multidimensional além da renda (>= 33% de privações)', () => {
    expect(evaluateIpm([false, true, true, false, false, false]).isMultidimensionallyPoor).toBe(true);
    expect(evaluateIpm([false, false, false, false, false, false]).ipmPct).toBe(0);
  });

  it('TRANSV U4: Balança de prevenção eleva proteção com fatores protetores e rede pública', () => {
    expect(evaluatePreventionBalance(85, 25).level).toBe('alta');
    expect(evaluatePreventionBalance(20, 85).level).toBe('vulneravel');
  });
});
