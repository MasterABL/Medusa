'use client';

import React, { useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';
import { FinanceRealDecisionsPanel } from './FinanceRealDecisionsPanel';
import { useMedusaLiveProfile } from '@/context/MedusaLiveProfileContext';
import { useReactiveHighlight } from '@/lib/aiPanelBus';

type FinanceSubView = 'resumo' | 'faturas' | 'fixos';

function brl(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function FinanceContainer() {
  const [subView, setSubView] = useState<FinanceSubView>('resumo');
  const {
    profile,
    janCardsOpen,
    activeFixedTotal,
    smartFitActive,
    cloudSynced,
    updateProfile,
    toggleInvoicePaid,
    toggleFixedActive,
  } = useMedusaLiveProfile();

  const [editingSaldo, setEditingSaldo] = useState(false);
  const [saldoDraft, setSaldoDraft] = useState('');
  const [editingSalario, setEditingSalario] = useState(false);
  const [salarioDraft, setSalarioDraft] = useState('');
  const [diasDraft, setDiasDraft] = useState('');
  const [varTitle, setVarTitle] = useState('');
  const [varAmount, setVarAmount] = useState('');
  const [varDate, setVarDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newFixTitle, setNewFixTitle] = useState('');
  const [newFixAmount, setNewFixAmount] = useState('');
  const [newFixDay, setNewFixDay] = useState('10');
  const [docLoading, setDocLoading] = useState(false);
  const [docSummary, setDocSummary] = useState<string | null>(null);
  const [ocrTitle, setOcrTitle] = useState('');
  const [ocrAmount, setOcrAmount] = useState('');
  const [simCltActive, setSimCltActive] = useState(false);
  const [simCltSalary, setSimCltSalary] = useState('2400');

  const cardsHighlight = useReactiveHighlight('finance-cards');
  const fixedHighlight = useReactiveHighlight('finance-fixed');
  const varsHighlight = useReactiveHighlight('finance-variables');

  const monthlyTotals = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai'].map((label, idx) => ({
    month: label,
    total: profile.faturas.reduce((acc, c) => {
      const m = c.months[idx];
      return acc + (m && !m.paid ? m.v : 0);
    }, 0),
  }));

  const maxCardTotal = Math.max(1, ...monthlyTotals.map((m) => m.total));
  const gastosVariaveis = profile.gastosVariaveis || [];
  const variableTotal = gastosVariaveis.reduce((acc, g) => acc + g.amount, 0);
  const salarioMensal = profile.salarioMensal ?? 1518;
  const janTotalOutflow = janCardsOpen + activeFixedTotal + variableTotal;

  const handleUploadFinanceDoc = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setDocSummary('Arquivo maior que 4 MB. Envie um PDF ou foto menor.');
      return;
    }
    setDocLoading(true);
    setDocSummary(null);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const result = String(reader.result || '');
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        const res = await fetch('/api/ia', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: 'gemini',
            prompt: `Leia este documento financeiro (${file.name}) e extraia em tópicos curtos: 1) Banco/Estabelecimento, 2) Valor total, 3) Vencimento, 4) Resumo dos principais gastos ou recomendação prática.`,
            attachments: [{ name: file.name, mimeType: file.type || 'application/pdf', base64 }],
          }),
        });
        const data = await res.json();
        const txt = data?.ok && data.text ? String(data.text) : data?.error || 'Não foi possível ler o arquivo.';
        setDocSummary(txt);
        const moneyMatch = txt.match(/R\$\s*([\d.,]+)/i);
        if (moneyMatch?.[1]) {
          setOcrAmount(moneyMatch[1].replace(/\./g, '').replace(',', '.'));
          setOcrTitle(file.name.replace(/\.[^.]+$/, '').slice(0, 32));
        }
      } catch {
        setDocSummary('Falha ao enviar arquivo para /api/ia.');
      } finally {
        setDocLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const liveSteps = [
    `1) Dia 30/12 (salário): pagar PicPay (R$ 309,00) + separar Aluguel (R$ 150,00).`,
    smartFitActive
      ? `2) Cancelar Smart Fit (R$ 150,00/mês) — clique em "Contas Fixas" quando concluir para atualizar todo o site.`
      : `2) Smart Fit já marcada como cancelada (R$ 150,00/mês economizados!).`,
    `3) Dia 10/01: pagar Faculdade (R$ 270,00) para liberar as matérias do 3º semestre de ADM.`,
    `4) Saída prevista em Janeiro: ${brl(janTotalOutflow)} (em Maio os cartões caem para ${brl(monthlyTotals[4].total)}).`,
    profile.dividaPaiPaid
      ? `5) Dívida com seu pai quitada ✓${profile.oculosBought ? ' · Óculos comprados ✓' : ` · Próximo foco: óculos (R$ ${profile.oculosMin}–${profile.oculosMax}).`}`
      : `5) Na folga de Março–Maio, quitar os ${brl(profile.dividaPai)} com seu pai${profile.oculosBought ? '' : ` e comprar os óculos (R$ ${profile.oculosMin}–${profile.oculosMax})`}.`,
  ];

  return (
    <main
      id="financas-main"
      className="w-full pb-20 px-4 sm:px-8 max-w-5xl mx-auto flex flex-col gap-6 pt-6 flex-1"
      aria-label="Finanças reais"
    >
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
              Finanças
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-2xl bg-surface border border-border/70 shadow-subtle w-fit">
          {[
            { id: 'resumo', label: 'Resumo' },
            { id: 'faturas', label: 'Faturas (Jan–Mai)' },
            { id: 'fixos', label: 'Contas Fixas' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                playFeedback('press');
                setSubView(t.id as FinanceSubView);
              }}
              className={`px-3 py-1.5 rounded-xl text-[12px] font-medium transition-colors duration-75 ${
                subView === t.id
                  ? 'bg-surface-elevated text-text-primary font-semibold shadow-subtle border border-border/60'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {subView === 'resumo' && (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* Saldo editável */}
            <div className="p-4 rounded-2xl bg-surface border border-border/70 shadow-calm space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-text-muted uppercase">Em conta agora</span>
                <button
                  type="button"
                  onClick={() => {
                    setSaldoDraft(String(profile.saldoAtual));
                    setEditingSaldo((v) => !v);
                  }}
                  className="text-[11px] text-medusa-primary hover:underline"
                >
                  {editingSaldo ? 'Fechar' : 'Editar'}
                </button>
              </div>
              {editingSaldo ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const n = Number(saldoDraft.replace(',', '.'));
                    if (!Number.isNaN(n) && n >= 0) {
                      updateProfile((p) => ({ ...p, saldoAtual: n }));
                      playFeedback('success');
                    }
                    setEditingSaldo(false);
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="number"
                    step="0.01"
                    value={saldoDraft}
                    onChange={(e) => setSaldoDraft(e.target.value)}
                    className="w-28 px-2 py-1 rounded-lg bg-surface-secondary border border-border/70 text-[13px] text-text-primary"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1 rounded-lg bg-medusa-primary text-[#1C2420] text-[11.5px] font-semibold"
                  >
                    OK
                  </button>
                </form>
              ) : (
                <div className="text-2xl font-bold font-mono text-text-primary tabular-nums">
                  {brl(profile.saldoAtual)}
                </div>
              )}
              <div className="flex items-center justify-between text-[11.5px] text-text-secondary pt-1">
                <span>
                  Salário: <strong className="text-text-primary font-mono">{brl(salarioMensal)}</strong> ({profile.diasPagamento || 'Dias 15 e 30'})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSalarioDraft(String(salarioMensal));
                    setDiasDraft(profile.diasPagamento || 'Dias 15 e 30');
                    setEditingSalario((v) => !v);
                  }}
                  className="text-[11px] text-medusa-primary hover:underline"
                >
                  {editingSalario ? 'Fechar' : 'Editar'}
                </button>
              </div>
              {editingSalario && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const parsed = Number(salarioDraft.replace(',', '.'));
                    if (Number.isFinite(parsed) && parsed >= 0) {
                      updateProfile((p) => ({
                        ...p,
                        salarioMensal: parsed,
                        diasPagamento: diasDraft.trim() || 'Dias 15 e 30',
                      }));
                      setEditingSalario(false);
                      playFeedback('success');
                    }
                  }}
                  className="flex flex-col gap-1.5 pt-1"
                >
                  <input
                    type="text"
                    value={salarioDraft}
                    onChange={(e) => setSalarioDraft(e.target.value)}
                    placeholder="Salário mensal (R$)"
                    className="w-full px-2 py-1 rounded-lg bg-surface-secondary border border-border/70 text-[12px] font-mono text-text-primary outline-none"
                  />
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={diasDraft}
                      onChange={(e) => setDiasDraft(e.target.value)}
                      placeholder="Dias de pagamento"
                      className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-surface-secondary border border-border/70 text-[11.5px] text-text-primary outline-none"
                    />
                    <button type="submit" className="px-2.5 py-1 rounded-lg bg-medusa-primary text-[#1C2420] text-[11px] font-semibold">
                      OK
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div
              className={`p-4 rounded-2xl bg-surface border shadow-calm space-y-1 ${
                cardsHighlight
                  ? cardsHighlight.tone === 'urgent'
                    ? 'medusa-breathe-urgent'
                    : 'medusa-breathe-focus'
                  : 'border-medusa-alert/40'
              }`}
            >
              <span className="text-[11px] font-mono text-text-muted uppercase">Cartões Janeiro</span>
              <div className="text-2xl font-bold font-mono text-medusa-alert tabular-nums">
                {brl(janCardsOpen)}
              </div>
              <div className="text-[11.5px] text-text-secondary">Em aberto · PicPay, Nubank, Inter</div>
            </div>

            <div
              className={`p-4 rounded-2xl bg-surface border shadow-calm space-y-1 ${
                fixedHighlight ? 'medusa-breathe-focus' : 'border-border/70'
              }`}
            >
              <span className="text-[11px] font-mono text-text-muted uppercase">Fixos + Variáveis</span>
              <div className="text-2xl font-bold font-mono text-text-primary tabular-nums">
                {brl(activeFixedTotal + variableTotal)}
              </div>
              <div className="text-[11.5px] text-text-secondary">
                Fixos {brl(activeFixedTotal)} + Variáveis {brl(variableTotal)}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-surface border border-medusa-primary/45 shadow-calm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-text-muted uppercase">Dívida Pai + Óculos</span>
                <button
                  type="button"
                  onClick={() => {
                    playFeedback('action');
                    updateProfile((p) => ({ ...p, dividaPaiPaid: !p.dividaPaiPaid }));
                  }}
                  className="text-[11px] text-medusa-primary hover:underline"
                >
                  {profile.dividaPaiPaid ? 'Reabrir' : 'Quitar pai'}
                </button>
              </div>
              <div className={`text-2xl font-bold font-mono tabular-nums ${profile.dividaPaiPaid ? 'line-through text-text-muted' : 'text-text-primary'}`}>
                {brl(profile.dividaPai)}
              </div>
              <button
                type="button"
                onClick={() => {
                  playFeedback('action');
                  updateProfile((p) => ({ ...p, oculosBought: !p.oculosBought }));
                }}
                className="text-[11.5px] text-text-secondary hover:text-text-primary text-left"
              >
                {profile.oculosBought
                  ? '✓ Óculos comprados'
                  : `+ óculos (R$ ${profile.oculosMin}–${profile.oculosMax}) · marcar comprado`}
              </button>
            </div>
          </div>

          <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-[15px] font-semibold text-text-primary">
                  Desafogo progressivo das faturas (Jan → Mai)
                </h2>
                <p className="text-[12px] text-text-muted">
                  Em maio os cartões em aberto caem para {brl(monthlyTotals[4].total)}.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2.5">
              {monthlyTotals.map((m) => {
                const pct = Math.min(100, Math.round((m.total / maxCardTotal) * 100));
                return (
                  <div
                    key={m.month}
                    className="p-3 rounded-xl bg-surface-secondary/50 border border-border/60 flex flex-col justify-between gap-2"
                  >
                    <span className="text-[11px] font-mono text-text-muted">{m.month}</span>
                    <div className="text-[13px] sm:text-[14px] font-bold font-mono text-text-primary tabular-nums">
                      {brl(m.total)}
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-surface overflow-hidden">
                      <div className="h-full bg-medusa-primary rounded-full" style={{ width: `${Math.max(4, pct)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="bg-surface rounded-2xl p-5 border border-medusa-primary/45 shadow-calm space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-[15px] font-semibold text-text-primary">
                Plano automático para zerar dívidas em 2027
              </h2>
              <span className="text-[11.5px] font-mono text-medusa-alert font-semibold">
                Saída total Jan: {brl(janTotalOutflow)} (Salário {brl(salarioMensal)})
              </span>
            </div>
            <ul className="space-y-1.5 text-[12.5px] text-text-secondary">
              {liveSteps.map((step) => (
                <li key={step} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ul>
          </section>

          {/* Gastos Variáveis + Upload de Fatura/Boleto para IA */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section
              className={`bg-surface rounded-2xl p-5 border shadow-calm space-y-3 ${
                varsHighlight
                  ? varsHighlight.tone === 'urgent'
                    ? 'medusa-breathe-urgent'
                    : 'medusa-breathe-focus'
                  : 'border-border/70'
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[14.5px] font-semibold text-text-primary">Gastos variáveis do mês</h2>
                <span className="text-[12px] font-mono font-semibold text-text-primary">{brl(variableTotal)}</span>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = Number(varAmount.replace(',', '.'));
                  if (!varTitle.trim() || !Number.isFinite(val) || val <= 0) return;
                  updateProfile((p) => ({
                    ...p,
                    gastosVariaveis: [
                      ...(p.gastosVariaveis || []),
                      {
                        id: `var-${Date.now()}`,
                        title: varTitle.trim(),
                        amount: val,
                        date: varDate || new Date().toISOString().slice(0, 10),
                      },
                    ],
                  }));
                  setVarTitle('');
                  setVarAmount('');
                  playFeedback('success');
                }}
                className="flex items-center gap-2 flex-wrap"
              >
                <input
                  type="text"
                  value={varTitle}
                  onChange={(e) => setVarTitle(e.target.value)}
                  placeholder="Ex.: Uber, farmácia, lanche"
                  className="flex-1 min-w-[130px] px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] text-text-primary outline-none"
                />
                <input
                  type="text"
                  value={varAmount}
                  onChange={(e) => setVarAmount(e.target.value)}
                  placeholder="R$"
                  className="w-20 px-2.5 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] font-mono text-text-primary outline-none"
                />
                <input
                  type="date"
                  value={varDate}
                  onChange={(e) => setVarDate(e.target.value)}
                  aria-label="Dia do gasto variável"
                  className="px-2.5 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[11.5px] font-mono text-text-primary outline-none"
                />
                <button type="submit" className="px-3 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold">
                  Adicionar
                </button>
              </form>
              {gastosVariaveis.length === 0 ? (
                <p className="text-[12px] text-text-muted">Nenhum gasto variável lançado ainda.</p>
              ) : (
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {gastosVariaveis.map((g) => (
                    <div key={g.id} className="flex items-center justify-between gap-2 p-2 rounded-xl bg-surface-secondary/50 border border-border/50 text-[12px]">
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="text-[10.5px] font-mono text-text-muted shrink-0">
                          {g.date ? `${g.date.slice(8, 10)}/${g.date.slice(5, 7)}` : ''}
                        </span>
                        <span className="truncate text-text-primary">{g.title}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono font-semibold text-text-primary">{brl(g.amount)}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateProfile((p) => ({
                              ...p,
                              gastosVariaveis: (p.gastosVariaveis || []).filter((x) => x.id !== g.id),
                            }))
                          }
                          className="text-text-muted hover:text-rose-500 font-semibold"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[14.5px] font-semibold text-text-primary">Ler fatura ou boleto com IA</h2>
                <span className="text-[10.5px] font-mono text-text-muted">PDF / Foto</span>
              </div>
              <p className="text-[12px] text-text-secondary">
                Jogue um PDF ou print de fatura/boleto para o Gemini extrair valor, vencimento e resumo.
              </p>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold cursor-pointer">
                <span className="material-symbols-outlined text-[16px]">upload_file</span>
                <span>{docLoading ? 'Lendo documento...' : 'Enviar fatura / comprovante'}</span>
                <input type="file" accept="image/*,.pdf,.csv,.txt" onChange={handleUploadFinanceDoc} className="hidden" />
              </label>
              {docSummary && (
                <div className="space-y-2">
                  <div className="p-3 rounded-xl bg-surface-secondary/60 border border-border/60 text-[12px] text-text-primary whitespace-pre-wrap max-h-40 overflow-y-auto">
                    {docSummary}
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <input
                      type="text"
                      value={ocrTitle}
                      onChange={(e) => setOcrTitle(e.target.value)}
                      placeholder="Descrição do lançamento"
                      className="flex-1 min-w-[120px] px-2.5 py-1 rounded-lg bg-surface-secondary border border-border/70 text-[11.5px] text-text-primary outline-none"
                    />
                    <input
                      type="text"
                      value={ocrAmount}
                      onChange={(e) => setOcrAmount(e.target.value)}
                      placeholder="Valor R$"
                      className="w-20 px-2 py-1 rounded-lg bg-surface-secondary border border-border/70 text-[11.5px] font-mono text-text-primary outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const val = Number(ocrAmount.replace(',', '.'));
                        if (!ocrTitle.trim() || !Number.isFinite(val) || val <= 0) return;
                        updateProfile((p) => ({
                          ...p,
                          gastosVariaveis: [
                            ...(p.gastosVariaveis || []),
                            {
                              id: `ocr-${Date.now()}`,
                              title: ocrTitle.trim(),
                              amount: val,
                              date: new Date().toISOString().slice(0, 10),
                            },
                          ],
                        }));
                        setOcrTitle('');
                        setOcrAmount('');
                        playFeedback('success');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-medusa-primary text-[#1C2420] text-[11px] font-semibold"
                    >
                      Lançar em Variáveis
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Calendário de Fluxo de Caixa (Dia 15 / 30 vs Vencimentos) + Simulador 2027 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm space-y-3">
              <h2 className="text-[14.5px] font-semibold text-text-primary">Fluxo do mês (Entradas × Vencimentos)</h2>
              <div className="space-y-1.5 text-[12px]">
                {[
                  { day: 'Dia 10', label: 'Faculdade (libera 3º sem ADM)', val: -270 },
                  { day: 'Dia 15', label: 'Entrada salário (1ª parcela) · Internet (-R$ 70)', val: Math.round(salarioMensal / 2) - 70 },
                  { day: 'Dia 25', label: 'Vencimento PicPay (paga no dia 30)', val: -309 },
                  { day: 'Dia 30', label: 'Entrada salário (2ª parcela) · Aluguel (-R$ 150)', val: Math.round(salarioMensal / 2) - 150 },
                ].map((row) => (
                  <div key={row.day} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface-secondary/50 border border-border/50">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-2 py-0.5 rounded-md bg-surface border border-border/60 font-mono text-[10.5px] text-text-muted shrink-0">
                        {row.day}
                      </span>
                      <span className="truncate text-text-primary">{row.label}</span>
                    </div>
                    <span className={`font-mono font-semibold shrink-0 ${row.val >= 0 ? 'text-[#2E6F40] dark:text-medusa-support' : 'text-medusa-alert'}`}>
                      {row.val >= 0 ? `+${brl(row.val)}` : brl(row.val)}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="text-[14.5px] font-semibold text-text-primary">Simulador Zerar Dívidas 2027</h2>
                <button
                  type="button"
                  onClick={() => setSimCltActive((v) => !v)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border ${
                    simCltActive
                      ? 'bg-medusa-primary text-[#1C2420] border-medusa-primary'
                      : 'bg-surface-secondary border-border/70 text-text-secondary'
                  }`}
                >
                  {simCltActive ? 'CLT Fev/2027: ON' : 'Simular CLT Fev/2027'}
                </button>
              </div>
              {simCltActive && (
                <div className="flex items-center gap-2 text-[12px]">
                  <span className="text-text-secondary">Salário CLT estimado:</span>
                  <input
                    type="text"
                    value={simCltSalary}
                    onChange={(e) => setSimCltSalary(e.target.value)}
                    className="w-24 px-2 py-1 rounded-lg bg-surface-secondary border border-border/70 font-mono text-text-primary outline-none"
                  />
                </div>
              )}
              {(() => {
                const effSalary = simCltActive ? Math.max(salarioMensal, Number(simCltSalary.replace(',', '.')) || 2400) : salarioMensal;
                const monthlyFreeAfterMay = Math.max(0, effSalary - activeFixedTotal - monthlyTotals[4].total);
                const goalExtras = (profile.dividaPaiPaid ? 0 : profile.dividaPai) + (profile.oculosBought ? 0 : profile.oculosMax);
                const monthsToGoal = monthlyFreeAfterMay > 0 ? Math.max(1, Math.ceil(goalExtras / monthlyFreeAfterMay)) : null;
                return (
                  <div className="p-3.5 rounded-xl bg-surface-secondary/50 border border-border/60 space-y-1.5 text-[12px]">
                    <div className="flex justify-between">
                      <span className="text-text-secondary">Folga mensal estimada pós-Maio:</span>
                      <strong className="font-mono text-[#2A7A73] dark:text-medusa-primary">{brl(monthlyFreeAfterMay)}/mês</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-secondary">Restante (Pai + Óculos):</span>
                      <strong className="font-mono text-text-primary">{brl(goalExtras)}</strong>
                    </div>
                    <div className="text-[11.5px] text-text-secondary pt-1">
                      {goalExtras === 0
                        ? 'Todas as metas extras já foram concluídas!'
                        : monthsToGoal
                        ? `Com ${brl(effSalary)}/mês, você quita pai + compra os óculos em ~${monthsToGoal} mês(es) após a queda dos cartões.`
                        : 'Ajuste fixos ou salário para liberar folga mensal.'}
                    </div>
                  </div>
                );
              })()}
            </section>
          </div>

          <FinanceRealDecisionsPanel />
        </div>
      )}

      {subView === 'faturas' && (
        <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-[15px] font-semibold text-text-primary">
              Faturas reais por cartão (clique no mês para marcar como paga)
            </h2>
          </div>
          <div className="space-y-3">
            {profile.faturas.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-2xl bg-surface-secondary/50 border border-border/60 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-[14px] font-bold text-text-primary">{c.card}</span>
                  <span className="text-[11.5px] font-mono text-text-muted">{c.dueDay}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {c.months.map((m) => (
                    <button
                      key={m.m}
                      type="button"
                      onClick={() => {
                        playFeedback(m.paid ? 'press' : 'success');
                        toggleInvoicePaid(c.id, m.m);
                      }}
                      className={`p-2.5 rounded-xl border text-center transition-colors ${
                        m.paid
                          ? 'bg-medusa-support/15 border-medusa-support/50 opacity-75'
                          : 'bg-surface border-border/60 hover:border-medusa-primary'
                      }`}
                    >
                      <div className="text-[10.5px] font-mono text-text-muted flex items-center justify-center gap-1">
                        <span>{m.m}</span>
                        {m.paid && <span>✓</span>}
                      </div>
                      <div className={`text-[13px] font-bold font-mono tabular-nums mt-0.5 ${m.paid ? 'line-through text-text-muted' : 'text-text-primary'}`}>
                        {m.v > 0 ? brl(m.v) : 'Zerada'}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {subView === 'fixos' && (
        <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-[15px] font-semibold text-text-primary">
              Contas fixas (adicione, cancele ou reative para recalcular o orçamento)
            </h2>
            <span className="text-[12px] font-mono font-semibold text-text-primary">
              Ativos: {brl(activeFixedTotal)}
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const val = Number(newFixAmount.replace(',', '.'));
              if (!newFixTitle.trim()) return;
              const dayNum = Math.min(31, Math.max(1, Number(newFixDay) || 10));
              updateProfile((p) => ({
                ...p,
                fixos: [
                  ...p.fixos,
                  {
                    id: `fix-${Date.now()}`,
                    title: newFixTitle.trim(),
                    amount: Number.isFinite(val) && val > 0 ? val : null,
                    due: `Todo dia ${dayNum}`,
                    active: true,
                    tag: 'essencial',
                  },
                ],
              }));
              setNewFixTitle('');
              setNewFixAmount('');
              playFeedback('success');
            }}
            className="flex items-center gap-2 flex-wrap p-3 rounded-xl bg-surface-secondary/40 border border-border/60"
          >
            <input
              type="text"
              value={newFixTitle}
              onChange={(e) => setNewFixTitle(e.target.value)}
              placeholder="Nova conta fixa (ex.: Seguro, Celular)"
              className="flex-1 min-w-[160px] px-3 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] text-text-primary outline-none"
            />
            <input
              type="text"
              value={newFixAmount}
              onChange={(e) => setNewFixAmount(e.target.value)}
              placeholder="Valor R$"
              className="w-24 px-3 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] font-mono text-text-primary outline-none"
            />
            <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-surface border border-border/70 text-[11.5px] text-text-secondary">
              <span>Dia</span>
              <input
                type="number"
                min={1}
                max={31}
                value={newFixDay}
                onChange={(e) => setNewFixDay(e.target.value)}
                className="w-10 bg-transparent font-mono text-text-primary outline-none text-center"
              />
            </label>
            <button type="submit" className="px-3.5 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold">
              Adicionar fixa
            </button>
          </form>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {profile.fixos.map((b) => (
              <div
                key={b.id}
                className={`p-4 rounded-xl border flex items-center justify-between gap-3 transition-opacity ${
                  b.active
                    ? 'bg-surface-secondary/50 border-border/60'
                    : 'bg-surface-secondary/25 border-border/40 opacity-60'
                }`}
              >
                <div>
                  <div className={`text-[13.5px] font-semibold ${b.active ? 'text-text-primary' : 'line-through text-text-muted'}`}>
                    {b.title}
                  </div>
                  <div className="text-[11.5px] text-text-muted">{b.due}</div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-[14px] font-bold font-mono text-text-primary tabular-nums">
                      {b.amount !== null ? brl(b.amount) : 'Variável'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playFeedback('action');
                      toggleFixedActive(b.id);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                      b.active
                        ? 'bg-surface border-border/70 text-text-secondary hover:text-medusa-alert'
                        : 'bg-medusa-primary/20 border-medusa-primary/50 text-text-primary'
                    }`}
                  >
                    {b.active ? 'Cancelar' : 'Reativar'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
