import { describe, expect, it } from 'vitest';
import {
  INVENTORY_AUDIT_SKUS,
  WAREHOUSE_STAGES,
  calculateInventoryAccuracy,
  evaluateForkliftPose,
  getNextStageProgress,
} from './warehouseModel';

describe('warehouseModel (Piloto 3D Depósito Curva ABC — dem-mod-5)', () => {
  it('mantém trajetória contínua da empilhadeira dentro dos limites do corredor sem teleporte nem colisão', () => {
    let prevX: number | null = null;
    for (let i = 0; i <= 100; i += 1) {
      const p = i / 100;
      const pose = evaluateForkliftPose(p);
      expect(pose.x).toBeGreaterThanOrEqual(-3.2001);
      expect(pose.x).toBeLessThanOrEqual(-1.0499);
      expect(pose.forkLiftZ).toBeGreaterThanOrEqual(0);
      expect(pose.forkLiftZ).toBeLessThanOrEqual(0.25);
      if (prevX !== null) {
        // Sem saltos bruscos (teleporte) entre amostras consecutivas de 1%
        expect(Math.abs(pose.x - prevX)).toBeLessThan(0.15);
      }
      prevX = pose.x;
    }
  });

  it('percorre as 4 etapas em ordem (Recebimento -> Armazenamento -> Separação -> Expedição) e faz replay limpo', () => {
    expect(evaluateForkliftPose(WAREHOUSE_STAGES[0].progressTarget).stage).toBe('recebimento');
    expect(evaluateForkliftPose(WAREHOUSE_STAGES[1].progressTarget).stage).toBe('armazenamento');
    expect(evaluateForkliftPose(WAREHOUSE_STAGES[2].progressTarget).stage).toBe('separacao');
    expect(evaluateForkliftPose(WAREHOUSE_STAGES[3].progressTarget).stage).toBe('expedicao');

    const p1 = getNextStageProgress(0);
    expect(p1).toBe(WAREHOUSE_STAGES[1].progressTarget);
    const pReplay = getNextStageProgress(1);
    expect(pReplay).toBe(0);
  });

  it('calcula acuracidade real do inventário rotativo conforme divergências são auditadas e ajustadas', () => {
    const start = calculateInventoryAccuracy(INVENTORY_AUDIT_SKUS, []);
    expect(start.accurateCount).toBe(2);
    expect(start.totalCount).toBe(4);
    expect(start.accuracyPct).toBe(50);
    expect(start.pendingDivergences).toBe(2);

    const mid = calculateInventoryAccuracy(INVENTORY_AUDIT_SKUS, ['sku-a1']);
    expect(mid.accuracyPct).toBe(75);
    expect(mid.pendingDivergences).toBe(1);

    const done = calculateInventoryAccuracy(INVENTORY_AUDIT_SKUS, ['sku-a1', 'sku-b1']);
    expect(done.accuracyPct).toBe(100);
    expect(done.pendingDivergences).toBe(0);
  });
});
