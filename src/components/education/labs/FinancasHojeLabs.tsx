'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  FIN_U1_EVENTS,
  applyFinU1Events,
  calculateDfcAndDra,
  calculateDreCascade,
} from './faculdadeHojeModel';

const fmtBRL = (v: number) =>
  `${v < 0 ? '−' : ''}R$ ${Math.abs(v).toLocaleString('pt-BR')}`;

const fmtK = (v: number) => `${v < 0 ? '−' : ''}${(Math.abs(v) / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`;

/* ============================================================================
 * FIN U1 (fin-mod-1): Mapa de Usuários + Balança Animada + Timeline Competência×Caixa
 * ============================================================================ */
const ACCOUNTING_USERS = [
  {
    id: 'investidor',
    label: 'Investidor / Sócio',
    short: 'Sócio',
    focus: 'Retorno, dividendos e valorização',
    reads: 'Olha a DRE (lucro líquido) e o Patrimônio Líquido no Balanço para decidir se aporta ou mantém capital.',
    x: 90,
    y: 44,
  },
  {
    id: 'banco',
    label: 'Banco / Credor',
    short: 'Banco',
    focus: 'Liquidez e capacidade de pagamento',
    reads: 'Analisa Caixa, Ativo Circulante vs. Passivo e geração de caixa para avaliar risco de empréstimo.',
    x: 510,
    y: 44,
  },
  {
    id: 'governo',
    label: 'Governo (Fisco)',
    short: 'Fisco',
    focus: 'Base tributária e valor adicionado',
    reads: 'Confere faturamento (ICMS/PIS/COFINS), LAIR (IRPJ/CSLL) e a riqueza gerada na DVA.',
    x: 90,
    y: 136,
  },
  {
    id: 'empregado',
    label: 'Empregado / Sindicato',
    short: 'Equipe',
    focus: 'Estabilidade e continuidade',
    reads: 'Acompanha a saúde financeira para saber se a empresa sustenta salários, PLR e empregos.',
    x: 510,
    y: 136,
  },
] as const;

