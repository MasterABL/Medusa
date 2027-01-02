/* ============================================================================
 * Motor determinístico pedagógico — Gestão da Demanda e Estoques (U1–U4 e U6)
 * 100% alinhado aos PDFs do Prof. Ms. José Joaquim do Nascimento
 * ============================================================================ */

// ---------- DEM U1 (dem-mod-1): CMV, Estoque Médio, Giro e Cobertura ----------
export function calculateCmvAndGiro(ei: number, compras: number, ef: number) {
  const cmv = Math.max(0, ei + compras - ef);
  const estoqueMedio = (ei + ef) / 2;
  const giro = estoqueMedio > 0 ? Number((cmv / estoqueMedio).toFixed(2)) : 0;
  const coberturaDias = giro > 0 ? Math.round(360 / giro) : 0;
  return { cmv, estoqueMedio, giro, coberturaDias };
}

// ---------- DEM U2 (dem-mod-2): Custo de Carregamento (Cc) e Custo Total / LEC ----------
export function calculateCarregamento(ca: number, jurosPct: number, precoUnit: number) {
  const custoCapital = Number(((jurosPct / 100) * precoUnit).toFixed(2));
  const cc = Number((ca + custoCapital).toFixed(2));
  return { ca, custoCapital, cc };
}

export function calculateLecCost(
  demandaAnual: number,
  custoPedido: number,
  custoCarregamento: number,
  custoFixo: number,
  loteQ: number,
) {
  const q = Math.max(1, loteQ);
  const pedidosAno = demandaAnual / q;
  const custoPedidosTotal = Math.round(pedidosAno * custoPedido);
  const custoCarregamentoTotal = Math.round((q / 2) * custoCarregamento);
  const custoTotal = custoPedidosTotal + custoCarregamentoTotal + custoFixo;
  const lec =
    custoCarregamento > 0
      ? Math.round(Math.sqrt((2 * demandaAnual * custoPedido) / custoCarregamento))
      : q;
  const custoMinimo =
    Math.round((demandaAnual / lec) * custoPedido) +
    Math.round((lec / 2) * custoCarregamento) +
    custoFixo;
  return {
    pedidosAno: Number(pedidosAno.toFixed(1)),
    custoPedidosTotal,
    custoCarregamentoTotal,
    custoTotal,
    lec,
    custoMinimo,
    nearLec: Math.abs(q - lec) <= Math.max(15, Math.round(lec * 0.08)),
  };
}

// ---------- DEM U3 (dem-mod-3): Suavização Exponencial (α) e MAD ----------
export function calculateSingleExponential(alpha: number, realAnterior: number, prevAnterior: number) {
  const novaPrevisao = Number((alpha * realAnterior + (1 - alpha) * prevAnterior).toFixed(1));
  const erroAnterior = realAnterior - prevAnterior;
  return { novaPrevisao, erroAnterior };
}

export function calculateExponentialSeries(actual: readonly number[], alpha: number) {
  const forecast: number[] = [actual[0] ?? 0];
  for (let i = 1; i < actual.length; i += 1) {
    const prev = forecast[i - 1];
    const next = alpha * actual[i - 1] + (1 - alpha) * prev;
    forecast.push(Math.round(next));
  }
  const errors = actual.map((v, i) => Math.abs(v - forecast[i]));
  const mad =
    errors.length > 0
      ? Number((errors.reduce((a, b) => a + b, 0) / errors.length).toFixed(1))
      : 0;
  return { forecast, mad };
}

// ---------- DEM U4 (dem-mod-4): Ponto de Pedido (PP), Estoque Mínimo e Ruptura ----------
export function calculatePontoDePedido(
  consumoDiario: number,
  tempoReposicaoDias: number,
  estoqueMinimo: number,
  atrasoFornecedorDias = 0,
) {
  const consumoNoLeadTime = consumoDiario * tempoReposicaoDias;
  const pontoPedido = consumoNoLeadTime + estoqueMinimo;
  const consumoComAtraso = consumoDiario * (tempoReposicaoDias + atrasoFornecedorDias);
  const saldoNaChegada = pontoPedido - consumoComAtraso;
  const houveRuptura = saldoNaChegada < 0;
  return {
    consumoNoLeadTime,
    pontoPedido,
    saldoNaChegada,
    houveRuptura,
  };
}

// ---------- DEM U6 (dem-mod-6): PEPS (FIFO), UEPS (LIFO) e Custo Médio Ponderado ----------
export type StockValuationMethod = 'peps' | 'media' | 'ueps';

export interface StockValuationResult {
  method: StockValuationMethod;
  fiscalAllowedBrazil: boolean;
  totalQty: number;
  totalCost: number;
  avgUnitCost: number;
  soldQty: number;
  cmv: number;
  endingQty: number;
  endingStockValue: number;
  revenue: number;
  grossProfit: number;
  fromLot1: number;
  fromLot2: number;
}

export function calculateStockValuation(
  lot1Qty: number,
  lot1Price: number,
  lot2Qty: number,
  lot2Price: number,
  soldQtyRaw: number,
  salePrice: number,
  method: StockValuationMethod,
): StockValuationResult {
  const totalQty = lot1Qty + lot2Qty;
  const totalCost = lot1Qty * lot1Price + lot2Qty * lot2Price;
  const avgUnitCost = totalQty > 0 ? Number((totalCost / totalQty).toFixed(2)) : 0;
  const soldQty = Math.max(0, Math.min(totalQty, soldQtyRaw));
  const endingQty = totalQty - soldQty;

  let cmv = 0;
  let fromLot1 = 0;
  let fromLot2 = 0;

  if (method === 'peps') {
    fromLot1 = Math.min(soldQty, lot1Qty);
    fromLot2 = Math.max(0, soldQty - fromLot1);
    cmv = Number((fromLot1 * lot1Price + fromLot2 * lot2Price).toFixed(2));
  } else if (method === 'ueps') {
    fromLot2 = Math.min(soldQty, lot2Qty);
    fromLot1 = Math.max(0, soldQty - fromLot2);
    cmv = Number((fromLot2 * lot2Price + fromLot1 * lot1Price).toFixed(2));
  } else {
    cmv = Number((soldQty * avgUnitCost).toFixed(2));
    // Proporcional para ilustração visual
    fromLot1 = totalQty > 0 ? Math.round((soldQty * lot1Qty) / totalQty) : 0;
    fromLot2 = soldQty - fromLot1;
  }

  const endingStockValue = Number(Math.max(0, totalCost - cmv).toFixed(2));
  const revenue = Number((soldQty * salePrice).toFixed(2));
  const grossProfit = Number((revenue - cmv).toFixed(2));

  return {
    method,
    fiscalAllowedBrazil: method !== 'ueps',
    totalQty,
    totalCost,
    avgUnitCost,
    soldQty,
    cmv,
    endingQty,
    endingStockValue,
    revenue,
    grossProfit,
    fromLot1,
    fromLot2,
  };
}
