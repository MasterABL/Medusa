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

const fmtK = (v: number) =>
  `${v < 0 ? '−' : ''}${(Math.abs(v) / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`;

/* ============================================================================
 * FIN U1 (fin-mod-1): Mapa de Usuários (teclado) + Balança Proporcional Real + Competência×Caixa
 * ============================================================================ */
const ACCOUNTING_USERS = [
  {
    id: 'investidor',
    label: 'Investidor / Sócio',
    focus: 'Retorno, dividendos e valorização',
    reads:
      'Olha a DRE (lucro líquido) e o Patrimônio Líquido no Balanço para decidir se aporta ou mantém capital.',
    x: 112,
    y: 48,
  },
  {
    id: 'banco',
    label: 'Banco / Credor',
    focus: 'Liquidez e capacidade de pagamento',
    reads:
      'Analisa Caixa, Ativo Circulante vs. Passivo e geração de caixa para avaliar risco de empréstimo.',
    x: 528,
    y: 48,
  },
  {
    id: 'governo',
    label: 'Governo (Fisco)',
    focus: 'Base tributária e valor adicionado',
    reads:
      'Confere faturamento (ICMS/PIS/COFINS), LAIR (IRPJ/CSLL) e a riqueza gerada na DVA.',
    x: 112,
    y: 148,
  },
  {
    id: 'empregado',
    label: 'Empregado / Sindicato',
    focus: 'Estabilidade e continuidade',
    reads:
      'Acompanha a saúde financeira para saber se a empresa sustenta salários, PLR e empregos.',
    x: 528,
    y: 148,
  },
] as const;