export function FinU1PartidasLab() {
  const [activeUser, setActiveUser] = useState<string>(ACCOUNTING_USERS[0].id);
  const [selectedIds, setSelectedIds] = useState<string[]>(['aporte-socios', 'energia-dez-jan']);
  const [activeEventId, setActiveEventId] = useState<string>('energia-dez-jan');

  const [pulseCount, setPulseCount] = useState(0);

  const toggleEvent = (id: string) => {
    setActiveEventId(id);
    setPulseCount((c) => c + 1);
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const state = applyFinU1Events(selectedIds);
  const activeEvent = FIN_U1_EVENTS.find((e) => e.id === activeEventId) ?? FIN_U1_EVENTS[0];
  const userInfo = ACCOUNTING_USERS.find((u) => u.id === activeUser) ?? ACCOUNTING_USERS[0];

  // Escala FIXA (R$ 65.000) + composição detalhada do Ativo (Caixa + Máquina + Clientes) para CADA botão reagir visualmente!
  const hasAporte = selectedIds.includes('aporte-socios');
  const hasMaquina = selectedIds.includes('compra-maquina-vista');
  const hasVenda = selectedIds.includes('venda-prazo');
  const caixaVal = Math.max(0, (hasAporte ? 50000 : 0) - (hasAporte && hasMaquina ? 15000 : 0));
  const maquinaVal = hasAporte && hasMaquina ? 15000 : 0;
  const clientesVal = hasVenda ? 12000 : 0;

  const MAX_BALANCE = 65000;
  const toH = (v: number) => (v <= 0 ? 0 : Math.max(14, Math.round((v / MAX_BALANCE) * 84)));

  const hCaixa = toH(caixaVal);
  const hMaquina = toH(maquinaVal);
  const hClientes = toH(clientesVal);
  const hPl = toH(Math.max(0, state.pl));
  const hPassivo = toH(Math.max(0, state.passivo));

  return (
    <section
      aria-label="Laboratório interativo de Partidas Dobradas e Regime de Competência"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface p-4 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/50 pb-3">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
            Unidade I · Usuários, Partidas Dobradas &amp; Competência × Caixa
          </span>
          <h3 className="mt-0.5 text-lg font-bold text-text-primary">
            Veja o dinheiro em movimento: Balança Patrimonial + Linha do Tempo
          </h3>
        </div>
        <span
          data-testid="fin-u1-balance-badge"
          className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
        >
          {state.balanced ? 'Balança nivelada: Ativo = Passivo + PL ✓' : 'Desequilibrada'}
        </span>
      </div>

      {/* VISUAL 1: Mapa Editorial dos Usuários (SVG estilo Figma/infográfico) */}
      <div className="rounded-2xl border border-border/50 bg-surface-secondary/40 p-3.5 space-y-3">
        <div className="text-xs font-semibold text-text-primary">
          1. Quem lê a contabilidade da empresa? (clique em um usuário)
        </div>
        <svg viewBox="0 0 600 180" className="w-full max-h-[175px]" role="img" aria-label="Mapa visual dos usuários da informação contábil">
          {ACCOUNTING_USERS.map((u) => {
            const isAct = u.id === activeUser;
            return (
              <g key={u.id} onClick={() => setActiveUser(u.id)} className="cursor-pointer">
                <line
                  x1={300}
                  y1={90}
                  x2={u.x}
                  y2={u.y}
                  stroke={isAct ? '#278d77' : 'currentColor'}
                  strokeOpacity={isAct ? 0.95 : 0.18}
                  strokeWidth={isAct ? 3 : 1.5}
                  strokeDasharray={isAct ? 'none' : '4 4'}
                />
                <rect
                  x={u.x - 74}
                  y={u.y - 22}
                  width={148}
                  height={44}
                  rx={14}
                  fill={isAct ? '#143f37' : 'currentColor'}
                  fillOpacity={isAct ? 1 : 0.06}
                  stroke={isAct ? '#94dfc8' : 'currentColor'}
                  strokeOpacity={isAct ? 1 : 0.22}
                  strokeWidth={isAct ? 2 : 1}
                />
                <text
                  x={u.x}
                  y={u.y + 4}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill={isAct ? '#ffffff' : 'currentColor'}
                >
                  {u.label}
                </text>
              </g>
            );
          })}
          {/* Empresa no centro */}
          <rect x={236} y={62} width={128} height={56} rx={16} fill="#278d77" />
          <text x={300} y={86} textAnchor="middle" fontSize="12" fontWeight="800" fill="#ffffff">
            EMPRESA
          </text>
          <text x={300} y={103} textAnchor="middle" fontSize="10" fill="#d7f7ee">
            Balanço · DRE · DFC
          </text>
        </svg>
        <p aria-live="polite" className="text-xs leading-relaxed text-text-secondary">
          <strong className="text-text-primary">{userInfo.focus}:</strong> {userInfo.reads}
        </p>
      </div>

      {/* VISUAL 2: Balança Animada da Equação Patrimonial + Eventos Reais */}
      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr] items-start">
        <div className="rounded-2xl border border-border/50 bg-surface-secondary/40 p-4 space-y-2">
          <div className="text-xs font-semibold text-text-primary">
            2. Balança Viva das Partidas Dobradas (Ativo = Passivo + PL)
          </div>
          <svg viewBox="0 0 420 218" className="w-full" role="img" aria-label="Balança equilibrada entre Ativo à esquerda e Passivo mais Patrimônio Líquido à direita">
            {/* Base e pilar da balança */}
            <rect x="168" y="192" width="84" height="12" rx="6" fill="#278d77" fillOpacity="0.25" />
            <rect x="206" y="122" width="8" height="72" rx="4" fill="#278d77" fillOpacity="0.45" />
            <circle cx="210" cy="122" r="8" fill="#143f37" />

            {/* Travessa com micro-oscilação real a cada lançamento (sente o peso e nivela!) */}
            <motion.g
              key={pulseCount}
              style={{ transformOrigin: '210px 122px' }}
              initial={{ rotate: pulseCount === 0 ? 0 : -2.4 }}
              animate={{ rotate: 0 }}
              transition={{ type: 'spring', stiffness: 140, damping: 12 }}
            >
              <line x1="60" y1="122" x2="360" y2="122" stroke="#143f37" strokeWidth="4" strokeLinecap="round" />

              {/* Prato esquerdo: ATIVO (blocos reais empilhados: Caixa + Máquina + Clientes) */}
              <rect x="46" y="122" width="124" height="8" rx="4" fill="#278d77" />
              {hCaixa > 0 && (
                <g>
                  <motion.rect x="62" width="92" rx="6" fill="#278d77" initial={false} animate={{ y: 122 - hCaixa, height: hCaixa }} transition={{ type: 'spring', stiffness: 180, damping: 20 }} />
                  <text x="108" y={122 - hCaixa / 2 + 3} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#ffffff">Caixa {fmtK(caixaVal)}</text>
                </g>
              )}
              {hMaquina > 0 && (
                <g>
                  <motion.rect x="62" width="92" rx="6" fill="#2a6f97" initial={false} animate={{ y: 122 - hCaixa - hMaquina - 2, height: hMaquina }} transition={{ type: 'spring', stiffness: 180, damping: 20 }} />
                  <text x="108" y={122 - hCaixa - hMaquina / 2 + 1} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#ffffff">Máquina {fmtK(maquinaVal)}</text>
                </g>
              )}
              {hClientes > 0 && (
                <g>
                  <motion.rect x="62" width="92" rx="6" fill="#3a9d86" initial={false} animate={{ y: 122 - hCaixa - hMaquina - hClientes - (hMaquina > 0 ? 4 : 2), height: hClientes }} transition={{ type: 'spring', stiffness: 180, damping: 20 }} />
                  <text x="108" y={122 - hCaixa - hMaquina - hClientes / 2 + (hMaquina > 0 ? -1 : 1)} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#ffffff">Clientes {fmtK(clientesVal)}</text>
                </g>
              )}
              {state.ativo === 0 && (
                <text x="108" y="106" textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.5">Sem ativos</text>
              )}

              {/* Prato direito: PASSIVO + PL (blocos distintos e sempre visíveis) */}
              <rect x="250" y="122" width="124" height="8" rx="4" fill="#d28546" />
              {hPl > 0 && (
                <g>
                  <motion.rect x="266" width="92" rx="6" fill="#1f6f5f" initial={false} animate={{ y: 122 - hPl, height: hPl }} transition={{ type: 'spring', stiffness: 180, damping: 20 }} />
                  <text x="312" y={122 - hPl / 2 + 3} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#ffffff">PL {fmtK(state.pl)}</text>
                </g>
              )}
              {hPassivo > 0 && (
                <g>
                  <motion.rect x="266" width="92" rx="6" fill="#d28546" initial={false} animate={{ y: 122 - hPl - hPassivo - 2, height: hPassivo }} transition={{ type: 'spring', stiffness: 180, damping: 20 }} />
                  <text x="312" y={122 - hPl - hPassivo / 2 + 1} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#ffffff">Passivo {fmtK(state.passivo)}</text>
                </g>
              )}
              {state.passivo + state.pl === 0 && (
                <text x="312" y="106" textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.5">Sem origens</text>
              )}
            </motion.g>

            <text x="108" y="150" textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor">ATIVO (Aplicação)</text>
            <text x="108" y="166" textAnchor="middle" fontSize="12" fontWeight="800" fill="#278d77">{fmtBRL(state.ativo)}</text>
            <text x="312" y="150" textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor">PASSIVO + PL (Origem)</text>
            <text x="312" y="166" textAnchor="middle" fontSize="12" fontWeight="800" fill="#d28546">{fmtBRL(state.passivo + state.pl)}</text>
          </svg>
          <p className="text-[11px] leading-relaxed text-text-secondary">
            <strong className="text-text-primary">Último evento ({activeEvent.title}):</strong> {activeEvent.explanation}
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-text-secondary">
            Ligue/desligue eventos reais para ver a balança e a linha do tempo reagirem:
          </p>
          {FIN_U1_EVENTS.map((ev) => {
            const active = selectedIds.includes(ev.id);
            return (
              <button
                key={ev.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleEvent(ev.id)}
                className={
                  'flex w-full flex-col items-start gap-1 rounded-2xl border p-3 text-left transition-colors ' +
                  (active
                    ? 'border-[#143f37] bg-surface-secondary/80'
                    : 'border-border/60 bg-surface hover:bg-surface-secondary/40')
                }
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-text-primary">{ev.title}</span>
                  <span
                    className={
                      'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ' +
                      (active ? 'bg-[#143f37] text-white' : 'bg-surface-secondary text-text-muted')
                    }
                  >
                    {active ? 'Lançado' : 'Fora'}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-text-secondary">
                  D: {ev.debitAccount} · C: {ev.creditAccount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* VISUAL 3: Linha do Tempo Dupla Competência (DRE) × Caixa (Banco) */}
      <div className="rounded-2xl border border-border/50 bg-surface-secondary/40 p-4 space-y-3">
        <div className="text-xs font-semibold text-text-primary">
          3. Linha do Tempo: Regime de Competência (DRE) × Regime de Caixa (Banco)
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border/60 bg-surface p-3.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-text-muted">
              <span>DEZEMBRO · Fato Gerador</span>
              <span className="rounded-full bg-[#278d77]/15 px-2 py-0.5 text-[#143f37] dark:text-[#94dfc8] font-bold">
                Competência (DRE)
              </span>
            </div>
            <div
              data-testid="fin-u1-dre-dec"
              className="mt-1.5 text-xl font-bold font-mono tabular-nums text-text-primary"
            >
              {fmtBRL(state.dreDec)}
            </div>
            <div className="mt-1 text-[11px] text-text-secondary">
              Caixa real em Dezembro: <strong data-testid="fin-u1-cash-dec">{fmtBRL(state.cashDec)}</strong>
            </div>
          </div>
          <div className="rounded-xl border border-border/60 bg-surface p-3.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-text-muted">
              <span>JANEIRO · Liquidação Bancária</span>
              <span className="rounded-full bg-[#d28546]/15 px-2 py-0.5 text-[#9a531d] dark:text-[#f2cfa0] font-bold">
                Fluxo de Caixa
              </span>
            </div>
            <div
              data-testid="fin-u1-cash-jan"
              className="mt-1.5 text-xl font-bold font-mono tabular-nums text-text-primary"
            >
              {fmtBRL(state.cashJan)}
            </div>
            <div className="mt-1 text-[11px] text-text-secondary">
              Boletos vencendo em 10/01 e vendas a prazo caem no banco só aqui — não na DRE de janeiro!
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * FIN U2 (fin-mod-2): Gráfico de Cascata Flutuante (Waterfall SVG) da DRE + Balanço
 * ============================================================================ */
const ASSET_CLASSIFICATION_CASES = [
  {
    id: 'caminhao-concessionaria',
    item: 'Caminhão no pátio da concessionária (para revenda)',
    correct: 'estoque',
    explain: 'É Estoque (Ativo Circulante) porque existe para ser vendido ao cliente.',
  },
  {
    id: 'caminhao-transportadora',
    item: 'Caminhão de entregas da transportadora',
    correct: 'imobilizado',
    explain: 'É Ativo Imobilizado (Não Circulante): bem físico usado na operação por mais de 1 ano.',
  },
  {
    id: 'software-erp',
    item: 'Licença perpétua de software ERP controlado pela empresa',
    correct: 'intangivel',
    explain: 'É Ativo Intangível (Não Circulante): gera benefícios sem substância física.',
  },
] as const;

export function FinU2BalancoDreLab() {
  const [receitaBruta, setReceitaBruta] = useState(100000);
  const [deducoes, setDeducoes] = useState(20000);
  const [cpv, setCpv] = useState(45000);
  const [despOp, setDespOp] = useState(18000);
  const [despFin, setDespFin] = useState(2000);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const ded = Math.min(deducoes, receitaBruta);
  const dre = calculateDreCascade({
    receitaBruta,
    deducoes: ded,
    cpv,
    despOperacionais: despOp,
    despFinanceiras: despFin,
    irCsllRate: 0.3,
  });

  // Colunas do Gráfico Waterfall (Ponte Flutuante da DRE)
  const wfSteps = [
    { label: 'Rec. Bruta', start: 0, end: receitaBruta, color: '#278d77', total: true },
    { label: '−Impostos', start: receitaBruta, end: dre.receitaLiquida, color: '#d28546', total: false },
    { label: 'Rec. Líq.', start: 0, end: dre.receitaLiquida, color: '#2a6f97', total: true },
    { label: '−CPV', start: dre.receitaLiquida, end: dre.lucroBruto, color: '#c96a5b', total: false },
    { label: 'L. Bruto', start: 0, end: dre.lucroBruto, color: '#1f6f5f', total: true },
    { label: '−Desp.Op', start: dre.lucroBruto, end: dre.ebit, color: '#c96a5b', total: false },
    { label: '−Juros', start: dre.ebit, end: dre.lair, color: '#d28546', total: false },
    { label: '−IR/CSLL', start: dre.lair, end: dre.lucroLiquido, color: '#b35a68', total: false },
    { label: 'L. Líquido', start: 0, end: dre.lucroLiquido, color: dre.lucroLiquido >= 0 ? '#143f37' : '#be123c', total: true },
  ];

  const maxY = Math.max(receitaBruta, 1);
  const minY = Math.min(0, dre.lucroBruto, dre.ebit, dre.lair, dre.lucroLiquido);
  const spanY = Math.max(maxY - minY, 1);
  const toY = (val: number) => 24 + ((maxY - val) / spanY) * 140;
  const zeroY = toY(0);

  return (
    <section
      aria-label="Laboratório interativo de Balanço Patrimonial e Cascata da DRE"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface p-4 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/50 pb-3">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
            Unidade II · Waterfall da DRE &amp; Uso Real do Bem no Balanço
          </span>
          <h3 className="mt-0.5 text-lg font-bold text-text-primary">
            Cascata Visual (Waterfall) do Faturamento ao Lucro Líquido
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            setReceitaBruta(100000);
            setDeducoes(20000);
            setCpv(45000);
            setDespOp(18000);
            setDespFin(2000);
          }}
          className="rounded-full border border-border px-3 py-1.5 text-xs font-medium"
        >
          Exemplo da aula (R$ 100k)
        </button>
      </div>

      {/* VISUAL 1: Waterfall Chart SVG animado com base-guia sutil e conectores pontilhados */}
      <div className="rounded-2xl border border-border/50 bg-surface-secondary/40 p-3 sm:p-4 overflow-x-auto">
        <svg viewBox="0 0 720 210" className="w-full min-w-[560px]" role="img" aria-label="Gráfico cascata Waterfall da DRE">
          <line x1="20" y1={zeroY} x2="700" y2={zeroY} stroke="currentColor" strokeOpacity="0.25" strokeDasharray="3 3" />
          {wfSteps.map((s, idx) => {
            const x = 28 + idx * 75;
            const y1 = toY(Math.max(s.start, s.end));
            const y2 = toY(Math.min(s.start, s.end));
            const h = Math.max(4, y2 - y1);
            const deltaVal = s.total ? s.end : s.end - s.start;
            const endY = toY(s.end);
            const nextX = x + 75;
            return (
              <g key={s.label}>
                {/* Coluna-guia fantasma sutil para nunca parecer bloco solto no ar */}
                {!s.total && y2 < zeroY && (
                  <rect x={x + 6} y={y2} width={36} height={Math.max(0, zeroY - y2)} rx={4} fill="currentColor" fillOpacity={0.07} />
                )}
                {/* Linha conectora pontilhada até a próxima coluna */}
                {idx < wfSteps.length - 1 && (
                  <line x1={x + 48} y1={endY} x2={nextX} y2={endY} stroke="currentColor" strokeOpacity={0.32} strokeWidth={1.2} strokeDasharray="3 3" />
                )}
                <motion.rect
                  x={x}
                  width={48}
                  rx={6}
                  fill={s.color}
                  initial={false}
                  animate={{ y: y1, height: h }}
                  transition={{ type: 'spring', stiffness: 200, damping: 24 }}
                />
                <text x={x + 24} y={Math.max(14, y1 - 6)} textAnchor="middle" fontSize="10" fontWeight="700" fill="currentColor">
                  {fmtK(deltaVal)}
                </text>
                <text x={x + 24} y="195" textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.82">
                  {s.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Sliders */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
        <label className="rounded-xl border border-border/60 bg-surface-secondary/30 p-3">
          <div className="flex justify-between font-medium"><span>Receita Bruta</span><span className="font-mono">{fmtBRL(receitaBruta)}</span></div>
          <input type="range" min={50000} max={200000} step={5000} value={receitaBruta} onChange={(e) => setReceitaBruta(Number(e.target.value))} className="mt-2 w-full accent-[#278d77]" />
        </label>
        <label className="rounded-xl border border-border/60 bg-surface-secondary/30 p-3">
          <div className="flex justify-between font-medium"><span>Impostos s/ Vendas (topo)</span><span className="font-mono">{fmtBRL(deducoes)}</span></div>
          <input type="range" min={0} max={50000} step={2000} value={deducoes} onChange={(e) => setDeducoes(Number(e.target.value))} className="mt-2 w-full accent-[#d28546]" />
        </label>
        <label className="rounded-xl border border-border/60 bg-surface-secondary/30 p-3">
          <div className="flex justify-between font-medium"><span>CPV / CMV</span><span className="font-mono">{fmtBRL(cpv)}</span></div>
          <input type="range" min={10000} max={120000} step={5000} value={cpv} onChange={(e) => setCpv(Number(e.target.value))} className="mt-2 w-full accent-[#c96a5b]" />
        </label>
        <label className="rounded-xl border border-border/60 bg-surface-secondary/30 p-3">
          <div className="flex justify-between font-medium"><span>Desp. Operacionais</span><span className="font-mono">{fmtBRL(despOp)}</span></div>
          <input type="range" min={5000} max={60000} step={1000} value={despOp} onChange={(e) => setDespOp(Number(e.target.value))} className="mt-2 w-full accent-[#c96a5b]" />
        </label>
        <label className="rounded-xl border border-border/60 bg-surface-secondary/30 p-3">
          <div className="flex justify-between font-medium"><span>Desp. Financeiras (Juros)</span><span className="font-mono">{fmtBRL(despFin)}</span></div>
          <input type="range" min={0} max={25000} step={1000} value={despFin} onChange={(e) => setDespFin(Number(e.target.value))} className="mt-2 w-full accent-[#d28546]" />
        </label>
        <div className="rounded-xl border border-border/60 bg-surface-secondary/60 p-3 flex flex-col justify-center">
          <span className="text-[11px] text-text-muted">Resultado Final (DRE)</span>
          <span data-testid="fin-u2-net-profit" className="text-lg font-bold font-mono tabular-nums text-text-primary">
            {fmtBRL(dre.lucroLiquido)}
          </span>
          <span className="text-[11px] text-text-muted">
            Bruta {dre.margemBrutaPct}% · Líquida {dre.margemLiquidaPct}%
          </span>
        </div>
      </div>

      {/* VISUAL 2: Classificador pelo uso real do bem no Balanço */}
      <div className="border-t border-border/50 pt-4 space-y-2.5">
        <h4 className="text-sm font-bold text-text-primary">
          2. Balanço Patrimonial: o mesmo bem muda de conta conforme o uso
        </h4>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {ASSET_CLASSIFICATION_CASES.map((c) => {
            const picked = answers[c.id];
            const ok = picked === c.correct;
            return (
              <div key={c.id} className="rounded-2xl border border-border/60 bg-surface-secondary/30 p-3 space-y-2">
                <p className="text-xs font-semibold text-text-primary">{c.item}</p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'estoque', label: 'Estoque' },
                    { id: 'imobilizado', label: 'Imobilizado' },
                    { id: 'intangivel', label: 'Intangível' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [c.id]: opt.id }))}
                      className={
                        'rounded-full px-2.5 py-1 text-[11px] font-semibold border transition-colors ' +
                        (picked === opt.id
                          ? opt.id === c.correct
                            ? 'border-emerald-600 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'border-amber-600 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'border-border bg-surface text-text-secondary')
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {picked && (
                  <p className="text-[11px] leading-snug text-text-secondary">
                    {ok ? '✓ ' : '✗ '}
                    {c.explain}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * FIN U3 (fin-mod-3): Bridge Chart (Ponte Lucro -> Caixa) + 3 Gavetas DFC + DRA
 * ============================================================================ */
const DFC_CLASSIFY_ITEMS = [
  { id: 'maquina', label: 'Compra de nova máquina industrial', correct: 'investimento', why: 'Ativo imobilizado → Atividade de Investimento.' },
  { id: 'emprestimo', label: 'Captação de empréstimo bancário', correct: 'financiamento', why: 'Capital de terceiros → Atividade de Financiamento.' },
  { id: 'clientes', label: 'Recebimento à vista de clientes', correct: 'operacional', why: 'Giro diário do negócio → Atividade Operacional.' },
  { id: 'ora', label: 'Ajuste cambial de controlada no exterior (não realizado)', correct: 'dra', why: 'Não entra no caixa nem na DRE → Outros Resultados Abrangentes (DRA).' },
] as const;

export function FinU3DraDfcLab() {
  const [method, setMethod] = useState<'indireto' | 'direto'>('indireto');
  const [lucroLiquido, setLucroLiquido] = useState(30000);
  const [depreciacao, setDepreciacao] = useState(5000);
  const [deltaClientes, setDeltaClientes] = useState(8000);
  const [deltaFornecedores, setDeltaFornecedores] = useState(3000);
  const [compraImob, setCompraImob] = useState(12000);
  const [emprestimo, setEmprestimo] = useState(20000);
  const [ora, setOra] = useState(4000);
  const [picks, setPicks] = useState<Record<string, string>>({});

  const res = calculateDfcAndDra({
    lucroLiquido,
    depreciacao,
    deltaClientes,
    deltaFornecedores,
    compraImobilizado: compraImob,
    emprestimoCaptado: emprestimo,
    outrosResultadosAbrangentes: ora,
  });

  // Ponte Flutuante (Cash Flow Bridge) Lucro Líquido -> Caixa Operacional
  const s1 = lucroLiquido;
  const s2 = s1 + depreciacao;
  const s3 = s2 - deltaClientes;
  const s4 = s3 + deltaFornecedores;

  const bridgeSteps = [
    { label: 'Lucro (DRE)', start: 0, end: s1, color: '#2a6f97', delta: s1 },
    { label: '+Deprec.', start: s1, end: s2, color: '#278d77', delta: depreciacao },
    { label: '−Clientes ↑', start: s2, end: s3, color: '#d28546', delta: -deltaClientes },
    { label: '+Fornec. ↑', start: s3, end: s4, color: '#278d77', delta: deltaFornecedores },
    { label: '= Caixa Op.', start: 0, end: s4, color: '#143f37', delta: s4 },
  ];

  const maxB = Math.max(s1, s2, s3, s4, 40000);
  const minB = Math.min(0, s3, s4);
  const spanB = Math.max(maxB - minB, 1);
  const toBY = (v: number) => 24 + ((maxB - v) / spanB) * 125;
  const zeroBY = toBY(0);

  return (
    <section
      aria-label="Laboratório interativo de DRA e DFC (Método Direto e Indireto)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface p-4 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/50 pb-3">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
            Unidade III · Ponte Lucro → Caixa (DFC CPC 03) &amp; DRA
          </span>
          <h3 className="mt-0.5 text-lg font-bold text-text-primary">
            Cash Flow Bridge: por que Lucro na DRE ≠ Dinheiro no Banco
          </h3>
        </div>
        <div className="flex gap-1.5" role="group" aria-label="Método da DFC">
          {(['indireto', 'direto'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={method === m}
              onClick={() => setMethod(m)}
              className={
                'rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ' +
                (method === m
                  ? 'bg-[#143f37] text-white'
                  : 'border border-border bg-surface text-text-secondary')
              }
            >
              {m === 'indireto' ? 'Método Indireto' : 'Método Direto'}
            </button>
          ))}
        </div>
      </div>

      {/* VISUAL 1: Ponte Flutuante (Bridge Chart SVG) + 3 Gavetas da DFC / DRA */}
      <div className="grid gap-3 lg:grid-cols-[1.25fr_1fr]">
        <div className="rounded-2xl border border-border/50 bg-surface-secondary/40 p-3.5">
          <div className="text-xs font-semibold text-text-primary mb-2">
            {method === 'indireto'
              ? 'Ponte Visual (Método Indireto): ajustando o Lucro até o Caixa Operacional'
              : 'Método Direto: entradas e saídas brutas fecham no mesmo Caixa Operacional'}
          </div>
          {method === 'indireto' ? (
            <svg viewBox="0 0 460 190" className="w-full" role="img" aria-label="Gráfico ponte Lucro para Caixa Operacional com linhas conectoras">
              <line x1="16" y1={zeroBY} x2="444" y2={zeroBY} stroke="currentColor" strokeOpacity="0.25" strokeDasharray="3 3" />
              {bridgeSteps.map((st, idx) => {
                const x = 24 + idx * 86;
                const y1 = toBY(Math.max(st.start, st.end));
                const y2 = toBY(Math.min(st.start, st.end));
                const isAnchor = idx === 0 || idx === bridgeSteps.length - 1;
                const isZeroDelta = !isAnchor && st.delta === 0;
                const h = Math.max(5, y2 - y1);
                const endY = toBY(st.end);
                const nextX = x + 86;
                return (
                  <g key={st.label}>
                    {/* Coluna-guia fantasma sutil (elimina o "buraco branco" sob os degraus) */}
                    {!isAnchor && y2 < zeroBY && (
                      <rect x={x + 8} y={y2} width={40} height={Math.max(0, zeroBY - y2)} rx={4} fill="currentColor" fillOpacity={0.08} />
                    )}
                    {/* Linha conectora pontilhada entre os degraus da ponte */}
                    {idx < bridgeSteps.length - 1 && (
                      <line x1={x + 56} y1={endY} x2={nextX} y2={endY} stroke="currentColor" strokeOpacity={0.35} strokeWidth={1.3} strokeDasharray="3 3" />
                    )}
                    {isZeroDelta ? (
                      <g>
                        <line x1={x + 8} y1={endY} x2={x + 48} y2={endY} stroke="currentColor" strokeOpacity={0.45} strokeWidth={2} />
                        <circle cx={x + 28} cy={endY} r={4} fill="currentColor" fillOpacity={0.5} />
                      </g>
                    ) : (
                      <motion.rect
                        x={x}
                        width={56}
                        rx={7}
                        fill={st.color}
                        initial={false}
                        animate={{ y: y1, height: h }}
                        transition={{ type: 'spring', stiffness: 190, damping: 22 }}
                      />
                    )}
                    <text x={x + 28} y={Math.max(14, y1 - 7)} textAnchor="middle" fontSize="10" fontWeight="700" fill="currentColor">
                      {!isAnchor && st.delta > 0 ? `+${fmtK(st.delta)}` : fmtK(st.delta)}
                    </text>
                    <text x={x + 28} y="176" textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.82">
                      {st.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          ) : (
            <div className="space-y-2 py-3 font-mono text-xs">
              <div className="flex justify-between rounded-lg bg-emerald-500/10 px-3 py-2 text-emerald-700 dark:text-emerald-300">
                <span>(+) Recebimento de clientes</span>
                <strong>{fmtBRL(res.caixaOperacional + 42000)}</strong>
              </div>
              <div className="flex justify-between rounded-lg bg-amber-500/10 px-3 py-2 text-amber-700 dark:text-amber-300">
                <span>(−) Pagamento a fornecedores</span>
                <strong>{fmtBRL(-26000)}</strong>
              </div>
              <div className="flex justify-between rounded-lg bg-amber-500/10 px-3 py-2 text-amber-700 dark:text-amber-300">
                <span>(−) Salários e tributos pagos</span>
                <strong>{fmtBRL(-16000)}</strong>
              </div>
            </div>
          )}
          <div className="flex justify-between border-t border-border/50 pt-2 font-mono text-xs font-bold text-text-primary">
            <span>= Caixa Operacional</span>
            <span data-testid="fin-u3-op-cash">{fmtBRL(res.caixaOperacional)}</span>
          </div>
        </div>

        {/* 3 Gavetas da DFC + DRA */}
        <div className="rounded-2xl border border-border/50 bg-surface-secondary/40 p-4 flex flex-col justify-between gap-3 text-xs">
          <div className="space-y-2">
            <div className="font-bold text-text-primary">3 Gavetas da DFC (CPC 03)</div>
            <div className="space-y-1.5 font-mono">
              <div className="flex justify-between rounded-lg bg-surface px-3 py-2"><span>1. Operacional</span><strong>{fmtBRL(res.caixaOperacional)}</strong></div>
              <div className="flex justify-between rounded-lg bg-surface px-3 py-2"><span>2. Investimento</span><strong>{fmtBRL(res.caixaInvestimento)}</strong></div>
              <div className="flex justify-between rounded-lg bg-surface px-3 py-2"><span>3. Financiamento</span><strong>{fmtBRL(res.caixaFinanciamento)}</strong></div>
              <div className="flex justify-between border-t border-border/60 pt-2 text-sm font-bold text-text-primary">
                <span>Variação de Caixa</span>
                <span>{fmtBRL(res.variacaoTotalCaixa)}</span>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-border/60 bg-surface p-3">
            <div className="text-[11px] font-semibold text-text-primary">
              DRA: Lucro {fmtBRL(lucroLiquido)} + ORA {fmtBRL(ora)} = <strong data-testid="fin-u3-dra-total">{fmtBRL(res.resultadoAbrangenteTotal)}</strong>
            </div>
            <p className="mt-0.5 text-[11px] text-text-muted">
              ORA são ganhos/perdas não realizados que vão direto ao PL sem passar pela DRE nem pelo caixa.
            </p>
          </div>
        </div>
      </div>

      {/* Sliders do Método Indireto */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
        <label className="rounded-xl border border-border/60 bg-surface-secondary/30 p-2.5">
          <div className="flex justify-between"><span>Lucro Líquido</span><span className="font-mono font-bold">{fmtBRL(lucroLiquido)}</span></div>
          <input type="range" min={10000} max={80000} step={2000} value={lucroLiquido} onChange={(e) => setLucroLiquido(Number(e.target.value))} className="mt-1.5 w-full accent-[#278d77]" />
        </label>
        <label className="rounded-xl border border-border/60 bg-surface-secondary/30 p-2.5">
          <div className="flex justify-between"><span>Depreciação (+)</span><span className="font-mono font-bold">{fmtBRL(depreciacao)}</span></div>
          <input type="range" min={0} max={20000} step={1000} value={depreciacao} onChange={(e) => setDepreciacao(Number(e.target.value))} className="mt-1.5 w-full accent-[#278d77]" />
        </label>
        <label className="rounded-xl border border-border/60 bg-surface-secondary/30 p-2.5">
          <div className="flex justify-between"><span>Clientes ↑ (−)</span><span className="font-mono font-bold">{fmtBRL(deltaClientes)}</span></div>
          <input type="range" min={0} max={30000} step={1000} value={deltaClientes} onChange={(e) => setDeltaClientes(Number(e.target.value))} className="mt-1.5 w-full accent-[#d28546]" />
        </label>
        <label className="rounded-xl border border-border/60 bg-surface-secondary/30 p-2.5">
          <div className="flex justify-between"><span>Fornecedores ↑ (+)</span><span className="font-mono font-bold">{fmtBRL(deltaFornecedores)}</span></div>
          <input type="range" min={0} max={20000} step={1000} value={deltaFornecedores} onChange={(e) => setDeltaFornecedores(Number(e.target.value))} className="mt-1.5 w-full accent-[#278d77]" />
        </label>
      </div>

      {/* VISUAL 2: Classificador rápido */}
      <div className="border-t border-border/50 pt-4 space-y-2">
        <h4 className="text-sm font-bold text-text-primary">2. Onde entra cada evento? (3 gavetas da DFC + DRA)</h4>
        <div className="grid gap-2 sm:grid-cols-2">
          {DFC_CLASSIFY_ITEMS.map((item) => {
            const p = picks[item.id];
            const ok = p === item.correct;
            return (
              <div key={item.id} className="rounded-2xl border border-border/60 bg-surface-secondary/30 p-3 space-y-2">
                <p className="text-xs font-semibold text-text-primary">{item.label}</p>
                <div className="flex flex-wrap gap-1">
                  {[
                    { id: 'operacional', label: 'Operacional' },
                    { id: 'investimento', label: 'Investimento' },
                    { id: 'financiamento', label: 'Financiamento' },
                    { id: 'dra', label: 'DRA (ORA)' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPicks((prev) => ({ ...prev, [item.id]: opt.id }))}
                      className={
                        'rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ' +
                        (p === opt.id
                          ? opt.id === item.correct
                            ? 'border-emerald-600 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'border-amber-600 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'border-border bg-surface text-text-secondary')
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {p && (
                  <p className="text-[11px] text-text-secondary">
                    {ok ? '✓ ' : '✗ '}
                    {item.why}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[11px] text-text-muted">
        <button type="button" onClick={() => setCompraImob((v) => (v === 12000 ? 0 : 12000))} className="rounded-full border border-border px-2.5 py-1">
          Máquina (Invest.): {fmtBRL(-compraImob)}
        </button>
        <button type="button" onClick={() => setEmprestimo((v) => (v === 20000 ? 0 : 20000))} className="rounded-full border border-border px-2.5 py-1">
          Empréstimo (Financ.): {fmtBRL(emprestimo)}
        </button>
        <button type="button" onClick={() => setOra((v) => (v === 4000 ? 0 : 4000))} className="rounded-full border border-border px-2.5 py-1">
          ORA (DRA): {fmtBRL(ora)}
        </button>
      </div>
    </section>
  );
}
