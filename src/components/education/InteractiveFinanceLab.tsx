'use client';

import React, { useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';

/**
 * Simulador Visual 60fps — Estrutura das Demonstrações Financeiras (Cruzeiro do Sul Virtual)
 * Aba 1: Balança Animada de Partidas Dobradas (Ativo = Passivo + Patrimônio Líquido)
 * Aba 2: Gráfico Cascata DRE (Competência) vs. DFC (Caixa Real)
 */
export function InteractiveFinanceLab({ initialTab = 'balance' }: { initialTab?: 'balance' | 'dre' }) {
  const [tab, setTab] = useState<'balance' | 'dre'>(initialTab);

  // --- Estado Balança de Partidas Dobradas ---
  const [caixa, setCaixa] = useState(50); // R$ mil
  const [estoques, setEstoques] = useState(0);
  const [imobilizado, setImobilizado] = useState(0);
  const [fornecedores, setFornecedores] = useState(0);
  const [emprestimos, setEmprestimos] = useState(0);
  const [capitalSocial, setCapitalSocial] = useState(50);
  const [lucrosAcum, setLucrosAcum] = useState(0);
  const [lastEntry, setLastEntry] = useState('Abertura: Sócios integralizaram R$ 50 mil no Caixa (D: Caixa / C: Capital Social).');
  const [tiltAngle, setTiltAngle] = useState(0);

  const ativo = caixa + estoques + imobilizado;
  const passivo = fornecedores + emprestimos;
  const pl = capitalSocial + lucrosAcum;
  const passivoMaisPl = passivo + pl;

  const triggerPulse = (entry: string, dir: number) => {
    setLastEntry(entry);
    setTiltAngle(dir);
    playFeedback('action');
    setTimeout(() => setTiltAngle(0), 380);
  };

  const applyEvent = (ev: 'estoque_prazo' | 'emprestimo' | 'maquina_vista' | 'venda_lucro' | 'reset') => {
    if (ev === 'estoque_prazo') {
      setEstoques((v) => v + 20);
      setFornecedores((v) => v + 20);
      triggerPulse('Compra de R$ 20 mil em estoque a prazo → D: Estoques (+20) / C: Fornecedores (+20).', -4);
    } else if (ev === 'emprestimo') {
      setCaixa((v) => v + 30);
      setEmprestimos((v) => v + 30);
      triggerPulse('Empréstimo bancário de R$ 30 mil → D: Caixa (+30) / C: Empréstimos a Pagar (+30).', 4);
    } else if (ev === 'maquina_vista') {
      if (caixa < 15) {
        triggerPulse('Caixa insuficiente! Faça um empréstimo ou venda antes de comprar à vista.', -2);
        return;
      }
      setCaixa((v) => v - 15);
      setImobilizado((v) => v + 15);
      triggerPulse('Compra de máquina à vista (R$ 15 mil) → Fato Permutativo no Ativo (D: Imobilizado +15 / C: Caixa -15).', 0);
    } else if (ev === 'venda_lucro') {
      const cost = estoques >= 10 ? 10 : 0;
      const profit = 25 - cost;
      setCaixa((v) => v + 25);
      if (cost > 0) setEstoques((v) => v - cost);
      setLucrosAcum((v) => v + profit);
      triggerPulse(
        `Venda à vista de R$ 25 mil (CMV R$ ${cost} mil) → Fato Modificativo Aumentativo: PL sobe +R$ ${profit} mil!`,
        -5,
      );
    } else {
      setCaixa(50);
      setEstoques(0);
      setImobilizado(0);
      setFornecedores(0);
      setEmprestimos(0);
      setCapitalSocial(50);
      setLucrosAcum(0);
      triggerPulse('Balanço zerado para a abertura inicial (R$ 50 mil de Capital Social).', 0);
    }
  };

  // --- Estado Cascata DRE vs. DFC ---
  const [receitaBruta, setReceitaBruta] = useState(100); // R$ mil
  const [pctRecebidoVista, setPctRecebidoVista] = useState(35); // % que entrou no caixa hoje
  const cmvPct = 45;
  const [despesasPagas, setDespesasPagas] = useState(30);

  const cmv = Math.round((receitaBruta * cmvPct) / 100);
  const lucroBruto = receitaBruta - cmv;
  const lucroLiquidoDRE = lucroBruto - despesasPagas;

  const entradasCaixa = Math.round((receitaBruta * pctRecebidoVista) / 100);
  const saidasCaixa = cmv + despesasPagas;
  const saldoCaixaDFC = entradasCaixa - saidasCaixa;

  return (
    <div
      id="finance-visual-lab"
      className="p-5 sm:p-6 rounded-2xl bg-[#0E1513] border border-medusa-primary/30 text-white shadow-calm flex flex-col gap-5 overflow-hidden"
    >
      <div className="flex items-start justify-between gap-3 flex-wrap border-b border-white/10 pb-3.5">
        <div className="space-y-0.5">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-medusa-primary block">
            Simulador Visual · Demonstrações Financeiras
          </span>
          <h3 className="text-[16px] sm:text-[17px] font-bold text-white">
            {tab === 'balance'
              ? 'Balança Animada de Partidas Dobradas (Ativo = Passivo + PL)'
              : 'Regime de Competência (DRE) vs. Caixa Real (DFC)'}
          </h3>
        </div>

        <div className="flex items-center p-0.5 rounded-xl bg-white/[0.06] border border-white/10">
          <button
            type="button"
            onClick={() => {
              setTab('balance');
              playFeedback('toggle');
            }}
            className={`px-3 py-1 rounded-lg text-[11px] font-mono font-semibold transition-colors ${
              tab === 'balance' ? 'bg-medusa-primary text-[#1C2420]' : 'text-white/70 hover:text-white'
            }`}
          >
            Balança Patrimonial
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('dre');
              playFeedback('toggle');
            }}
            className={`px-3 py-1 rounded-lg text-[11px] font-mono font-semibold transition-colors ${
              tab === 'dre' ? 'bg-medusa-primary text-[#1C2420]' : 'text-white/70 hover:text-white'
            }`}
          >
            DRE vs. Caixa (DFC)
          </button>
        </div>
      </div>

      {tab === 'balance' ? (
        <>
          {/* Balança SVG Animada */}
          <div className="w-full rounded-xl bg-[#09100E] border border-white/10 p-3">
            <svg viewBox="0 0 700 185" className="w-full h-auto block" role="img" aria-label="Balança contábil equilibrada Ativo igual Passivo mais Patrimônio Líquido">
              {/* Base da balança */}
              <polygon points="330,175 370,175 356,115 344,115" fill="#2A3B35" />
              <circle cx="350" cy="110" r="8" fill="#71DBD2" />

              {/* Barra giratória com transição suave */}
              <g
                style={{
                  transformOrigin: '350px 110px',
                  transform: `rotate(${tiltAngle}deg)`,
                  transition: 'transform 340ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                }}
              >
                <line x1="150" y1="110" x2="550" y2="110" stroke="#94A3B8" strokeWidth="5" strokeLinecap="round" />

                {/* Prato Esquerdo: ATIVO */}
                <line x1="175" y1="110" x2="175" y2="90" stroke="#71DBD2" strokeWidth="2" />
                <rect x="65" y="25" width="220" height="68" rx="12" fill="#132520" stroke="#71DBD2" strokeWidth="1.8" />
                <text x="175" y="45" textAnchor="middle" fill="#71DBD2" fontSize="11" fontFamily="monospace" fontWeight="bold">
                  ATIVO (Aplicações) · R$ {ativo}k
                </text>
                <text x="175" y="65" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontFamily="monospace">
                  Caixa {caixa}k · Estoque {estoques}k · Imob {imobilizado}k
                </text>
                <text x="175" y="83" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
                  Bens e Direitos da Empresa
                </text>

                {/* Prato Direito: PASSIVO + PL */}
                <line x1="525" y1="110" x2="525" y2="90" stroke="#FBBF24" strokeWidth="2" />
                <rect x="415" y="25" width="220" height="68" rx="12" fill="#241E12" stroke="#FBBF24" strokeWidth="1.8" />
                <text x="525" y="45" textAnchor="middle" fill="#FBBF24" fontSize="11" fontFamily="monospace" fontWeight="bold">
                  PASSIVO + PL (Origens) · R$ {passivoMaisPl}k
                </text>
                <text x="525" y="65" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontFamily="monospace">
                  Passivo {passivo}k · Capital {capitalSocial}k · Lucro {lucrosAcum}k
                </text>
                <text x="525" y="83" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
                  Terceiros ({passivo}k) + Sócios ({pl}k)
                </text>
              </g>

              <text x="350" y="162" textAnchor="middle" fill="#34D399" fontSize="11" fontFamily="monospace" fontWeight="bold">
                EQUILÍBRIO: R$ {ativo}k = R$ {passivo}k + R$ {pl}k ✓
              </text>
            </svg>
          </div>

          {/* Botões de Fatos Contábeis Reais */}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => applyEvent('estoque_prazo')} className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-medusa-primary hover:text-[#1C2420] border border-white/15 text-[11.5px] font-semibold transition-colors">
              + Comprar Estoque a Prazo (R$ 20k)
            </button>
            <button type="button" onClick={() => applyEvent('emprestimo')} className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-medusa-primary hover:text-[#1C2420] border border-white/15 text-[11.5px] font-semibold transition-colors">
              + Pegar Empréstimo (R$ 30k)
            </button>
            <button type="button" onClick={() => applyEvent('maquina_vista')} className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-medusa-primary hover:text-[#1C2420] border border-white/15 text-[11.5px] font-semibold transition-colors">
              + Comprar Máquina à Vista (R$ 15k)
            </button>
            <button type="button" onClick={() => applyEvent('venda_lucro')} className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-400 hover:text-[#1C2420] border border-emerald-500/40 text-emerald-200 text-[11.5px] font-semibold transition-colors">
              + Vender à Vista com Lucro (R$ 25k)
            </button>
            <button type="button" onClick={() => applyEvent('reset')} className="px-3 py-1.5 rounded-xl bg-white/[0.03] hover:bg-white/10 border border-white/10 text-white/70 text-[11.5px] ml-auto">
              Reiniciar
            </button>
          </div>

          <div className="p-3 rounded-xl bg-medusa-primary/10 border border-medusa-primary/30 text-[12px] text-white/90 font-mono">
            {lastEntry}
          </div>
        </>
      ) : (
        <>
          {/* Cascata DRE vs DFC */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="p-4 rounded-xl bg-[#09100E] border border-medusa-primary/35 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase font-bold text-medusa-primary">DRE · Competência (Venda)</span>
                <span className={`text-[12px] font-mono font-bold ${lucroLiquidoDRE >= 0 ? 'text-emerald-300' : 'text-rose-400'}`}>
                  {lucroLiquidoDRE >= 0 ? `+R$ ${lucroLiquidoDRE}k Lucro` : `−R$ ${Math.abs(lucroLiquidoDRE)}k Prejuízo`}
                </span>
              </div>
              <div className="space-y-2 text-[11.5px] font-mono">
                {[
                  { label: 'Receita de Vendas', val: receitaBruta, color: 'bg-medusa-primary' },
                  { label: '(−) CMV / Custos', val: cmv, color: 'bg-amber-400' },
                  { label: '(−) Despesas Oper.', val: despesasPagas, color: 'bg-rose-400' },
                ].map((row) => (
                  <div key={row.label} className="space-y-0.5">
                    <div className="flex justify-between">
                      <span className="text-white/75">{row.label}</span>
                      <span>R$ {row.val}k</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-300 ${row.color}`} style={{ width: `${Math.min(100, (row.val / Math.max(100, receitaBruta)) * 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#09100E] border border-amber-500/35 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase font-bold text-amber-300">DFC · Regime de Caixa</span>
                <span className={`text-[12px] font-mono font-bold ${saldoCaixaDFC >= 0 ? 'text-emerald-300' : 'text-rose-400'}`}>
                  {saldoCaixaDFC >= 0 ? `+R$ ${saldoCaixaDFC}k no Caixa` : `−R$ ${Math.abs(saldoCaixaDFC)}k Caixa Negativo!`}
                </span>
              </div>
              <div className="space-y-2 text-[11.5px] font-mono">
                <div className="space-y-0.5">
                  <div className="flex justify-between">
                    <span className="text-white/75">Entradas à vista ({pctRecebidoVista}%)</span>
                    <span className="text-emerald-300">+R$ {entradasCaixa}k</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-400 transition-all duration-300" style={{ width: `${Math.min(100, (entradasCaixa / Math.max(100, receitaBruta)) * 100)}%` }} />
                  </div>
                </div>
                <div className="space-y-0.5">
                  <div className="flex justify-between">
                    <span className="text-white/75">Saídas pagas (CMV + Desp.)</span>
                    <span className="text-rose-300">−R$ {saidasCaixa}k</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full rounded-full bg-rose-400 transition-all duration-300" style={{ width: `${Math.min(100, (saidasCaixa / Math.max(100, receitaBruta)) * 100)}%` }} />
                  </div>
                </div>
              </div>
              {lucroLiquidoDRE > 0 && saldoCaixaDFC < 0 && (
                <div className="text-[11px] bg-rose-500/15 border border-rose-500/35 text-rose-200 rounded-lg px-2.5 py-1.5">
                  <strong>Clássico de prova!</strong> A empresa deu <strong>Lucro na DRE (+R$ {lucroLiquidoDRE}k)</strong>, mas quebrou no <strong>Caixa (−R$ {Math.abs(saldoCaixaDFC)}k)</strong> porque vendeu muito a prazo!
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
            <label className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
              <div className="flex justify-between"><span className="text-white/75">Vendas Totais</span><span className="font-mono font-bold">R$ {receitaBruta}k</span></div>
              <input type="range" min={50} max={200} step={10} value={receitaBruta} onChange={(e) => setReceitaBruta(Number(e.target.value))} className="w-full accent-[#71DBD2] cursor-pointer" />
            </label>
            <label className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
              <div className="flex justify-between"><span className="text-white/75">% Recebido à Vista</span><span className="font-mono font-bold text-amber-300">{pctRecebidoVista}%</span></div>
              <input type="range" min={10} max={100} step={5} value={pctRecebidoVista} onChange={(e) => setPctRecebidoVista(Number(e.target.value))} className="w-full accent-[#FBBF24] cursor-pointer" />
            </label>
            <label className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
              <div className="flex justify-between"><span className="text-white/75">Despesas Pagas</span><span className="font-mono font-bold">R$ {despesasPagas}k</span></div>
              <input type="range" min={10} max={70} step={5} value={despesasPagas} onChange={(e) => setDespesasPagas(Number(e.target.value))} className="w-full accent-[#FB7185] cursor-pointer" />
            </label>
          </div>
        </>
      )}
    </div>
  );
}
