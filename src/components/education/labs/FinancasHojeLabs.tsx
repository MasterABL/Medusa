'use client';

import React, { useState } from 'react';
import {
  FIN_U1_EVENTS,
  applyFinU1Events,
  calculateDfcAndDra,
  calculateDreCascade,
} from './faculdadeHojeModel';

const fmtBRL = (v: number) =>
  `${v < 0 ? '−' : ''}R$ ${Math.abs(v).toLocaleString('pt-BR')}`;

/* ============================================================================
 * FIN U1 (fin-mod-1): Usuários + Partidas Dobradas + Competência vs. Caixa
 * ============================================================================ */
const ACCOUNTING_USERS = [
  {
    id: 'investidor',
    label: 'Investidor / Sócio',
    focus: 'Retorno, dividendos e valorização',
    reads: 'Olha a DRE (lucro líquido) e o Patrimônio Líquido no Balanço para decidir se aporta ou mantém capital.',
  },
  {
    id: 'banco',
    label: 'Banco / Credor',
    focus: 'Liquidez e capacidade de pagamento',
    reads: 'Analisa Caixa, Ativo Circulante vs. Passivo e geração de caixa para avaliar risco de empréstimo.',
  },
  {
    id: 'governo',
    label: 'Governo (Fisco)',
    focus: 'Base tributária e valor adicionado',
    reads: 'Confere faturamento (ICMS/PIS/COFINS), LAIR (IRPJ/CSLL) e a riqueza gerada na DVA.',
  },
  {
    id: 'empregado',
    label: 'Empregado / Sindicato',
    focus: 'Estabilidade e continuidade',
    reads: 'Acompanha a saúde financeira para saber se a empresa sustenta salários, PLR e empregos.',
  },
] as const;

