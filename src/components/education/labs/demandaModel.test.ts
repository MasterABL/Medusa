import { describe, expect, it } from 'vitest';
import {
  calculateCarregamento,
  calculateCmvAndGiro,
  calculateExponentialSeries,
  calculateLecCost,
  calculatePontoDePedido,
  calculateSingleExponential,
  calculateStockValuation,
} from './demandaModel';

describe('demandaModel (Gestão da Demanda e Estoques — U1–U4 e U6)', () => {
  it('DEM U1: reproduz exatamente o exemplo do PDF de CMV e Giro de Estoque', () => {
    const res = calculateCmvAndGiro(50000, 200000, 70000);
    expect(res.cmv).toBe(180000);
    expect(res.estoqueMedio).toBe(60000);
    expect(res.giro).toBe(3);
    expect(res.coberturaDias).toBe(120);
  });

  it('DEM U2: reproduz o exemplo do sapato (Cc = R$ 13,60) e o ponto ótimo LEC', () => {
    const sapato = calculateCarregamento(10.6, 12, 25);
    expect(sapato.custoCapital).toBe(3);
    expect(sapato.cc).toBe(13.6);

    const lecRes = calculateLecCost(2400, 150, 9, 0, 283);
    expect(lecRes.lec).toBe(283);
    expect(lecRes.nearLec).toBe(true);
  });

  it('DEM U3: reproduz a suavização exponencial pós-Páscoa do PDF (1.045 un) e calcula MAD', () => {
    const single = calculateSingleExponential(0.1, 1000, 1050);
    expect(single.novaPrevisao).toBe(1045);

    const series = calculateExponentialSeries([100, 108, 104, 130, 142, 138, 155], 0.6);
    expect(series.forecast.length).toBe(7);
    expect(series.mad).toBeLessThan(15);
  });

  it('DEM U4: calcula Ponto de Pedido (130 un) e detecta proteção vs. ruptura com atraso do fornecedor', () => {
    const normal = calculatePontoDePedido(20, 5, 30, 0);
    expect(normal.pontoPedido).toBe(130);
    expect(normal.saldoNaChegada).toBe(30);
    expect(normal.houveRuptura).toBe(false);

    const atrasoCurto = calculatePontoDePedido(20, 5, 30, 1);
    expect(atrasoCurto.saldoNaChegada).toBe(10);
    expect(atrasoCurto.houveRuptura).toBe(false);

    const atrasoGrave = calculatePontoDePedido(20, 5, 30, 2);
    expect(atrasoGrave.saldoNaChegada).toBe(-10);
    expect(atrasoGrave.houveRuptura).toBe(true);
  });

  it('DEM U6: reproduz Custo Médio R$ 21,09 do PDF e comprova PEPS < Média < UEPS no CMV em inflação', () => {
    const peps = calculateStockValuation(100, 20, 120, 22, 140, 35, 'peps');
    const media = calculateStockValuation(100, 20, 120, 22, 140, 35, 'media');
    const ueps = calculateStockValuation(100, 20, 120, 22, 140, 35, 'ueps');

    expect(media.avgUnitCost).toBe(21.09);
    expect(peps.fiscalAllowedBrazil).toBe(true);
    expect(media.fiscalAllowedBrazil).toBe(true);
    expect(ueps.fiscalAllowedBrazil).toBe(false);
    expect(peps.cmv).toBeLessThan(media.cmv);
    expect(media.cmv).toBeLessThan(ueps.cmv);
    expect(peps.grossProfit).toBeGreaterThan(ueps.grossProfit);
  });
});