export function FinU1PartidasLab() {
  const [activeUser, setActiveUser] = useState<string>(ACCOUNTING_USERS[0].id);
  const [selectedIds, setSelectedIds] = useState<string[]>([
    'aporte-socios',
    'energia-dez-jan',
  ]);
  const [activeEventId, setActiveEventId] = useState<string>('energia-dez-jan');
  const [pulseCount, setPulseCount] = useState(0);

  const state = applyFinU1Events(selectedIds);
  const hasAporte = selectedIds.includes('aporte-socios');

  const toggleEvent = (id: string) => {
    setActiveEventId(id);
    setPulseCount((c) => c + 1);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const activeEvent =
    FIN_U1_EVENTS.find((e) => e.id === activeEventId) ?? FIN_U1_EVENTS[0];
  const userInfo =
    ACCOUNTING_USERS.find((u) => u.id === activeUser) ?? ACCOUNTING_USERS[0];

  // Escala 100% proporcional real (sem piso artificial de 14px que distorce R$ 1k vs R$ 49k!)
  const MAX_BALANCE = 65000;
  const MAX_BAR_H = 112;
  const toH = (v: number) => (v <= 0 ? 0 : Math.max(2.5, (v / MAX_BALANCE) * MAX_BAR_H));

  const hCaixa = toH(state.caixa);
  const hMaquina = toH(state.maquina);
  const hClientes = toH(state.clientes);
  const hPl = toH(Math.max(0, state.pl));
  const hPassivo = toH(Math.max(0, state.passivo));

  const yCaixa = 136 - hCaixa;
  const yMaquina = yCaixa - hMaquina - (hCaixa > 0 && hMaquina > 0 ? 1.5 : 0);
  const yClientes =
    yMaquina - hClientes - ((hCaixa > 0 || hMaquina > 0) && hClientes > 0 ? 1.5 : 0);

  const yPl = 136 - hPl;
  const yPassivo = yPl - hPassivo - (hPl > 0 && hPassivo > 0 ? 1.5 : 0);

  return (
    <section
      aria-label="Laboratório interativo de Partidas Dobradas e Regime de Competência"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface px-4 py-5 sm:px-7 sm:py-7 space-y-8"
    >
      {/* Cabeçalho editorial */}
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border/50 pb-4">
        <div className="space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade I · Usuários, Partidas Dobradas &amp; Competência × Caixa
          </span>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
            Dinheiro em Movimento: Balança Patrimonial e Linha do Tempo
          </h3>
        </div>
        <span
          data-testid="fin-u1-balance-badge"
          className="rounded-full bg-emerald-500/15 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-300"
        >
          {state.balanced ? 'Ativo = Passivo + PL ✓' : 'Desequilibrada'}
        </span>
      </header>

      {/* BLOCO 1: Mapa Editorial dos Usuários (acessível por clique e teclado) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="text-sm sm:text-base font-bold text-text-primary">
            1. Quem lê a contabilidade da empresa?
          </h4>
          <span className="text-xs text-text-muted">
            Clique ou navegue com Tab / Enter
          </span>
        </div>

        <svg
          viewBox="0 0 640 196"
          className="w-full max-h-[215px]"
          role="group"
          aria-label="Mapa interativo dos usuários da informação contábil"
        >
          {ACCOUNTING_USERS.map((u) => {
            const isAct = u.id === activeUser;
            return (
              <g
                key={u.id}
                role="button"
                tabIndex={0}
                aria-pressed={isAct}
                aria-label={`${u.label}: ${u.focus}`}
                onClick={() => setActiveUser(u.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveUser(u.id);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                <line
                  x1={320}
                  y1={98}
                  x2={u.x}
                  y2={u.y}
                  stroke={isAct ? '#278d77' : 'currentColor'}
                  strokeOpacity={isAct ? 0.95 : 0.22}
                  strokeWidth={isAct ? 3 : 1.5}
                  strokeDasharray={isAct ? 'none' : '5 4'}
                />
                <rect
                  x={u.x - 92}
                  y={u.y - 25}
                  width={184}
                  height={50}
                  rx={16}
                  fill={isAct ? '#143f37' : 'currentColor'}
                  fillOpacity={isAct ? 1 : 0.06}
                  stroke={isAct ? '#94dfc8' : 'currentColor'}
                  strokeOpacity={isAct ? 1 : 0.24}
                  strokeWidth={isAct ? 2.2 : 1.2}
                />
                <text
                  x={u.x}
                  y={u.y + 5}
                  textAnchor="middle"
                  fontSize="13.5"
                  fontWeight="700"
                  fill={isAct ? '#ffffff' : 'currentColor'}
                >
                  {u.label}
                </text>
              </g>
            );
          })}
          {/* Empresa no centro */}
          <rect x={248} y={66} width={144} height={64} rx={18} fill="#278d77" />
          <text
            x={320}
            y={94}
            textAnchor="middle"
            fontSize="14"
            fontWeight="800"
            fill="#ffffff"
          >
            EMPRESA
          </text>
          <text
            x={320}
            y={114}
            textAnchor="middle"
            fontSize="11.5"
            fill="#e2faf2"
          >
            Balanço · DRE · DFC
          </text>
        </svg>

        <p
          aria-live="polite"
          className="border-l-2 border-[#278d77] pl-3.5 text-sm leading-relaxed text-text-secondary"
        >
          <strong className="text-text-primary">{userInfo.focus}:</strong>{' '}
          {userInfo.reads}
        </p>
      </div>

      {/* BLOCO 2: Balança Proporcional Real + Lançamentos */}
      <div className="border-t border-border/50 pt-6 space-y-5">
        <div className="space-y-1">
          <h4 className="text-sm sm:text-base font-bold text-text-primary">
            2. Balança Proporcional das Partidas Dobradas
          </h4>
          <p className="text-xs sm:text-sm text-text-secondary">
            Ligue ou desligue eventos reais abaixo: a altura de cada bloco segue a proporção exata em reais.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr] items-start">
          {/* Palco da Balança (sem caixa aninhada pesada) */}
          <div className="space-y-4">
            <svg
              viewBox="0 0 460 228"
              className="w-full"
              role="img"
              aria-label="Balança proporcional entre Ativo à esquerda e Passivo mais Patrimônio Líquido à direita"
            >
              {/* Base e pilar */}
              <rect x="184" y="204" width="92" height="10" rx="5" fill="#278d77" fillOpacity="0.25" />
              <rect x="226" y="136" width="8" height="70" rx="4" fill="#278d77" fillOpacity="0.42" />
              <circle cx="230" cy="136" r="8" fill="#143f37" />

              {/* Travessa com mola explicativa a cada clique */}
              <motion.g
                key={pulseCount}
                style={{ transformOrigin: '230px 136px' }}
                initial={{ rotate: pulseCount === 0 ? 0 : -2.6 }}
                animate={{ rotate: 0 }}
                transition={{ type: 'spring', stiffness: 150, damping: 13 }}
              >
                <line
                  x1="54"
                  y1="136"
                  x2="406"
                  y2="136"
                  stroke="#143f37"
                  strokeWidth="4"
                  strokeLinecap="round"
                />

                {/* Prato esquerdo: ATIVO (blocos 100% proporcionais) */}
                <rect x="44" y="136" width="136" height="8" rx="4" fill="#278d77" />
                {state.caixa > 0 && (
                  <g>
                    <motion.rect
                      x="60"
                      width="104"
                      rx="5"
                      fill="#278d77"
                      initial={false}
                      animate={{ y: yCaixa, height: hCaixa }}
                      transition={{ type: 'spring', stiffness: 180, damping: 20 }}
                    />
                    {hCaixa >= 20 && (
                      <text
                        x="112"
                        y={yCaixa + hCaixa / 2 + 4}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="700"
                        fill="#ffffff"
                      >
                        Caixa {fmtK(state.caixa)}
                      </text>
                    )}
                  </g>
                )}
                {state.maquina > 0 && (
                  <g>
                    <motion.rect
                      x="60"
                      width="104"
                      rx="5"
                      fill="#2a6f97"
                      initial={false}
                      animate={{ y: yMaquina, height: hMaquina }}
                      transition={{ type: 'spring', stiffness: 180, damping: 20 }}
                    />
                    {hMaquina >= 20 && (
                      <text
                        x="112"
                        y={yMaquina + hMaquina / 2 + 4}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="700"
                        fill="#ffffff"
                      >
                        Máquina {fmtK(state.maquina)}
                      </text>
                    )}
                  </g>
                )}
                {state.clientes > 0 && (
                  <g>
                    <motion.rect
                      x="60"
                      width="104"
                      rx="5"
                      fill="#3a9d86"
                      initial={false}
                      animate={{ y: yClientes, height: hClientes }}
                      transition={{ type: 'spring', stiffness: 180, damping: 20 }}
                    />
                    {hClientes >= 20 ? (
                      <text
                        x="112"
                        y={yClientes + hClientes / 2 + 4}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="700"
                        fill="#ffffff"
                      >
                        Clientes {fmtK(state.clientes)}
                      </text>
                    ) : (
                      <text
                        x="112"
                        y={Math.max(16, yClientes - 6)}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill="#278d77"
                      >
                        Clientes {fmtK(state.clientes)}
                      </text>
                    )}
                  </g>
                )}
                {state.ativo === 0 && (
                  <text
                    x="112"
                    y="118"
                    textAnchor="middle"
                    fontSize="12"
                    fill="currentColor"
                    opacity="0.55"
                  >
                    Sem ativos
                  </text>
                )}

                {/* Prato direito: PASSIVO + PL (100% proporcional — fatia fina ganha rótulo acima!) */}
                <rect x="280" y="136" width="136" height="8" rx="4" fill="#d28546" />
                {state.pl > 0 && (
                  <g>
                    <motion.rect
                      x="296"
                      width="104"
                      rx="5"
                      fill="#1f6f5f"
                      initial={false}
                      animate={{ y: yPl, height: hPl }}
                      transition={{ type: 'spring', stiffness: 180, damping: 20 }}
                    />
                    {hPl >= 20 && (
                      <text
                        x="348"
                        y={yPl + hPl / 2 + 4}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="700"
                        fill="#ffffff"
                      >
                        PL {fmtK(state.pl)}
                      </text>
                    )}
                  </g>
                )}
                {state.passivo > 0 && (
                  <g>
                    <motion.rect
                      x="296"
                      width="104"
                      rx="3"
                      fill="#d28546"
                      initial={false}
                      animate={{ y: yPassivo, height: hPassivo }}
                      transition={{ type: 'spring', stiffness: 180, damping: 20 }}
                    />
                    {hPassivo >= 20 ? (
                      <text
                        x="348"
                        y={yPassivo + hPassivo / 2 + 4}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="700"
                        fill="#ffffff"
                      >
                        Passivo {fmtK(state.passivo)}
                      </text>
                    ) : (
                      <text
                        x="348"
                        y={Math.max(16, yPassivo - 6)}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill="#d28546"
                      >
                        Passivo {fmtK(state.passivo)}
                      </text>
                    )}
                  </g>
                )}
                {state.passivo + state.pl === 0 && (
                  <text
                    x="348"
                    y="118"
                    textAnchor="middle"
                    fontSize="12"
                    fill="currentColor"
                    opacity="0.55"
                  >
                    Sem origens
                  </text>
                )}
              </motion.g>

              <text x="112" y="168" textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor">
                ATIVO (Aplicação)
              </text>
              <text x="112" y="187" textAnchor="middle" fontSize="14" fontWeight="800" fill="#278d77">
                {fmtBRL(state.ativo)}
              </text>
              <text x="348" y="168" textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor">
                PASSIVO + PL (Origem)
              </text>
              <text x="348" y="187" textAnchor="middle" fontSize="14" fontWeight="800" fill="#d28546">
                {fmtBRL(state.passivo + state.pl)}
              </text>
            </svg>

            {/* Composição exata em chips legíveis */}
            <div className="flex flex-wrap gap-2 text-xs font-mono">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-secondary/70 px-3 py-1 text-text-primary">
                <span className="h-2.5 w-2.5 rounded-full bg-[#278d77]" />
                Caixa {fmtBRL(state.caixa)}
              </span>
              {state.maquina > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-secondary/70 px-3 py-1 text-text-primary">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#2a6f97]" />
                  Máquina {fmtBRL(state.maquina)}
                </span>
              )}
              {state.clientes > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-secondary/70 px-3 py-1 text-text-primary">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#3a9d86]" />
                  Clientes {fmtBRL(state.clientes)}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-secondary/70 px-3 py-1 text-text-primary">
                <span className="h-2.5 w-2.5 rounded-full bg-[#d28546]" />
                Passivo {fmtBRL(state.passivo)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-secondary/70 px-3 py-1 text-text-primary">
                <span className="h-2.5 w-2.5 rounded-full bg-[#1f6f5f]" />
                PL {fmtBRL(state.pl)}
              </span>
            </div>

            {/* Animação explicativa do último lançamento */}
            <motion.div
              key={`${activeEvent.id}-${pulseCount}`}
              initial={{ opacity: 0.4, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="border-l-2 border-[#143f37] dark:border-[#94dfc8] pl-3.5 space-y-1.5"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span className="rounded-md bg-[#278d77]/15 px-2 py-0.5 font-bold text-[#143f37] dark:text-[#94dfc8]">
                  D: {activeEvent.debitAccount}
                </span>
                <span className="text-text-muted">⇄</span>
                <span className="rounded-md bg-[#d28546]/15 px-2 py-0.5 font-bold text-[#9a531d] dark:text-[#f2cfa0]">
                  C: {activeEvent.creditAccount}
                </span>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-text-secondary">
                <strong className="text-text-primary">{activeEvent.title}:</strong>{' '}
                {activeEvent.explanation}
              </p>
            </motion.div>

            {state.maquinaBlocked && (
              <p
                role="status"
                data-testid="fin-u1-cash-warning"
                className="rounded-xl bg-amber-500/12 px-3.5 py-2.5 text-xs sm:text-sm text-amber-800 dark:text-amber-200"
              >
                <strong>Sem saldo em Caixa para comprar à vista:</strong> ative o{' '}
                <em>Aporte de capital dos sócios</em> para liberar os R$ 15.000 da impressora.
              </p>
            )}
          </div>

          {/* Lista limpa de lançamentos (sem excesso de aninhamento) */}
          <div className="space-y-2.5">
            {FIN_U1_EVENTS.map((ev) => {
              const selected = selectedIds.includes(ev.id);
              const needsCash = ev.id === 'compra-maquina-vista' && !hasAporte;
              const effectiveActive = selected && !needsCash;
              return (
                <button
                  key={ev.id}
                  type="button"
                  aria-pressed={effectiveActive}
                  onClick={() => toggleEvent(ev.id)}
                  className={
                    'flex w-full flex-col items-start gap-1.5 rounded-2xl border p-3.5 text-left transition-colors ' +
                    (effectiveActive
                      ? 'border-[#143f37] bg-surface-secondary/75 dark:border-[#94dfc8]/60'
                      : needsCash
                        ? 'border-amber-500/40 bg-amber-500/5 hover:bg-amber-500/10'
                        : 'border-border/60 bg-transparent hover:bg-surface-secondary/40')
                  }
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-text-primary">
                      {ev.title}
                    </span>
                    <span
                      className={
                        'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ' +
                        (effectiveActive
                          ? 'bg-[#143f37] text-white'
                          : needsCash
                            ? 'bg-amber-500/20 text-amber-800 dark:text-amber-200'
                            : 'bg-surface-secondary text-text-muted')
                      }
                    >
                      {effectiveActive ? 'Lançado' : needsCash ? 'Requer Caixa' : 'Fora'}
                    </span>
                  </div>
                  <span className="text-xs font-mono text-text-secondary">
                    D: {ev.debitAccount} · C: {ev.creditAccount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* BLOCO 3: Linha do Tempo Dupla Competência (DRE) × Caixa (Banco) */}
      <div className="border-t border-border/50 pt-6 space-y-4">
        <h4 className="text-sm sm:text-base font-bold text-text-primary">
          3. Linha do Tempo: Competência (DRE) × Caixa (Banco)
        </h4>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-surface-secondary/50 p-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono text-text-muted">
              <span>DEZEMBRO · Fato Gerador</span>
              <span className="rounded-full bg-[#278d77]/15 px-2.5 py-0.5 font-bold text-[#143f37] dark:text-[#94dfc8]">
                Competência (DRE)
              </span>
            </div>
            <div
              data-testid="fin-u1-dre-dec"
              className="text-2xl font-bold font-mono tabular-nums text-text-primary"
            >
              {fmtBRL(state.dreDec)}
            </div>
            <p className="text-xs sm:text-sm text-text-secondary">
              Caixa real em Dezembro:{' '}
              <strong data-testid="fin-u1-cash-dec">{fmtBRL(state.cashDec)}</strong>
            </p>
          </div>
          <div className="rounded-2xl bg-surface-secondary/50 p-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono text-text-muted">
              <span>JANEIRO · Liquidação Bancária</span>
              <span className="rounded-full bg-[#d28546]/15 px-2.5 py-0.5 font-bold text-[#9a531d] dark:text-[#f2cfa0]">
                Fluxo de Caixa
              </span>
            </div>
            <div
              data-testid="fin-u1-cash-jan"
              className="text-2xl font-bold font-mono tabular-nums text-text-primary"
            >
              {fmtBRL(state.cashJan)}
            </div>
            <p className="text-xs sm:text-sm text-text-secondary">
              Boletos vencendo em 10/01 e vendas a prazo mexem no banco só aqui — não na DRE de janeiro.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * FIN U2 (fin-mod-2): Cascata Visual (Waterfall SVG) da DRE + Classificação no Balanço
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
  const [activeSlider, setActiveSlider] = useState<string | null>(null);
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

  const wfSteps = [
    { key: 'rec', label: 'Rec. Bruta', start: 0, end: receitaBruta, color: '#278d77', total: true },
    { key: 'imp', label: '−Impostos', start: receitaBruta, end: dre.receitaLiquida, color: '#d28546', total: false },
    { key: 'rl', label: 'Rec. Líq.', start: 0, end: dre.receitaLiquida, color: '#2a6f97', total: true },
    { key: 'cpv', label: '−CPV', start: dre.receitaLiquida, end: dre.lucroBruto, color: '#c96a5b', total: false },
    { key: 'lb', label: 'L. Bruto', start: 0, end: dre.lucroBruto, color: '#1f6f5f', total: true },
    { key: 'op', label: '−Desp.Op', start: dre.lucroBruto, end: dre.ebit, color: '#c96a5b', total: false },
    { key: 'jur', label: '−Juros', start: dre.ebit, end: dre.lair, color: '#d28546', total: false },
    { key: 'ir', label: '−IR/CSLL', start: dre.lair, end: dre.lucroLiquido, color: '#b35a68', total: false },
    { key: 'll', label: 'L. Líquido', start: 0, end: dre.lucroLiquido, color: dre.lucroLiquido >= 0 ? '#143f37' : '#be123c', total: true },
  ];

  const maxY = Math.max(receitaBruta, 1);
  const minY = Math.min(0, dre.lucroBruto, dre.ebit, dre.lair, dre.lucroLiquido);
  const spanY = Math.max(maxY - minY, 1);
  const toY = (val: number) => 30 + ((maxY - val) / spanY) * 155;
  const zeroY = toY(0);

  return (
    <section
      aria-label="Laboratório interativo de Balanço Patrimonial e Cascata da DRE"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface px-4 py-5 sm:px-7 sm:py-7 space-y-8"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border/50 pb-4">
        <div className="space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade II · Cascata da DRE &amp; Uso Real do Bem no Balanço
          </span>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
            Do Faturamento ao Lucro Líquido (Waterfall Interativo)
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
            setActiveSlider(null);
          }}
          className="rounded-full border border-border px-3.5 py-1.5 text-xs sm:text-sm font-medium hover:bg-surface-secondary/50 transition-colors"
        >
          Exemplo da aula (R$ 100k)
        </button>
      </header>

      {/* Gráfico Waterfall amplo e legível (com scroll suave no celular sem espremer fonte) */}
      <div className="space-y-2">
        <div className="overflow-x-auto pb-1">
          <svg
            viewBox="0 0 760 232"
            className="w-full min-w-[600px]"
            role="img"
            aria-label="Gráfico cascata Waterfall da DRE com linhas conectoras"
          >
            <line
              x1="18"
              y1={zeroY}
              x2="742"
              y2={zeroY}
              stroke="currentColor"
              strokeOpacity="0.28"
              strokeDasharray="3 3"
            />
            {wfSteps.map((s, idx) => {
              const x = 24 + idx * 80;
              const y1 = toY(Math.max(s.start, s.end));
              const y2 = toY(Math.min(s.start, s.end));
              const h = Math.max(4, y2 - y1);
              const deltaVal = s.total ? s.end : s.end - s.start;
              const endY = toY(s.end);
              const nextX = x + 80;
              const highlighted = activeSlider === s.key;
              return (
                <g key={s.label}>
                  {!s.total && y2 < zeroY && (
                    <rect
                      x={x + 8}
                      y={y2}
                      width={38}
                      height={Math.max(0, zeroY - y2)}
                      rx={4}
                      fill="currentColor"
                      fillOpacity={0.07}
                    />
                  )}
                  {idx < wfSteps.length - 1 && (
                    <line
                      x1={x + 54}
                      y1={endY}
                      x2={nextX}
                      y2={endY}
                      stroke="currentColor"
                      strokeOpacity={0.34}
                      strokeWidth={1.3}
                      strokeDasharray="3 3"
                    />
                  )}
                  <motion.rect
                    x={x}
                    width={54}
                    rx={7}
                    fill={s.color}
                    stroke={highlighted ? '#94dfc8' : 'none'}
                    strokeWidth={highlighted ? 2.5 : 0}
                    initial={false}
                    animate={{ y: y1, height: h }}
                    transition={{ type: 'spring', stiffness: 200, damping: 24 }}
                  />
                  <text
                    x={x + 27}
                    y={Math.max(18, y1 - 8)}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill="currentColor"
                  >
                    {fmtK(deltaVal)}
                  </text>
                  <text
                    x={x + 27}
                    y="214"
                    textAnchor="middle"
                    fontSize="11.5"
                    fill="currentColor"
                    opacity="0.86"
                  >
                    {s.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        <p className="text-xs text-text-muted sm:hidden">
          Arraste o gráfico para o lado para ver todos os degraus da DRE com folga.
        </p>
      </div>

      {/* Controles planos em grade limpa (sem bordas duplicadas pesadas) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
        <label className="rounded-2xl bg-surface-secondary/45 p-3.5 space-y-2">
          <div className="flex justify-between font-medium">
            <span>Receita Bruta</span>
            <span className="font-mono font-bold">{fmtBRL(receitaBruta)}</span>
          </div>
          <input
            type="range"
            min={50000}
            max={200000}
            step={5000}
            value={receitaBruta}
            onChange={(e) => {
              setActiveSlider('rec');
              setReceitaBruta(Number(e.target.value));
            }}
            className="w-full accent-[#278d77]"
          />
        </label>
        <label className="rounded-2xl bg-surface-secondary/45 p-3.5 space-y-2">
          <div className="flex justify-between font-medium">
            <span>Impostos s/ Vendas</span>
            <span className="font-mono font-bold">{fmtBRL(deducoes)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={50000}
            step={2000}
            value={deducoes}
            onChange={(e) => {
              setActiveSlider('imp');
              setDeducoes(Number(e.target.value));
            }}
            className="w-full accent-[#d28546]"
          />
        </label>
        <label className="rounded-2xl bg-surface-secondary/45 p-3.5 space-y-2">
          <div className="flex justify-between font-medium">
            <span>CPV / CMV</span>
            <span className="font-mono font-bold">{fmtBRL(cpv)}</span>
          </div>
          <input
            type="range"
            min={10000}
            max={120000}
            step={5000}
            value={cpv}
            onChange={(e) => {
              setActiveSlider('cpv');
              setCpv(Number(e.target.value));
            }}
            className="w-full accent-[#c96a5b]"
          />
        </label>
        <label className="rounded-2xl bg-surface-secondary/45 p-3.5 space-y-2">
          <div className="flex justify-between font-medium">
            <span>Desp. Operacionais</span>
            <span className="font-mono font-bold">{fmtBRL(despOp)}</span>
          </div>
          <input
            type="range"
            min={5000}
            max={60000}
            step={1000}
            value={despOp}
            onChange={(e) => {
              setActiveSlider('op');
              setDespOp(Number(e.target.value));
            }}
            className="w-full accent-[#c96a5b]"
          />
        </label>
        <label className="rounded-2xl bg-surface-secondary/45 p-3.5 space-y-2">
          <div className="flex justify-between font-medium">
            <span>Desp. Financeiras (Juros)</span>
            <span className="font-mono font-bold">{fmtBRL(despFin)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={25000}
            step={1000}
            value={despFin}
            onChange={(e) => {
              setActiveSlider('jur');
              setDespFin(Number(e.target.value));
            }}
            className="w-full accent-[#d28546]"
          />
        </label>
        <div className="rounded-2xl bg-[#143f37]/10 dark:bg-[#94dfc8]/10 p-3.5 flex flex-col justify-center">
          <span className="text-xs text-text-muted">Resultado Final (DRE)</span>
          <span
            data-testid="fin-u2-net-profit"
            className="text-2xl font-bold font-mono tabular-nums text-text-primary"
          >
            {fmtBRL(dre.lucroLiquido)}
          </span>
          <span className="text-xs text-text-secondary">
            Margem Bruta {dre.margemBrutaPct}% · Líquida {dre.margemLiquidaPct}%
          </span>
        </div>
      </div>

      {/* Classificador pelo uso real do bem */}
      <div className="border-t border-border/50 pt-6 space-y-3">
        <h4 className="text-sm sm:text-base font-bold text-text-primary">
          2. Balanço Patrimonial: o mesmo bem muda de conta conforme o uso
        </h4>
        <div className="grid gap-3 sm:grid-cols-3">
          {ASSET_CLASSIFICATION_CASES.map((c) => {
            const picked = answers[c.id];
            const ok = picked === c.correct;
            return (
              <div
                key={c.id}
                className="rounded-2xl bg-surface-secondary/45 p-4 space-y-3"
              >
                <p className="text-sm font-semibold leading-snug text-text-primary">
                  {c.item}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'estoque', label: 'Estoque' },
                    { id: 'imobilizado', label: 'Imobilizado' },
                    { id: 'intangivel', label: 'Intangível' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [c.id]: opt.id }))
                      }
                      className={
                        'rounded-full px-3 py-1.5 text-xs font-semibold border transition-colors ' +
                        (picked === opt.id
                          ? opt.id === c.correct
                            ? 'border-emerald-600 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'border-amber-600 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'border-border bg-surface text-text-secondary hover:text-text-primary')
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {picked && (
                  <p className="text-xs leading-relaxed text-text-secondary">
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
 * FIN U3 (fin-mod-3): Ponte Lucro -> Caixa (DFC CPC 03) + 3 Gavetas + DRA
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
  const [activeBridgeKey, setActiveBridgeKey] = useState<string | null>(null);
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

  const s1 = lucroLiquido;
  const s2 = s1 + depreciacao;
  const s3 = s2 - deltaClientes;
  const s4 = s3 + deltaFornecedores;

  const bridgeSteps = [
    { key: 'lucro', label: 'Lucro (DRE)', start: 0, end: s1, color: '#2a6f97', delta: s1 },
    { key: 'dep', label: '+Deprec.', start: s1, end: s2, color: '#278d77', delta: depreciacao },
    { key: 'cli', label: '−Clientes ↑', start: s2, end: s3, color: '#d28546', delta: -deltaClientes },
    { key: 'forn', label: '+Fornec. ↑', start: s3, end: s4, color: '#278d77', delta: deltaFornecedores },
    { key: 'cx', label: '= Caixa Op.', start: 0, end: s4, color: '#143f37', delta: s4 },
  ];

  const maxB = Math.max(s1, s2, s3, s4, 40000);
  const minB = Math.min(0, s3, s4);
  const spanB = Math.max(maxB - minB, 1);
  const toBY = (v: number) => 28 + ((maxB - v) / spanB) * 140;
  const zeroBY = toBY(0);

  return (
    <section
      aria-label="Laboratório interativo de DRA e DFC (Método Direto e Indireto)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface px-4 py-5 sm:px-7 sm:py-7 space-y-8"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border/50 pb-4">
        <div className="space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade III · Ponte Lucro → Caixa (DFC CPC 03) &amp; DRA
          </span>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
            Por que Lucro na DRE ≠ Dinheiro no Banco
          </h3>
        </div>
        <div className="flex gap-2" role="group" aria-label="Método da DFC">
          {(['indireto', 'direto'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={method === m}
              onClick={() => setMethod(m)}
              className={
                'rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors ' +
                (method === m
                  ? 'bg-[#143f37] text-white'
                  : 'border border-border bg-surface text-text-secondary hover:text-text-primary')
              }
            >
              {m === 'indireto' ? 'Método Indireto' : 'Método Direto'}
            </button>
          ))}
        </div>
      </header>

      {/* Ponte Visual + 3 Gavetas da DFC (sem cartões empilhados com borda dupla) */}
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr] items-start">
        <div className="space-y-3">
          <h4 className="text-sm font-bold text-text-primary">
            {method === 'indireto'
              ? 'Ponte Visual (Método Indireto): ajustando o Lucro até o Caixa Operacional'
              : 'Método Direto: entradas e saídas brutas fecham no mesmo Caixa Operacional'}
          </h4>
          {method === 'indireto' ? (
            <svg
              viewBox="0 0 480 214"
              className="w-full"
              role="img"
              aria-label="Gráfico ponte Lucro para Caixa Operacional com linhas conectoras"
            >
              <line
                x1="14"
                y1={zeroBY}
                x2="466"
                y2={zeroBY}
                stroke="currentColor"
                strokeOpacity="0.28"
                strokeDasharray="3 3"
              />
              {bridgeSteps.map((st, idx) => {
                const x = 22 + idx * 90;
                const y1 = toBY(Math.max(st.start, st.end));
                const y2 = toBY(Math.min(st.start, st.end));
                const isAnchor = idx === 0 || idx === bridgeSteps.length - 1;
                const isZeroDelta = !isAnchor && st.delta === 0;
                const h = Math.max(5, y2 - y1);
                const endY = toBY(st.end);
                const nextX = x + 90;
                const highlighted = activeBridgeKey === st.key;
                return (
                  <g key={st.label}>
                    {!isAnchor && y2 < zeroBY && (
                      <rect
                        x={x + 10}
                        y={y2}
                        width={42}
                        height={Math.max(0, zeroBY - y2)}
                        rx={4}
                        fill="currentColor"
                        fillOpacity={0.08}
                      />
                    )}
                    {idx < bridgeSteps.length - 1 && (
                      <line
                        x1={x + 62}
                        y1={endY}
                        x2={nextX}
                        y2={endY}
                        stroke="currentColor"
                        strokeOpacity={0.36}
                        strokeWidth={1.4}
                        strokeDasharray="3 3"
                      />
                    )}
                    {isZeroDelta ? (
                      <g>
                        <line
                          x1={x + 10}
                          y1={endY}
                          x2={x + 52}
                          y2={endY}
                          stroke="currentColor"
                          strokeOpacity={0.5}
                          strokeWidth={2.2}
                        />
                        <circle cx={x + 31} cy={endY} r={4.5} fill="currentColor" fillOpacity={0.55} />
                      </g>
                    ) : (
                      <motion.rect
                        x={x}
                        width={62}
                        rx={8}
                        fill={st.color}
                        stroke={highlighted ? '#94dfc8' : 'none'}
                        strokeWidth={highlighted ? 2.5 : 0}
                        initial={false}
                        animate={{ y: y1, height: h }}
                        transition={{ type: 'spring', stiffness: 190, damping: 22 }}
                      />
                    )}
                    <text
                      x={x + 31}
                      y={Math.max(18, y1 - 8)}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="700"
                      fill="currentColor"
                    >
                      {!isAnchor && st.delta > 0 ? `+${fmtK(st.delta)}` : fmtK(st.delta)}
                    </text>
                    <text
                      x={x + 31}
                      y="198"
                      textAnchor="middle"
                      fontSize="11.5"
                      fill="currentColor"
                      opacity="0.86"
                    >
                      {st.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          ) : (
            <div className="space-y-2.5 py-2 font-mono text-sm">
              <div className="flex justify-between rounded-xl bg-emerald-500/10 px-4 py-3 text-emerald-700 dark:text-emerald-300">
                <span>(+) Recebimento de clientes</span>
                <strong>{fmtBRL(res.caixaOperacional + 42000)}</strong>
              </div>
              <div className="flex justify-between rounded-xl bg-amber-500/10 px-4 py-3 text-amber-700 dark:text-amber-300">
                <span>(−) Pagamento a fornecedores</span>
                <strong>{fmtBRL(-26000)}</strong>
              </div>
              <div className="flex justify-between rounded-xl bg-amber-500/10 px-4 py-3 text-amber-700 dark:text-amber-300">
                <span>(−) Salários e tributos pagos</span>
                <strong>{fmtBRL(-16000)}</strong>
              </div>
            </div>
          )}
          <div className="flex justify-between border-t border-border/50 pt-3 font-mono text-sm font-bold text-text-primary">
            <span>= Caixa Operacional</span>
            <span data-testid="fin-u3-op-cash">{fmtBRL(res.caixaOperacional)}</span>
          </div>
        </div>

        {/* 3 Gavetas da DFC + DRA em layout editorial limpo */}
        <div className="rounded-2xl bg-surface-secondary/50 p-4 sm:p-5 space-y-4">
          <div className="space-y-2.5">
            <h4 className="text-sm font-bold text-text-primary">3 Gavetas da DFC (CPC 03)</h4>
            <div className="divide-y divide-border/50 font-mono text-sm">
              <div className="flex justify-between py-2">
                <span>1. Operacional</span>
                <strong>{fmtBRL(res.caixaOperacional)}</strong>
              </div>
              <div className="flex justify-between py-2">
                <span>2. Investimento</span>
                <strong>{fmtBRL(res.caixaInvestimento)}</strong>
              </div>
              <div className="flex justify-between py-2">
                <span>3. Financiamento</span>
                <strong>{fmtBRL(res.caixaFinanciamento)}</strong>
              </div>
              <div className="flex justify-between pt-3 text-base font-bold text-text-primary">
                <span>Variação de Caixa</span>
                <span>{fmtBRL(res.variacaoTotalCaixa)}</span>
              </div>
            </div>
          </div>
          <div className="border-t border-border/50 pt-3 space-y-1">
            <div className="text-xs sm:text-sm font-semibold text-text-primary">
              DRA: Lucro {fmtBRL(lucroLiquido)} + ORA {fmtBRL(ora)} ={' '}
              <strong data-testid="fin-u3-dra-total">
                {fmtBRL(res.resultadoAbrangenteTotal)}
              </strong>
            </div>
            <p className="text-xs leading-relaxed text-text-secondary">
              ORA são ganhos ou perdas não realizados que vão direto ao PL sem passar pela DRE nem pelo caixa.
            </p>
          </div>
        </div>
      </div>

      {/* Sliders do Método Indireto */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm">
        <label className="rounded-2xl bg-surface-secondary/45 p-3.5 space-y-2">
          <div className="flex justify-between">
            <span>Lucro Líquido</span>
            <span className="font-mono font-bold">{fmtBRL(lucroLiquido)}</span>
          </div>
          <input
            type="range"
            min={10000}
            max={80000}
            step={2000}
            value={lucroLiquido}
            onChange={(e) => {
              setActiveBridgeKey('lucro');
              setLucroLiquido(Number(e.target.value));
            }}
            className="w-full accent-[#278d77]"
          />
        </label>
        <label className="rounded-2xl bg-surface-secondary/45 p-3.5 space-y-2">
          <div className="flex justify-between">
            <span>Depreciação (+)</span>
            <span className="font-mono font-bold">{fmtBRL(depreciacao)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={20000}
            step={1000}
            value={depreciacao}
            onChange={(e) => {
              setActiveBridgeKey('dep');
              setDepreciacao(Number(e.target.value));
            }}
            className="w-full accent-[#278d77]"
          />
        </label>
        <label className="rounded-2xl bg-surface-secondary/45 p-3.5 space-y-2">
          <div className="flex justify-between">
            <span>Clientes ↑ (−)</span>
            <span className="font-mono font-bold">{fmtBRL(deltaClientes)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={30000}
            step={1000}
            value={deltaClientes}
            onChange={(e) => {
              setActiveBridgeKey('cli');
              setDeltaClientes(Number(e.target.value));
            }}
            className="w-full accent-[#d28546]"
          />
        </label>
        <label className="rounded-2xl bg-surface-secondary/45 p-3.5 space-y-2">
          <div className="flex justify-between">
            <span>Fornecedores ↑ (+)</span>
            <span className="font-mono font-bold">{fmtBRL(deltaFornecedores)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={20000}
            step={1000}
            value={deltaFornecedores}
            onChange={(e) => {
              setActiveBridgeKey('forn');
              setDeltaFornecedores(Number(e.target.value));
            }}
            className="w-full accent-[#278d77]"
          />
        </label>
      </div>

      {/* Classificador rápido */}
      <div className="border-t border-border/50 pt-6 space-y-3">
        <h4 className="text-sm sm:text-base font-bold text-text-primary">
          2. Onde entra cada evento? (3 gavetas da DFC + DRA)
        </h4>
        <div className="grid gap-3 sm:grid-cols-2">
          {DFC_CLASSIFY_ITEMS.map((item) => {
            const p = picks[item.id];
            const ok = p === item.correct;
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-surface-secondary/45 p-4 space-y-2.5"
              >
                <p className="text-sm font-semibold text-text-primary">{item.label}</p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'operacional', label: 'Operacional' },
                    { id: 'investimento', label: 'Investimento' },
                    { id: 'financiamento', label: 'Financiamento' },
                    { id: 'dra', label: 'DRA (ORA)' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setPicks((prev) => ({ ...prev, [item.id]: opt.id }))
                      }
                      className={
                        'rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ' +
                        (p === opt.id
                          ? opt.id === item.correct
                            ? 'border-emerald-600 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'border-amber-600 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'border-border bg-surface text-text-secondary hover:text-text-primary')
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {p && (
                  <p className="text-xs leading-relaxed text-text-secondary">
                    {ok ? '✓ ' : '✗ '}
                    {item.why}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
        <button
          type="button"
          onClick={() => setCompraImob((v) => (v === 12000 ? 0 : 12000))}
          className="rounded-full border border-border px-3 py-1.5 hover:bg-surface-secondary/50 transition-colors"
        >
          Máquina (Invest.): {fmtBRL(-compraImob)}
        </button>
        <button
          type="button"
          onClick={() => setEmprestimo((v) => (v === 20000 ? 0 : 20000))}
          className="rounded-full border border-border px-3 py-1.5 hover:bg-surface-secondary/50 transition-colors"
        >
          Empréstimo (Financ.): {fmtBRL(emprestimo)}
        </button>
        <button
          type="button"
          onClick={() => setOra((v) => (v === 4000 ? 0 : 4000))}
          className="rounded-full border border-border px-3 py-1.5 hover:bg-surface-secondary/50 transition-colors"
        >
          ORA (DRA): {fmtBRL(ora)}
        </button>
      </div>
    </section>
  );
}
