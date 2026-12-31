import { describe, expect, it } from 'vitest';
import {
  calculateCleanerProduction,
  calculateLineBalance,
  calculateMrpExplosion,
  calculatePerformanceFromFourVs,
  calculatePertCpm,
  OPERATION_PRESETS,
} from './producaoModel';

describe('producaoModel — modelos matemáticos de Administração da Produção (U2–U6)', () => {
  it('U2: 4 Vs traduzem alto volume/baixa variedade em vantagem de Custo e alta variedade em Flexibilidade', () => {
    const fastFood = calculatePerformanceFromFourVs(OPERATION_PRESETS.fastfood.vs);
    const alfaiate = calculatePerformanceFromFourVs(OPERATION_PRESETS.alfaiate.vs);
    expect(fastFood.custo).toBeGreaterThan(alfaiate.custo);
    expect(alfaiate.flexibilidade).toBeGreaterThan(fastFood.flexibilidade);
  });

  it('U4: MRP explode demanda de bicicletas descontando estoques e retrocedendo Lead Time', () => {
    const res = calculateMrpExplosion(80, 10, 30, 20, 6);
    expect(res.frames.gross).toBe(80);
    expect(res.frames.net).toBe(70);
    expect(res.frames.releaseWeek).toBe(4);
    expect(res.wheels.gross).toBe(160);
    expect(res.wheels.net).toBe(130);
    expect(res.tires.net).toBe(110);
  });

  it('U5a: PERT-CPM identifica caminho crítico e folga exata', () => {
    const topCrit = calculatePertCpm(6, 4); // top=2+6+3=11, bot=2+4+4=10
    expect(topCrit.projectDays).toBe(11);
    expect(topCrit.topIsCritical).toBe(true);
    expect(topCrit.slackBot).toBe(1);

    const botCrit = calculatePertCpm(4, 7); // top=9, bot=13
    expect(botCrit.projectDays).toBe(13);
    expect(botCrit.botIsCritical).toBe(true);
    expect(botCrit.slackTop).toBe(4);
  });

  it('U5b: Balanceamento de linha calcula Takt Time, gargalo e limita WIP no modo Pull', () => {
    const push = calculateLineBalance(420, 70, [4.0, 7.0, 4.5], 'push');
    const pull = calculateLineBalance(420, 70, [4.0, 7.0, 4.5], 'pull');
    expect(push.taktTime).toBe(6);
    expect(push.bottleneckIndex).toBe(1);
    expect(push.maxCapacity).toBe(60);
    expect(push.meetsDemand).toBe(false);
    expect(push.wipBeforeB).toBeGreaterThan(pull.wipBeforeB);
  });

  it('U6: Produção mais Limpa (P+L) reduz resíduo descartado e gera economia direta vs. Fim-de-Tubo', () => {
    const pl = calculateCleanerProduction(500, 40, 50, 18);
    expect(pl.preventedKg).toBe(200);
    expect(pl.reusedKg).toBe(150);
    expect(pl.disposedKg).toBe(150);
    expect(pl.savingsBrl).toBe(6300);
  });
});