export function FinU1PartidasLab() {
  const [activeUser, setActiveUser] = useState<string>(ACCOUNTING_USERS[0].id);
  const [selectedIds, setSelectedIds] = useState<string[]>(['aporte-socios', 'energia-dez-jan']);
  const [activeEventId, setActiveEventId] = useState<string>('energia-dez-jan');

  const toggleEvent = (id: string) => {
    setActiveEventId(id);
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const state = applyFinU1Events(selectedIds);
  const activeEvent = FIN_U1_EVENTS.find((e) => e.id === activeEventId) ?? FIN_U1_EVENTS[0];
  const userInfo = ACCOUNTING_USERS.find((u) => u.id === activeUser) ?? ACCOUNTING_USERS[0];

  return (
    <section
      aria-label="Laboratório interativo de Partidas Dobradas e Regime de Competência"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface p-4 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/50 pb-3">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
            Unidade I · Fundamentos, Partidas Dobradas &amp; Competência
          </span>
          <h3 className="mt-0.5 text-lg font-bold text-text-primary">
            Origem (Crédito) → Aplicação (Débito) e Competência × Caixa
          </h3>
        </div>
        <span
          data-testid="fin-u1-balance-badge"
          className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
        >
          {state.balanced ? 'Balanço fechado: Ativo = Passivo + PL ✓' : 'Desequilibrado'}
        </span>
      </div>

      {/* Cena fotográfica realista da Controladoria (Cycles + AgX) */}
      <figure className="overflow-hidden rounded-2xl border border-border/60 bg-[#141a18]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/lessons/fin-u1-controladoria.webp"
          alt="Mesa real da controladoria com livro-razão aberto em Débito e Crédito, fatura de energia de dezembro vencendo em janeiro e caneta de latão."
          className="block h-auto w-full"
          loading="lazy"
        />
        <figcaption className="px-3.5 py-2 text-[11px] text-white/80">
          Controladoria na prática: o Livro-Razão registra cada evento em Débito (Aplicação) e Crédito (Origem) no mesmo valor — e a fatura de energia de dezembro entra na DRE de dezembro mesmo vencendo em 10/01.
        </figcaption>
      </figure>

      {/* 1. Usuários da Informação Contábil */}
      <div className="rounded-2xl bg-surface-secondary/50 p-3.5">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Usuários da informação contábil">
          {ACCOUNTING_USERS.map((u) => (
            <button
              key={u.id}
              type="button"
              aria-pressed={activeUser === u.id}
              onClick={() => setActiveUser(u.id)}
              className={
                'rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ' +
                (activeUser === u.id
                  ? 'bg-[#143f37] text-white'
                  : 'border border-border/60 bg-surface text-text-secondary hover:text-text-primary')
              }
            >
              {u.label}
            </button>
          ))}
        </div>
        <p aria-live="polite" className="mt-2.5 text-xs leading-relaxed text-text-secondary">
          <strong className="text-text-primary">{userInfo.focus}:</strong> {userInfo.reads}
        </p>
      </div>

      {/* 2. Lançamentos reais da Unidade I */}
      <div>
        <p className="text-xs font-medium text-text-secondary">
          Ative ou desative eventos reais da empresa e observe o reflexo imediato nas Partidas Dobradas e nos dois regimes:
        </p>
        <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
          {FIN_U1_EVENTS.map((ev) => {
            const active = selectedIds.includes(ev.id);
            return (
              <button
                key={ev.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleEvent(ev.id)}
                className={
                  'flex flex-col items-start gap-1 rounded-2xl border p-3 text-left transition-colors ' +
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
                      (active
                        ? 'bg-[#143f37] text-white'
                        : 'bg-surface-secondary text-text-muted')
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

      {/* 3. Diagrama visual de Partidas Dobradas do evento selecionado */}
      <div className="grid gap-3 rounded-2xl border border-border/60 bg-surface-secondary/40 p-4 sm:grid-cols-[1fr_auto_1fr] items-center">
        <div className="rounded-xl border border-border/60 bg-surface p-3">
          <div className="text-[10px] font-mono uppercase text-text-muted">Origem (Crédito)</div>
          <div className="mt-0.5 text-sm font-bold text-text-primary">{activeEvent.creditAccount}</div>
          <div className="mt-1 text-xs font-mono text-text-secondary">
            Grupo: {activeEvent.creditType} · {fmtBRL(activeEvent.amount)}
          </div>
        </div>
        <div className="text-center font-mono text-xs font-bold text-text-muted">──▶ mesmo valor ──▶</div>
        <div className="rounded-xl border border-border/60 bg-surface p-3">
          <div className="text-[10px] font-mono uppercase text-text-muted">Aplicação (Débito)</div>
          <div className="mt-0.5 text-sm font-bold text-text-primary">{activeEvent.debitAccount}</div>
          <div className="mt-1 text-xs font-mono text-text-secondary">
            Grupo: {activeEvent.debitType} · {fmtBRL(activeEvent.amount)}
          </div>
        </div>
        <p className="sm:col-span-3 text-xs leading-relaxed text-text-secondary">
          <strong className="text-text-primary">Por que cai na prova:</strong> {activeEvent.explanation}
        </p>
      </div>

      {/* 4. Placar Patrimonial + Competência vs. Caixa */}
      <div className="grid gap-2.5 sm:grid-cols-3">
        <div className="rounded-2xl bg-surface-secondary/60 p-3.5">
          <div className="text-[11px] text-text-muted">Equação Patrimonial</div>
          <div className="mt-1 text-xs font-mono text-text-primary">
            Ativo: <strong>{fmtBRL(state.ativo)}</strong>
          </div>
          <div className="text-xs font-mono text-text-secondary">
            Passivo {fmtBRL(state.passivo)} + PL {fmtBRL(state.pl)}
          </div>
        </div>
        <div className="rounded-2xl bg-surface-secondary/60 p-3.5">
          <div className="text-[11px] text-text-muted">DRE Dezembro (Competência)</div>
          <div
            data-testid="fin-u1-dre-dec"
            className="mt-1 text-lg font-bold font-mono tabular-nums text-text-primary"
          >
            {fmtBRL(state.dreDec)}
          </div>
          <div className="text-[11px] text-text-muted">Reconhece no fato gerador</div>
        </div>
        <div className="rounded-2xl bg-surface-secondary/60 p-3.5">
          <div className="text-[11px] text-text-muted">Fluxo de Caixa (Dinheiro)</div>
          <div className="mt-1 text-xs font-mono text-text-primary">
            Dezembro: <strong data-testid="fin-u1-cash-dec">{fmtBRL(state.cashDec)}</strong>
          </div>
          <div className="text-xs font-mono text-text-secondary">
            Janeiro: <strong data-testid="fin-u1-cash-jan">{fmtBRL(state.cashJan)}</strong>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * FIN U2 (fin-mod-2): Classificação de Bens (Uso Real) + Cascata da DRE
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

  const dre = calculateDreCascade({
    receitaBruta,
    deducoes: Math.min(deducoes, receitaBruta),
    cpv,
    despOperacionais: despOp,
    despFinanceiras: despFin,
    irCsllRate: 0.3,
  });

  const maxBar = Math.max(receitaBruta, 1);
  const rows = [
    { label: 'Receita Bruta', value: receitaBruta, tone: 'bg-[#278d77]', note: 'Faturamento total' },
    { label: '(−) Deduções / ICMS, PIS, COFINS', value: -Math.min(deducoes, receitaBruta), tone: 'bg-[#d28546]', note: 'Impostos sobre vendas (topo)' },
    { label: '= Receita Líquida', value: dre.receitaLiquida, tone: 'bg-[#278d77]', note: 'Base das margens' },
    { label: '(−) CPV / CMV', value: -cpv, tone: 'bg-[#c96a5b]', note: 'Custo do produto vendido' },
    { label: '= Lucro Bruto', value: dre.lucroBruto, tone: 'bg-[#1f6f5f]', note: `Margem Bruta ${dre.margemBrutaPct}%` },
    { label: '(−) Despesas Operacionais', value: -despOp, tone: 'bg-[#c96a5b]', note: 'Administração e vendas' },
    { label: '= EBIT (Lucro Operacional)', value: dre.ebit, tone: 'bg-[#2a6f97]', note: 'Antes de juros e IR' },
    { label: '(−) Despesas Financeiras', value: -despFin, tone: 'bg-[#d28546]', note: 'Juros de dívidas' },
    { label: '(−) IRPJ / CSLL (30% LAIR)', value: -dre.irCsll, tone: 'bg-[#b35a68]', note: 'Tributos sobre o lucro (base)' },
    { label: '= Lucro Líquido', value: dre.lucroLiquido, tone: dre.lucroLiquido >= 0 ? 'bg-[#143f37]' : 'bg-rose-700', note: `Margem Líquida ${dre.margemLiquidaPct}%` },
  ];

  return (
    <section
      aria-label="Laboratório interativo de Balanço Patrimonial e Cascata da DRE"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface p-4 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/50 pb-3">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
            Unidade II · Balanço (Uso do Bem) &amp; Cascata Oficial da DRE
          </span>
          <h3 className="mt-0.5 text-lg font-bold text-text-primary">
            Do Faturamento ao Lucro Líquido + Estoque vs. Imobilizado vs. Intangível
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

      {/* 1. Cascata visual da DRE com barras proporcionais */}
      <div className="space-y-2 rounded-2xl bg-surface-secondary/50 p-4">
        {rows.map((r) => {
          const widthPct = Math.min(100, Math.max(4, Math.round((Math.abs(r.value) / maxBar) * 100)));
          return (
            <div key={r.label} className="grid grid-cols-1 gap-1 sm:grid-cols-[210px_1fr_115px] sm:items-center">
              <div className="text-xs font-medium text-text-primary">{r.label}</div>
              <div className="flex items-center gap-2">
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-surface">
                  <div className={`h-full rounded-full transition-all ${r.tone}`} style={{ width: `${widthPct}%` }} />
                </div>
                <span className="hidden text-[10px] text-text-muted md:inline">{r.note}</span>
              </div>
              <div className="text-right font-mono text-xs font-bold tabular-nums text-text-primary">
                {fmtBRL(r.value)}
              </div>
            </div>
          );
        })}
      </div>

      {/* 2. Controles da DRE */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
        <label className="rounded-xl border border-border/60 bg-surface-secondary/30 p-3">
          <div className="flex justify-between font-medium"><span>Receita Bruta</span><span className="font-mono">{fmtBRL(receitaBruta)}</span></div>
          <input type="range" min={50000} max={200000} step={5000} value={receitaBruta} onChange={(e) => setReceitaBruta(Number(e.target.value))} className="mt-2 w-full accent-[#278d77]" />
        </label>
        <label className="rounded-xl border border-border/60 bg-surface-secondary/30 p-3">
          <div className="flex justify-between font-medium"><span>Impostos s/ Vendas</span><span className="font-mono">{fmtBRL(deducoes)}</span></div>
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

      {/* 3. Classificador pelo uso real do bem no Balanço */}
      <div className="border-t border-border/50 pt-4 space-y-2.5">
        <h4 className="text-sm font-bold text-text-primary">
          Teste rápido do Balanço: o mesmo bem muda de conta conforme o uso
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
 * FIN U3 (fin-mod-3): DRA + DFC (3 Gavetas CPC 03 + Método Direto vs. Indireto)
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

  // Valores ilustrativos equivalentes no Método Direto fechando exatamente no mesmo Caixa Operacional
  const recebimentoClientesDireto = res.caixaOperacional + 42000;
  const pagamentoFornecedoresDireto = -26000;
  const pagamentoSalariosTributosDireto = -16000;

  return (
    <section
      aria-label="Laboratório interativo de DRA e DFC (Método Direto e Indireto)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface p-4 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/50 pb-3">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
            Unidade III · DRA &amp; DFC (CPC 03)
          </span>
          <h3 className="mt-0.5 text-lg font-bold text-text-primary">
            Por que Lucro na DRE não é igual a Dinheiro no Caixa?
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

      {/* 1. Comparação visual Direto vs Indireto (chegam ao mesmo Caixa Operacional!) */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-surface-secondary/50 p-4 space-y-2 text-xs">
          <div className="font-bold text-text-primary">
            {method === 'indireto'
              ? 'Conciliação: Lucro Líquido → Caixa Operacional (Indireto)'
              : 'Entradas e Saídas Brutas no Caixa (Direto)'}
          </div>
          {method === 'indireto' ? (
            <div className="space-y-1.5 font-mono">
              <div className="flex justify-between"><span>Lucro Líquido (DRE)</span><span>{fmtBRL(lucroLiquido)}</span></div>
              <div className="flex justify-between text-emerald-700 dark:text-emerald-300"><span>(+) Depreciação (não saiu do banco)</span><span>+{fmtBRL(depreciacao)}</span></div>
              <div className="flex justify-between text-amber-700 dark:text-amber-300"><span>(−) Aumento de Clientes a Receber</span><span>{fmtBRL(-deltaClientes)}</span></div>
              <div className="flex justify-between text-emerald-700 dark:text-emerald-300"><span>(+) Aumento de Fornecedores a Pagar</span><span>+{fmtBRL(deltaFornecedores)}</span></div>
            </div>
          ) : (
            <div className="space-y-1.5 font-mono">
              <div className="flex justify-between text-emerald-700 dark:text-emerald-300"><span>(+) Recebimento de clientes</span><span>{fmtBRL(recebimentoClientesDireto)}</span></div>
              <div className="flex justify-between text-amber-700 dark:text-amber-300"><span>(−) Pagamento a fornecedores</span><span>{fmtBRL(pagamentoFornecedoresDireto)}</span></div>
              <div className="flex justify-between text-amber-700 dark:text-amber-300"><span>(−) Salários e tributos pagos</span><span>{fmtBRL(pagamentoSalariosTributosDireto)}</span></div>
            </div>
          )}
          <div className="flex justify-between border-t border-border/60 pt-2 font-mono text-sm font-bold text-text-primary">
            <span>= Caixa Operacional</span>
            <span data-testid="fin-u3-op-cash">{fmtBRL(res.caixaOperacional)}</span>
          </div>
        </div>

        {/* As 3 Gavetas da DFC + DRA */}
        <div className="rounded-2xl bg-surface-secondary/50 p-4 space-y-2 text-xs">
          <div className="font-bold text-text-primary">3 Gavetas da DFC + Ponte para a DRA</div>
          <div className="space-y-1.5 font-mono">
            <div className="flex justify-between"><span>1. Operacional (giro diário)</span><strong>{fmtBRL(res.caixaOperacional)}</strong></div>
            <div className="flex justify-between"><span>2. Investimento (compra máquina)</span><strong>{fmtBRL(res.caixaInvestimento)}</strong></div>
            <div className="flex justify-between"><span>3. Financiamento (empréstimo)</span><strong>{fmtBRL(res.caixaFinanciamento)}</strong></div>
            <div className="flex justify-between border-t border-border/60 pt-1.5 text-sm font-bold text-text-primary">
              <span>Variação Líquida de Caixa</span>
              <span>{fmtBRL(res.variacaoTotalCaixa)}</span>
            </div>
          </div>
          <div className="mt-2 rounded-xl border border-border/60 bg-surface p-2.5">
            <div className="text-[11px] font-semibold text-text-primary">
              DRA (Lucro {fmtBRL(lucroLiquido)} + ORA {fmtBRL(ora)} = <strong data-testid="fin-u3-dra-total">{fmtBRL(res.resultadoAbrangenteTotal)}</strong>)
            </div>
            <p className="mt-0.5 text-[11px] text-text-muted">
              ORA são ganhos/perdas ainda não realizados que vão direto ao PL sem passar pela DRE nem pelo caixa.
            </p>
          </div>
        </div>
      </div>

      {/* 2. Sliders do Método Indireto */}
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

      {/* 3. Classificador rápido de gavetas */}
      <div className="border-t border-border/50 pt-4 space-y-2">
        <h4 className="text-sm font-bold text-text-primary">Onde entra cada evento? (3 gavetas da DFC + DRA)</h4>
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

      {/* Controles extras discretos para Investimento/Financiamento/ORA */}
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
