import { describe, expect, it } from 'vitest';
import { bodyReading, createCareEntry, createWorkoutPlanEntry, nextCareDate, numberInRange, restRemaining, startRest } from '../bodyModules';

describe('origem dos dados de Corpo', () => {
  it.each([0, -1, null, undefined, NaN, Infinity, '20'])('não apresenta a leitura do relógio %s como medida', (value) => {
    expect(bodyReading(value, 'watch')).toEqual({ value: null, source: 'missing' });
  });

  it('distingue leitura, registro explícito e estimativa', () => {
    expect(bodyReading(420, 'watch')).toEqual({ value: 420, source: 'watch' });
    expect(bodyReading(0, 'record')).toEqual({ value: 0, source: 'record' });
    expect(bodyReading(7.5, 'estimate')).toEqual({ value: 7.5, source: 'estimate' });
    expect(bodyReading(null, 'estimate')).toEqual({ value: null, source: 'missing' });
  });
});

describe('planejamento semanal', () => {
  it('guarda série, repetição e carga informadas no dia escolhido', () => {
    expect(createWorkoutPlanEntry('id', 'Quarta', ' Remada ', '3', '12', '12,5')).toEqual({
      id: 'id', day: 'Quarta', exercise: 'Remada', sets: 3, reps: 12, loadKg: 12.5,
    });
  });
  it('distingue carga ausente de zero informado', () => {
    expect(createWorkoutPlanEntry('id', 'Segunda', 'Prancha', '2', '4', '')?.loadKg).toBeNull();
    expect(createWorkoutPlanEntry('id', 'Segunda', 'Prancha', '2', '4', '0')?.loadKg).toBe(0);
  });
  it.each([
    ['Feriado', 'Remada', '3', '12', ''],
    ['Segunda', '  ', '3', '12', ''],
    ['Segunda', 'Remada', '0', '12', ''],
    ['Segunda', 'Remada', '3', '1.5', ''],
    ['Segunda', 'Remada', '3', '12', '-1'],
  ] as const)('rejeita uma entrada inválida (%s, %s, %s, %s, %s)', (day, name, sets, reps, load) => {
    expect(createWorkoutPlanEntry('id', day, name, sets, reps, load)).toBeNull();
  });
  it('valida limites e campos numéricos vazios', () => {
    expect(numberInRange('  ', 0, 24)).toBeNull();
    expect(numberInRange('2000', 1, 2000)).toBe(2000);
    expect(numberInRange('2001', 1, 2000)).toBeNull();
  });
});

describe('frequência de cuidados', () => {
  it('começa sem registro e calcula a próxima data após o cuidado', () => {
    const care = createCareEntry('id', 'Capilar', ' Lavar ', '3');
    expect(care).toEqual({ id: 'id', category: 'Capilar', name: 'Lavar', everyDays: 3, lastDone: null });
    expect(nextCareDate(care!.lastDone, care!.everyDays)).toBeNull();
    expect(nextCareDate('2026-12-30', care!.everyDays)).toBe('2027-01-02');
    expect(nextCareDate('2028-02-28', 1)).toBe('2028-02-29');
  });

  it.each([['Capilar', '', '3'], ['Pessoal', 'Lavar', '0'], ['Pessoal', 'Lavar', '366'], ['Outro', 'Lavar', '3']])(
    'rejeita cuidado inválido (%s, %s, %s)', (category, name, days) => {
      expect(createCareEntry('id', category, name, days)).toBeNull();
    },
  );
});

describe('cronômetro de descanso', () => {
  it('recalcula o restante pelo relógio depois de uma suspensão', () => {
    const deadline = startRest(60, 40_000);
    expect(deadline).toBe(100_000);
    expect(restRemaining(deadline!, 40_000)).toBe(60);
    expect(restRemaining(deadline!, 99_900)).toBe(1);
    expect(restRemaining(deadline!, 100_000)).toBe(0);
    expect(restRemaining(deadline!, 180_000)).toBe(0);
  });

  it.each([0, -4, 1.1, 3601, NaN, Infinity])('rejeita duração inválida de %s segundos', (seconds) => {
    expect(startRest(seconds, 40_000)).toBeNull();
  });
});
