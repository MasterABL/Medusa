'use client';

import React, { useEffect, useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';
import { MascotAvatar, speakAsMascot, stopMascotSpeech } from '@/components/conselho/MascotesIA';
import { useMascotSpeechState } from '@/lib/mascotVoiceEngine';
import { summonMascotCompanion } from '@/lib/mascotCompanionBus';
import { triggerReactiveHighlight, useReactiveHighlight } from '@/lib/aiPanelBus';

type SmartFitStatus = 'pendente_21_12' | 'solicitado' | 'aguardando_confirmacao' | 'concluido';
type TimStatus = 'em_analise' | 'decisao_aprovada' | 'portabilidade_solicitada' | 'concluida';

interface RealDecisionsState {
  reservaTarget: string;
  reservaCurrent: string;
  reservaTargetDate: string;
  smartFitStatus: SmartFitStatus;
  timStatus: TimStatus;
  timNotes: string;
  cltConfirmed: boolean;
}

const STORAGE_KEY = 'medusa_finance_real_decisions_v1';

const DEFAULT_STATE: RealDecisionsState = {
  reservaTarget: '',
  reservaCurrent: '',
  reservaTargetDate: '2027-12-31',
  smartFitStatus: 'concluido',
  timStatus: 'em_analise',
  timNotes: '',
  cltConfirmed: false,
};

const SMARTFIT_LABELS: Record<SmartFitStatus, string> = {
  pendente_21_12: 'Ir pessoalmente (21/12)',
  solicitado: 'Cancelamento solicitado',
  aguardando_confirmacao: 'Aguardando confirmação / última cobrança',
  concluido: 'Cancelamento concluído',
};

const TIM_LABELS: Record<TimStatus, string> = {
  em_analise: 'Em análise (TIM ativa)',
  decisao_aprovada: 'Mudança aprovada',
  portabilidade_solicitada: 'Portabilidade solicitada',
  concluida: 'Portabilidade concluída',
};

const TELECOM_AI_SUMMARY = {
  veredicto:
    'A Claro Controle tende a ser melhor se você usa muito WhatsApp no trajeto e quer previsibilidade de preço. Antes de pedir portabilidade, confirme no app Meu TIM se existe multa de fidelidade ativa.',
  linhas: [
    {
      operadora: 'TIM Controle (2026)',
      preco: 'R$ 58,99 – R$ 69,90/mês (fidelidade 12m)',
      dados: '45 a 55 GB (base + bônus promocional 12m)',
      detalhe: 'Sem fidelidade o valor sobe bastante; confira se WhatsApp ilimitado está incluso na oferta.',
    },
    {
      operadora: 'Claro Controle (2026)',
      preco: 'R$ 59,90 – R$ 69,90/mês (fidelidade 12m)',
      dados: '40 a 50 GB (base + bônus portabilidade/redes)',
      detalhe: 'WhatsApp ilimitado sem descontar da franquia; versão sem fidelidade costuma sair por ~R$ 69,90.',
    },
  ],
  checklist: [
    'Abrir app Meu TIM e checar se há carência/multa de fidelidade antes de portar.',
    'Testar sinal da Claro na região de casa e no trajeto até a TOPPAN.',
    'Pedir portabilidade 100% digital (gratuita) para ganhar o bônus mensal de GB por 12 meses.',
  ],
};

export function FinanceRealDecisionsPanel() {
  const [state, setState] = useState<RealDecisionsState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [analyzingTelecom, setAnalyzingTelecom] = useState(false);
  const [showTelecomAnalysis, setShowTelecomAnalysis] = useState(false);
  const [aiLiveNote, setAiLiveNote] = useState<string | null>(null);
  const [pluggyLoading, setPluggyLoading] = useState(false);
  const [pluggyConnectUrl, setPluggyConnectUrl] = useState<string | null>(null);
  const [pluggyItemId, setPluggyItemId] = useState('');
  const [pluggyAccounts, setPluggyAccounts] = useState<Array<{ id: string; name?: string; type?: string; balance?: number; currencyCode?: string }>>([]);
  const [pluggyTransactions, setPluggyTransactions] = useState<Array<{ id: string; description?: string; amount?: number; date?: string }>>([]);
  const [pluggyConnectorName, setPluggyConnectorName] = useState<string | null>(null);
  const [pluggyStatus, setPluggyStatus] = useState<string | null>(null);
  const pluggyHighlight = useReactiveHighlight('finance-pluggy');
  const speech = useMascotSpeechState();

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setState({ ...DEFAULT_STATE, ...JSON.parse(raw) });
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state, hydrated]);

  const targetNum = Number(state.reservaTarget.replace(',', '.'));
  const currentNum = Number(state.reservaCurrent.replace(',', '.')) || 0;
  const hasGoalConfigured = !Number.isNaN(targetNum) && targetNum > 0;
  const remaining = hasGoalConfigured ? Math.max(0, targetNum - currentNum) : 0;
  const pct = hasGoalConfigured ? Math.min(100, Math.round((currentNum / targetNum) * 100)) : 0;

  let monthsLeft = 12;
  if (state.reservaTargetDate) {
    const targetDt = new Date(`${state.reservaTargetDate}T00:00:00`);
    const now = new Date();
    const diff = (targetDt.getFullYear() - now.getFullYear()) * 12 + (targetDt.getMonth() - now.getMonth());
    monthsLeft = Math.max(1, diff);
  }
  const suggestedMonthly = hasGoalConfigured ? Math.ceil(remaining / monthsLeft) : 0;

  const handleAnalyzeTelecom = async () => {
    setAnalyzingTelecom(true);
    setShowTelecomAnalysis(true);
    playFeedback('action');
    summonMascotCompanion({
      agentId: 'gpt',
      title: 'TIM Controle vs Claro Controle · Raposa',
      summary: TELECOM_AI_SUMMARY.veredicto,
      details: [
        'TIM Controle: R$ 58,99–69,90/mês (fidelidade 12m), 45–55 GB.',
        'Claro Controle: R$ 59,90–69,90/mês (12m), 40–50 GB + WhatsApp ilimitado.',
        'Checar multa de fidelidade no Meu TIM antes de portar.',
      ],
      autoSpeak: true,
      mood: 'alegre',
    });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const res = await fetch('/api/ia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'auto',
          prompt:
            'Compare TIM Controle vs Claro Controle 2026 no Brasil para Jovem Aprendiz (preço, franquia, fidelidade, WhatsApp ilimitado e portabilidade) e dê uma recomendação direta em até 4 linhas.',
        }),
        signal: controller.signal,
      });
      const data = await res.json();
      if (data?.ok && data.text) {
        setAiLiveNote(String(data.text));
      }
    } catch {
      // Mantém a análise verificada 2026 já exibida sem travar a UI
    } finally {
      clearTimeout(timer);
      setAnalyzingTelecom(false);
      playFeedback('success');
    }
  };

  const handleOpenPluggyConnect = async () => {
    setPluggyLoading(true);
    setPluggyStatus(null);
    playFeedback('action');
    try {
      const res = await fetch('/api/pluggy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pluggyItemId.trim() ? { itemId: pluggyItemId.trim() } : {}),
      });
      const data = await res.json();
      if (!res.ok || !data?.connectUrl) {
        setPluggyStatus(data?.error || 'Falha ao gerar token do Open Finance.');
      } else {
        setPluggyConnectUrl(data.connectUrl);
        setPluggyStatus('Selecione seu banco na janela do Open Finance. Ao concluir, o saldo sincroniza automaticamente.');
      }
    } catch {
      setPluggyStatus('Erro ao conectar em /api/pluggy.');
    } finally {
      setPluggyLoading(false);
    }
  };

  const syncPluggyById = async (targetId: string) => {
    const id = targetId.trim();
    if (!id) return;
    setPluggyLoading(true);
    setPluggyStatus(null);
    try {
      const res = await fetch(`/api/pluggy?itemId=${encodeURIComponent(id)}`);
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setPluggyStatus(data?.error || 'Não foi possível buscar contas deste itemId.');
      } else {
        const list = Array.isArray(data.accounts) ? data.accounts : [];
        const txs = Array.isArray(data.transactions) ? data.transactions : [];
        setPluggyAccounts(list);
        setPluggyTransactions(txs);
        setPluggyConnectorName(data.connectorName || null);
        setPluggyStatus(
          `${data.connectorName ? `${data.connectorName}: ` : ''}${list.length} conta(s) e ${txs.length} lançamento(s) sincronizados!`,
        );
        triggerReactiveHighlight('finance-pluggy', 'focus', 'Banco sincronizado');
        playFeedback('success');
        try {
          localStorage.setItem('medusa_pluggy_last_item_id', id);
        } catch {}
      }
    } catch {
      setPluggyStatus('Erro ao consultar contas na Pluggy.');
    } finally {
      setPluggyLoading(false);
    }
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem('medusa_pluggy_last_item_id');
      if (saved) {
        setPluggyItemId(saved);
        void syncPluggyById(saved);
      }
    } catch {}
  }, []);

  useEffect(() => {
    const onMsg = (ev: MessageEvent) => {
      if (!String(ev.origin || '').includes('pluggy.ai')) return;
      try {
        const parsed = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
        const evType = String(parsed?.type || parsed?.event || '').toUpperCase();
        const newId = parsed?.payload?.item?.id || parsed?.item?.id || parsed?.data?.item?.id;
        if (newId && (!evType || evType === 'SUCCESS' || evType === 'ITEM_CREATED')) {
          setPluggyItemId(String(newId));
          setPluggyConnectUrl(null);
          void syncPluggyById(String(newId));
        } else if (evType === 'CLOSE') {
          setPluggyConnectUrl(null);
        }
      } catch {
        // ignora mensagens não-JSON
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  const handleSyncPluggyAccounts = () => syncPluggyById(pluggyItemId);

  const isFoxSpeaking =
    speech.sourceInstanceId === 'finance-telecom' && speech.speakingAgentId === 'gpt';

  return (
    <section
      aria-label="Suas decisões"
      className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-5"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-[15px] font-semibold text-text-primary">Suas decisões</h2>
        <span className="text-[11px] font-mono text-text-muted">
          TOPPAN · {state.cltConfirmed ? 'CLT Confirmado' : 'Jovem Aprendiz (previsão CLT fev/2027)'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 1. Reserva 2027 */}
        <div className="p-4 rounded-2xl bg-surface-secondary/50 border border-border/60 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-text-primary">Reserva 2027</span>
            <span className="text-[11px] font-mono text-text-muted">
              {hasGoalConfigured ? `${pct}%` : 'Meta a configurar'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-[11px] text-text-muted">
              <span>Alvo (R$)</span>
              <input
                type="number"
                min={0}
                placeholder="Ex: 5000"
                value={state.reservaTarget}
                onChange={(e) => setState((s) => ({ ...s, reservaTarget: e.target.value }))}
                className="px-2.5 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] text-text-primary focus:outline-none focus:border-medusa-primary"
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] text-text-muted">
              <span>Guardado (R$)</span>
              <input
                type="number"
                min={0}
                placeholder="0"
                value={state.reservaCurrent}
                onChange={(e) => setState((s) => ({ ...s, reservaCurrent: e.target.value }))}
                className="px-2.5 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] text-text-primary focus:outline-none focus:border-medusa-primary"
              />
            </label>
          </div>

          {hasGoalConfigured ? (
            <div className="space-y-1.5">
              <div className="w-full h-2 rounded-full bg-surface overflow-hidden">
                <div
                  className="h-full bg-medusa-support rounded-full transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="text-[11.5px] text-text-secondary">
                Faltam R$ {remaining.toLocaleString('pt-BR')} · sugestão de R${' '}
                {suggestedMonthly.toLocaleString('pt-BR')}/mês ({monthsLeft} meses).
              </p>
            </div>
          ) : (
            <p className="text-[11.5px] text-text-muted">
              Informe o valor-alvo para calcular o aporte mensal sugerido.
            </p>
          )}
        </div>

        {/* 2. Cancelamento Smart Fit */}
        <div className="p-4 rounded-2xl bg-surface-secondary/50 border border-border/60 flex flex-col justify-between gap-3">
          <div>
            <div className="text-[13px] font-semibold text-text-primary">Cancelamento Smart Fit</div>
            <p className="text-[11.5px] text-text-muted mt-1">
              Encerrar cobrança recorrente após protocolo e conferência da última fatura.
            </p>
          </div>

          <select
            aria-label="Status do cancelamento Smart Fit"
            value={state.smartFitStatus}
            onChange={(e) => {
              playFeedback('toggle');
              setState((s) => ({ ...s, smartFitStatus: e.target.value as SmartFitStatus }));
            }}
            className="w-full px-3 py-2 rounded-xl bg-surface border border-border/70 text-[12px] text-text-primary focus:outline-none focus:border-medusa-primary"
          >
            {(Object.keys(SMARTFIT_LABELS) as SmartFitStatus[]).map((k) => (
              <option key={k} value={k}>
                {SMARTFIT_LABELS[k]}
              </option>
            ))}
          </select>
        </div>

        {/* 3. Portabilidade TIM -> Claro + Enviar para a IA analisar */}
        <div className="p-4 rounded-2xl bg-surface-secondary/50 border border-border/60 flex flex-col justify-between gap-3">
          <div>
            <div className="text-[13px] font-semibold text-text-primary">
              Telefonia · TIM para Claro
            </div>
            <p className="text-[11.5px] text-text-muted mt-1">
              Mantém TIM como operadora ativa até confirmação real da portabilidade.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <select
              aria-label="Status portabilidade TIM para Claro"
              value={state.timStatus}
              onChange={(e) => {
                playFeedback('toggle');
                setState((s) => ({ ...s, timStatus: e.target.value as TimStatus }));
              }}
              className="w-full px-3 py-2 rounded-xl bg-surface border border-border/70 text-[12px] text-text-primary focus:outline-none focus:border-medusa-primary"
            >
              {(Object.keys(TIM_LABELS) as TimStatus[]).map((k) => (
                <option key={k} value={k}>
                  {TIM_LABELS[k]}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={analyzingTelecom}
              onClick={handleAnalyzeTelecom}
              className="btn-interactive w-full px-3 py-2 rounded-xl bg-medusa-primary/20 hover:bg-medusa-primary/30 border border-medusa-primary/45 text-[12px] font-semibold text-text-primary flex items-center justify-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[15px]">auto_awesome</span>
              <span>
                {analyzingTelecom
                  ? 'Analisando planos...'
                  : showTelecomAnalysis
                  ? 'Atualizar análise da IA'
                  : 'Enviar para IA analisar'}
              </span>
            </button>

            <label className="flex items-center gap-2 text-[11.5px] text-text-secondary cursor-pointer select-none pt-0.5">
              <input
                type="checkbox"
                checked={state.cltConfirmed}
                onChange={(e) => setState((s) => ({ ...s, cltConfirmed: e.target.checked }))}
                className="rounded border-border text-medusa-primary"
              />
              <span>Efetivação CLT TOPPAN confirmada</span>
            </label>
          </div>
        </div>
      </div>

      {/* Painel expansível com análise completa TIM vs Claro entregue pela Raposa (IA) */}
      {showTelecomAnalysis && (
        <div className="summary-item-rise p-4 sm:p-5 rounded-2xl bg-surface-elevated border border-medusa-primary/45 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <MascotAvatar
                id="gpt"
                instanceId="finance-telecom"
                size={38}
                speaking={isFoxSpeaking}
                expandOnSpeak
              />
              <div>
                <h3 className="text-[13.5px] font-semibold text-text-primary">
                  Análise da Raposa · TIM Controle vs Claro Controle (2026)
                </h3>
                <p className="text-[11.5px] text-text-muted">
                  Comparativo prático para decidir a portabilidade com segurança
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (isFoxSpeaking) {
                    stopMascotSpeech();
                  } else {
                    speakAsMascot('gpt', aiLiveNote || TELECOM_AI_SUMMARY.veredicto, undefined, 'finance-telecom');
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[11.5px] font-semibold flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[15px]">
                  {isFoxSpeaking ? 'stop_circle' : 'volume_up'}
                </span>
                <span>{isFoxSpeaking ? 'Parar' : 'Ouvir resumo'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  stopMascotSpeech();
                  setShowTelecomAnalysis(false);
                }}
                aria-label="Fechar análise"
                className="p-1.5 rounded-xl text-text-muted hover:text-text-primary hover:bg-surface-secondary"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
          </div>

          <p className="text-[12.5px] text-text-primary leading-relaxed">
            {aiLiveNote || TELECOM_AI_SUMMARY.veredicto}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {TELECOM_AI_SUMMARY.linhas.map((op) => (
              <div
                key={op.operadora}
                className="p-3.5 rounded-xl bg-surface border border-border/60 space-y-1.5 text-[12px]"
              >
                <div className="font-semibold text-text-primary">{op.operadora}</div>
                <div className="font-mono text-[11.5px] text-[#2A7A73] dark:text-medusa-primary">
                  {op.preco}
                </div>
                <div className="text-text-primary">{op.dados}</div>
                <p className="text-[11.5px] text-text-secondary">{op.detalhe}</p>
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            <div className="text-[11.5px] font-semibold text-text-primary">
              Antes de solicitar a portabilidade:
            </div>
            <ul className="space-y-1 text-[12px] text-text-secondary list-disc pl-4">
              {TELECOM_AI_SUMMARY.checklist.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="flex items-center gap-2 flex-wrap pt-1">
            <button
              type="button"
              onClick={() => {
                playFeedback('success');
                setState((s) => ({ ...s, timStatus: 'decisao_aprovada' }));
              }}
              className="px-3.5 py-1.5 rounded-xl bg-medusa-support/25 border border-medusa-support/50 text-[12px] font-semibold text-text-primary"
            >
              Aprovar mudança para Claro
            </button>
            <button
              type="button"
              onClick={() => {
                playFeedback('press');
                setState((s) => ({ ...s, timStatus: 'em_analise' }));
              }}
              className="px-3 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] text-text-secondary hover:text-text-primary"
            >
              Manter TIM por enquanto
            </button>
          </div>
        </div>
      )}

      {/* Open Finance (Pluggy) */}
      <div
        className={`p-4 rounded-xl bg-surface-secondary/45 border flex flex-col gap-3 ${
          pluggyHighlight ? 'medusa-breathe-focus' : 'border-border/70'
        }`}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-[13.5px] font-semibold text-text-primary">
              Open Finance · Inter, Nubank e PicPay
            </h3>
            {pluggyConnectorName && (
              <span className="px-2 py-0.5 rounded-full bg-medusa-primary/20 text-[#2A7A73] dark:text-medusa-primary text-[10.5px] font-mono font-semibold">
                {pluggyConnectorName} conectado
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleOpenPluggyConnect}
              disabled={pluggyLoading}
              className="px-3.5 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold disabled:opacity-60"
            >
              {pluggyLoading ? 'Gerando...' : 'Conectar Banco (Open Finance)'}
            </button>
            {pluggyConnectUrl && (
              <a
                href={pluggyConnectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl bg-surface border border-medusa-primary/60 text-[12px] font-semibold text-text-primary"
              >
                Abrir Pluggy Connect ↗
              </a>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="text"
            value={pluggyItemId}
            onChange={(e) => setPluggyItemId(e.target.value)}
            placeholder="Cole o itemId após conectar (opcional)"
            className="flex-1 min-w-[210px] px-3 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] text-text-primary outline-none focus:border-medusa-primary"
          />
          <button
            type="button"
            onClick={handleSyncPluggyAccounts}
            disabled={pluggyLoading || !pluggyItemId.trim()}
            className="px-3 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] text-text-primary disabled:opacity-50"
          >
            Sincronizar saldos
          </button>
        </div>

        {pluggyStatus && <p className="text-[11.5px] text-text-secondary">{pluggyStatus}</p>}

        {pluggyAccounts.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {pluggyAccounts.map((acc) => (
              <div key={acc.id} className="p-3 rounded-xl bg-surface border border-border/60 text-[12px]">
                <div className="font-semibold text-text-primary truncate">{acc.name || 'Conta'}</div>
                <div className="text-[11px] text-text-muted">{acc.type || 'Open Finance'}</div>
                <div className="font-mono font-semibold text-[#2A7A73] dark:text-medusa-primary mt-1">
                  {typeof acc.balance === 'number'
                    ? acc.balance.toLocaleString('pt-BR', { style: 'currency', currency: acc.currencyCode || 'BRL' })
                    : '—'}
                </div>
              </div>
            ))}
          </div>
        )}

        {pluggyTransactions.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="text-[11.5px] font-semibold text-text-primary">Últimos lançamentos (Open Finance)</div>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {pluggyTransactions.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-surface border border-border/50 text-[11.5px]">
                  <span className="truncate text-text-primary">{tx.description || 'Transação'}</span>
                  <span className="font-mono font-semibold text-text-primary shrink-0">
                    {typeof tx.amount === 'number'
                      ? tx.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
                      : '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {pluggyConnectUrl && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg h-[min(640px,88vh)] rounded-2xl bg-surface border border-border/80 shadow-island flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border/60">
              <span className="text-[13px] font-semibold text-text-primary">Conectar Banco · Pluggy Open Finance</span>
              <div className="flex items-center gap-2">
                <a
                  href={pluggyConnectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-medusa-primary hover:underline"
                >
                  Abrir em nova aba ↗
                </a>
                <button
                  type="button"
                  onClick={() => setPluggyConnectUrl(null)}
                  className="px-2 py-1 rounded-lg text-[12px] text-text-muted hover:text-text-primary"
                >
                  Fechar ×
                </button>
              </div>
            </div>
            <iframe
              src={pluggyConnectUrl}
              title="Pluggy Open Finance Connect"
              className="w-full flex-1 border-0 bg-white"
              allow="clipboard-read; clipboard-write"
            />
          </div>
        </div>
      )}
    </section>
  );
}
