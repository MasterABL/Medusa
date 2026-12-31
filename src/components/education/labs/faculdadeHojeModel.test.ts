import { describe, expect, it } from 'vitest';
import {
  applyFinU1Events,
  calculateDfcAndDra,
  calculateDmpl,
  calculateDoarCcl,
  calculateDreCascade,
  calculateDva,
  evaluatePsicWorkModel,
} from './faculdadeHojeModel';

describe('faculdadeHojeModel (FIN U1-U3 + PSIC U1)', () => {
  it('FIN U1: mantém Ativo = Passivo + PL, deriva composição do Ativo e bloqueia compra à vista sem aporte', () => {
    const res = applyFinU1Events(['aporte-socios', 'energia-dez-jan', 'venda-prazo', 'compra-maquina-vista']);
    expect(res.balanced).toBe(true);
    expect(res.ativo).toBe(62000);
    expect(res.caixa).toBe(35000);
    expect(res.maquina).toBe(15000);
    expect(res.clientes).toBe(12000);
    expect(res.caixa + res.maquina + res.clientes).toBe(res.ativo);
    expect(res.maquinaBlocked).toBe(false);
    expect(res.passivo).toBe(1000);
    expect(res.pl).toBe(61000);
    // Aporte não entra na DRE; energia entra em dez (-1000); venda a prazo entra em dez (+12000)
    expect(res.dreDec).toBe(11000);
    // Caixa de dez: +50000 (aporte) -15000 (máquina) = 35000
    expect(res.cashDec).toBe(35000);
    // Caixa de jan: -1000 (energia) +12000 (clientes) = 11000
    expect(res.cashJan).toBe(11000);

    // Compra à vista sem aporte em caixa deve ser tratada explicitamente sem caixa negativo
    const semAporte = applyFinU1Events(['compra-maquina-vista']);
    expect(semAporte.maquinaBlocked).toBe(true);
    expect(semAporte.caixa).toBe(0);
    expect(semAporte.maquina).toBe(0);
    expect(semAporte.ativo).toBe(0);
    expect(semAporte.balanced).toBe(true);
  });

  it('FIN U2: reproduz exatamente o exemplo industrial completo da cascata da DRE', () => {
    const dre = calculateDreCascade({
      receitaBruta: 100000,
      deducoes: 20000,
      cpv: 45000,
      despOperacionais: 18000,
      despFinanceiras: 2000,
      irCsllRate: 0.3,
    });
    expect(dre.receitaLiquida).toBe(80000);
    expect(dre.lucroBruto).toBe(35000);
    expect(dre.ebit).toBe(17000);
    expect(dre.lair).toBe(15000);
    expect(dre.irCsll).toBe(4500);
    expect(dre.lucroLiquido).toBe(10500);
    expect(dre.margemBrutaPct).toBe(43.75);
    expect(dre.margemLiquidaPct).toBe(13.13);
  });

  it('FIN U3: reproduz o exemplo da DFC Método Indireto + DRA da Unidade III', () => {
    const dfc = calculateDfcAndDra({
      lucroLiquido: 30000,
      depreciacao: 5000,
      deltaClientes: 8000,
      deltaFornecedores: 3000,
      compraImobilizado: 12000,
      emprestimoCaptado: 20000,
      outrosResultadosAbrangentes: 4000,
    });
    expect(dfc.caixaOperacional).toBe(30000);
    expect(dfc.caixaInvestimento).toBe(-12000);
    expect(dfc.caixaFinanciamento).toBe(20000);
    expect(dfc.variacaoTotalCaixa).toBe(38000);
    expect(dfc.resultadoAbrangenteTotal).toBe(34000);
  });

  it('PSIC U1: demonstra Efeito Hawthorne com luz baixa + atenção social alta e ganho sociotécnico', () => {
    const hawthorne = evaluatePsicWorkModel({
      lightPct: 20,
      socialAttention: 'alta',
      sociotechnicalAutonomy: true,
    });
    const mecanicista = evaluatePsicWorkModel({
      lightPct: 20,
      socialAttention: 'baixa',
      sociotechnicalAutonomy: false,
    });
    expect(hawthorne.hawthorneObserved).toBe(true);
    expect(hawthorne.productivityIndex).toBeGreaterThan(mecanicista.productivityIndex);
    expect(hawthorne.wellbeingIndex).toBeGreaterThan(mecanicista.wellbeingIndex);
  });

  it('FIN U4: concilia 100% DVA (Parte I = Parte II) e calcula mutações da DMPL (reserva permutativa no PL)', () => {
    const dva = calculateDva({
      receitas: 200000,
      insumosTerceiros: 80000,
      depreciacao: 10000,
      receitasFinanceiras: 10000,
      pessoal: 42000,
      governo: 36000,
      jurosAlugueis: 18000,
    });
    expect(dva.vaBruto).toBe(120000);
    expect(dva.vaLiquido).toBe(110000);
    expect(dva.vaDistribuir).toBe(120000);
    expect(dva.capitalProprio).toBe(24000);
    expect(dva.reconciled).toBe(true);

    const dmpl = calculateDmpl(['aumento-capital', 'lucro-exercicio', 'reserva-lucros', 'dividendos']);
    expect(dmpl.initialTotal).toBe(135000);
    expect(dmpl.final.capital).toBe(140000);
    expect(dmpl.final.reservas).toBe(40000);
    expect(dmpl.final.lucrosAcum).toBe(30000);
    expect(dmpl.finalTotal).toBe(210000);
    expect(dmpl.netVariation).toBe(75000);
  });

  it('FIN U5: concilia DOAR (Origens − Aplicações = ΔCCL) e liquidez corrente', () => {
    const doar = calculateDoarCcl(90000, 100000, ['lucro-op', 'emprestimo-lp', 'compra-imob', 'div-doar']);
    expect(doar.initialCcl).toBe(-10000);
    expect(doar.origens).toBe(95000);
    expect(doar.aplicacoes).toBe(60000);
    expect(doar.deltaCcl).toBe(35000);
    expect(doar.finalCcl).toBe(25000);
    expect(doar.reconciled).toBe(true);
    expect(doar.liquidezCorrente).toBe(1.25);
  });
});
