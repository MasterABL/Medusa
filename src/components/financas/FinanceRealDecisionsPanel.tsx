'use client';

import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { playFeedback } from '@/lib/audioFeedback';
import { useFinance } from '@/context/FinanceContext';
import { triggerReactiveHighlight, useReactiveHighlight } from '@/lib/aiPanelBus';
import { AnimatedMoney, formatBrl } from './AnimatedMoney';
import type { FinanceBundle, FinancePluggyTransaction, PluggyItemStatus } from '@/lib/finance/types';

type SmartFitStatus = 'pendente_21_12' | 'solicitado' | 'aguardando_confirmacao' | 'concluido';
type TimStatus = 'em_analise' | 'decisao_aprovada' | 'portabilidade_solicitada' | 'concluida';

const SMARTFIT_LABELS: Record<SmartFitStatus, string> = {
  pendente_21_12: 'Ir presencialmente na unidade',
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

const PLUGGY_STATUS_META: Record<
  string,
  { label: string; tone: string; hint: string; needsReconnect?: boolean }
> = {
  UPDATED: {
    label: 'Atualizado',
    tone: 'bg-[#94DFC8]/15 border-[#94DFC8]/35 text-[#2E7D6A] dark:text-[#94DFC8]',
    hint: '',
  },
  UPDATING: {
    label: 'Sincronizando...',
    tone: 'bg-[#9ACBF5]/15 border-[#9ACBF5]/35 text-[#3B74A6] dark:text-[#9ACBF5]',
    hint: 'Coletando dados do banco...',
  },
  WAITING_USER_INPUT: {
    label: 'Confirmação no banco',
    tone: 'bg-[#F2CFA0]/15 border-[#F2CFA0]/40 text-[#9E6F32] dark:text-[#F2CFA0]',
    hint: 'O banco pediu confirmação. Clique em Reconectar.',
    needsReconnect: true,
  },
  LOGIN_ERROR: {
    label: 'Erro de acesso',
    tone: 'bg-[#F0A8B0]/15 border-[#F0A8B0]/40 text-[#B95C68] dark:text-[#F0A8B0]',
    hint: 'Credencial expirada. Reconecte pelo botão abaixo.',
    needsReconnect: true,
  },
  OUTDATED: {
    label: 'Desatualizado',
    tone: 'bg-[#F2CFA0]/15 border-[#F2CFA0]/40 text-[#9E6F32] dark:text-[#F2CFA0]',
    hint: 'Clique em Atualizar ou Reconectar.',
    needsReconnect: true,
  },
};

function getPluggyStatusInfo(status: PluggyItemStatus) {
  return (
    PLUGGY_STATUS_META[String(status || '').toUpperCase()] || {
      label: String(status || 'Desconhecido'),
      tone: 'bg-surface border-border/70 text-text-secondary',
      hint: 'Status informado pela conexão bancária.',
    }
  );
}

function formatSyncTime(iso?: string | null): string {
  if (!iso) return 'Ainda não atualizado';
  try {
    return new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function FinanceRealDecisionsPanel() {
  const { bundle, applyBundle, updateSettings } = useFinance();
  const reduced = useReducedMotion();
  const pluggyHighlight = useReactiveHighlight('finance-pluggy');

  const [pluggyLoading, setPluggyLoading] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [pluggyConnectUrl, setPluggyConnectUrl] = useState<string | null>(null);
  const [pluggyFeedback, setPluggyFeedback] = useState<string | null>(null);
  const [showLinkById, setShowLinkById] = useState(false);
  const [manualItemInput, setManualItemInput] = useState('');
  const [autoSyncedInitial, setAutoSyncedInitial] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [liveTxs, setLiveTxs] = useState<FinancePluggyTransaction[] | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMoreTx, setLoadingMoreTx] = useState(false);

  const settings = bundle?.settings;
  const connections = bundle?.pluggyConnections || [];
  const accounts = bundle?.pluggyAccounts || [];
  const syncedTransactions = bundle?.pluggyTransactions || [];
  const displayedTransactions = liveTxs ?? syncedTransactions;

  const accountNameById = new Map(accounts.map((a) => [a.account_id, a.name]));

  const handleOpenConnect = async (options: { itemId?: string; includeSandbox?: boolean } = {}) => {
    setPluggyLoading(true);
    setPluggyFeedback(null);
    playFeedback('action');
    try {
      const res = await fetch('/api/pluggy/connect-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(options),
      });
      const data = (await res.json()) as { ok?: boolean; connectUrl?: string; error?: string };
      if (!res.ok || !data.connectUrl) {
        setPluggyFeedback(data.error || 'Não foi possível iniciar a conexão bancária agora.');
        playFeedback('error');
      } else {
        setPluggyConnectUrl(data.connectUrl);
        setPluggyFeedback(
          options.includeSandbox
            ? 'Ambiente de testes ativo: escolha "Pluggy Bank" na janela para testar antes de conectar seus bancos reais.'
            : 'Conecte Inter, Nubank ou PicPay na janela segura. Ao concluir, tudo fica salvo na nuvem.',
        );
      }
    } catch {
      setPluggyFeedback('Erro de conexão ao abrir a conexão bancária.');
      playFeedback('error');
    } finally {
      setPluggyLoading(false);
    }
  };

  const handleSyncItem = async (itemId?: string, registerNew = false) => {
    setSyncingAll(true);
    setPluggyFeedback(null);
    try {
      const res = await fetch('/api/pluggy/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(itemId ? { itemId } : {}),
          triggerRefresh: !registerNew,
          registerNew,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        accountsSynced?: number;
        transactionsSynced?: number;
        bundle?: FinanceBundle;
      };
      if (!res.ok || !data.ok || !data.bundle) {
        setPluggyFeedback(data.error || 'Falha ao sincronizar Open Finance.');
        playFeedback('error');
      } else {
        applyBundle(data.bundle);
        setLiveTxs(null);
        setNextCursor(null);
        const accCount = data.accountsSynced ?? 0;
        const txCount = data.transactionsSynced ?? 0;
        setPluggyFeedback(
          `Atualizado agora: ${accCount === 1 ? '1 conta' : `${accCount} contas`} e ${txCount === 1 ? '1 lançamento' : `${txCount} lançamentos`} salvos na nuvem.`,
        );
        triggerReactiveHighlight('finance-pluggy', 'focus', 'Open Finance atualizado');
        playFeedback('finance_confirm');
      }
    } catch {
      setPluggyFeedback('Erro de rede ao sincronizar contas.');
      playFeedback('error');
    } finally {
      setSyncingAll(false);
    }
  };

  const handleDisconnectItem = async (itemId: string, name: string) => {
    if (!window.confirm(`Desvincular "${name}" do Medusa?`)) return;
    setSyncingAll(true);
    try {
      const res = await fetch('/api/pluggy/sync', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId }),
      });
      const data = (await res.json()) as { ok?: boolean; bundle?: FinanceBundle };
      if (data.ok && data.bundle) {
        applyBundle(data.bundle);
        playFeedback('delete');
      }
    } finally {
      setSyncingAll(false);
    }
  };

  const handleLoadCursorPage = async (accountId: string, cursor: string | null) => {
    setLoadingMoreTx(true);
    try {
      const qs = new URLSearchParams({ accountId, live: '1' });
      if (cursor) qs.set('cursor', cursor);
      const res = await fetch(`/api/pluggy/transactions?${qs.toString()}`, { cache: 'no-store' });
      const data = (await res.json()) as {
        ok?: boolean;
        transactions?: FinancePluggyTransaction[];
        nextCursor?: string | null;
      };
      if (data.ok && Array.isArray(data.transactions)) {
        setLiveTxs((prev) => (cursor && prev ? [...prev, ...data.transactions!] : data.transactions!));
        setNextCursor(data.nextCursor || null);
      }
    } finally {
      setLoadingMoreTx(false);
    }
  };

  // Auto-sync once when connections exist in Supabase without an initial sync yet
  useEffect(() => {
    if (autoSyncedInitial || syncingAll || connections.length === 0) return;
    if (connections.some((c) => !c.last_synced_at)) {
      setAutoSyncedInitial(true);
      void handleSyncItem(undefined, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connections, autoSyncedInitial, syncingAll]);

  const handleLinkManualPassportId = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = manualItemInput.trim();
    if (!raw) return;
    // Accepts either a raw UUID or a full passport.pluggy.ai/connections/<uuid> link
    const uuidMatch = raw.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
    const extractedId = uuidMatch ? uuidMatch[0] : raw;
    setManualItemInput('');
    setShowLinkById(false);
    await handleSyncItem(extractedId, true);
  };

  // Listen to Pluggy Connect Widget postMessage events and persist itemId straight to Supabase (NEVER localStorage)
  useEffect(() => {
    const onMsg = (ev: MessageEvent) => {
      if (!String(ev.origin || '').includes('pluggy.ai')) return;
      try {
        const parsed = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
        const evType = String(parsed?.type || parsed?.event || '').toUpperCase();
        const newId = parsed?.payload?.item?.id || parsed?.item?.id || parsed?.data?.item?.id;
        if (newId && (!evType || evType === 'SUCCESS' || evType === 'ITEM_CREATED')) {
          setPluggyConnectUrl(null);
          void handleSyncItem(String(newId), true);
        } else if (evType === 'CLOSE') {
          setPluggyConnectUrl(null);
        }
      } catch {
        // Ignore non-JSON iframe messages
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalBankBalance = accounts
    .filter((a) => a.account_type !== 'CREDIT')
    .reduce((acc, a) => acc + (Number(a.balance) || 0), 0);
  const totalCreditUsage = accounts
    .filter((a) => a.account_type === 'CREDIT')
    .reduce((acc, a) => acc + (Number(a.balance) || 0), 0);

  return (
    <div className="flex flex-col gap-5">
      {/* BLOCO 5 — PLUGGY VIVO MULTI-BANCO (ZERO FIXTURE, ZERO LOCALSTORAGE) */}
      <section
        id="financas-pluggy"
        aria-label="Open Finance Pluggy"
        className={`bg-surface rounded-2xl p-5 border shadow-calm flex flex-col gap-4 ${
          pluggyHighlight ? 'medusa-breathe-focus' : 'border-border/70'
        }`}
      >
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-[15px] font-semibold text-text-primary flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-[#2E7D6A] dark:text-[#94DFC8]">account_balance</span>
            Open Finance · Inter, Nubank &amp; PicPay
          </h2>

          <div className="flex items-center gap-2 flex-wrap">
            {connections.length > 0 && (
              <motion.button
                type="button"
                whileTap={reduced ? undefined : { scale: 0.96 }}
                disabled={syncingAll}
                onClick={() => void handleSyncItem(undefined, false)}
                className="px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/70 hover:border-[#94DFC8]/60 text-[12px] font-semibold text-text-primary disabled:opacity-50 flex items-center gap-1.5"
              >
                <span className={`material-symbols-outlined text-[15px] ${syncingAll ? 'animate-spin' : ''}`}>
                  sync
                </span>
                {syncingAll ? 'Atualizando...' : 'Atualizar'}
              </motion.button>
            )}
            <motion.button
              type="button"
              whileTap={reduced ? undefined : { scale: 0.96 }}
              onClick={() => setShowLinkById((v) => !v)}
              className="px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/70 hover:border-[#94DFC8]/60 text-[12px] font-medium text-text-secondary hover:text-text-primary"
            >
              {showLinkById ? 'Fechar vínculo' : 'Vincular código'}
            </motion.button>
            <motion.button
              type="button"
              whileTap={reduced ? undefined : { scale: 0.96 }}
              disabled={pluggyLoading}
              onClick={() => void handleOpenConnect({ includeSandbox: false })}
              className="px-3.5 py-1.5 rounded-xl bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold disabled:opacity-60 flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[15px]">add_link</span>
              {pluggyLoading ? 'Abrindo...' : 'Conectar Banco'}
            </motion.button>
          </div>
        </div>

        {showLinkById && (
          <form
            onSubmit={handleLinkManualPassportId}
            className="flex items-center gap-2 flex-wrap p-3 rounded-xl bg-surface-secondary/50 border border-border/60"
          >
            <input
              type="text"
              value={manualItemInput}
              onChange={(e) => setManualItemInput(e.target.value)}
              placeholder="Cole o link ou código da sua conexão bancária..."
              className="flex-1 min-w-[220px] px-3 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] text-text-primary"
            />
            <button
              type="submit"
              disabled={syncingAll || !manualItemInput.trim()}
              className="px-3.5 py-1.5 rounded-xl bg-medusa-primary text-[#14221E] text-[12px] font-semibold disabled:opacity-50"
            >
              Salvar conexão
            </button>
          </form>
        )}

        {pluggyFeedback && (
          <div className="rounded-xl bg-surface-secondary/60 border border-border/60 px-3.5 py-2.5 text-[12px] text-text-secondary">
            {pluggyFeedback}
          </div>
        )}

        {/* Estado vazio honesto quando nenhum banco está conectado */}
        {connections.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border/70 bg-surface-secondary/30 p-6 text-center space-y-2.5">
            <span className="material-symbols-outlined text-[30px] text-text-muted">link_off</span>
            <p className="text-[13.5px] font-semibold text-text-primary">
              Nenhum banco conectado ainda
            </p>
            <p className="text-[12px] text-text-muted max-w-md mx-auto">
              Clique em <strong>Conectar Banco</strong> acima para vincular <strong>Inter</strong>, <strong>Nubank</strong> ou <strong>PicPay</strong> com segurança e acompanhar saldos salvos na nuvem.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Cards das instituições conectadas com status honesto */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {connections.map((conn) => {
                const st = getPluggyStatusInfo(conn.status);
                const connAccounts = accounts.filter((a) => a.item_id === conn.item_id);
                const bankAccounts = connAccounts.filter((a) => a.account_type !== 'CREDIT');
                const creditAccounts = connAccounts.filter((a) => a.account_type === 'CREDIT');
                const connBankTotal = bankAccounts.reduce((acc, a) => acc + a.balance, 0);
                const dotColor = conn.connector_color
                  ? conn.connector_color.startsWith('#')
                    ? conn.connector_color
                    : `#${conn.connector_color}`
                  : '#94DFC8';
                return (
                  <div
                    key={conn.item_id}
                    className="p-4 rounded-2xl bg-surface-secondary/45 border border-border/60 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: dotColor }}
                            />
                            <span className="text-[13.5px] font-semibold text-text-primary truncate">
                              {conn.connector_name}
                            </span>
                            {conn.is_sandbox && (
                              <span className="px-1.5 py-0.5 rounded bg-surface border border-border/70 text-[9.5px] font-mono text-text-muted">
                                Ambiente de testes
                              </span>
                            )}
                          </div>
                          <p className="text-[10.5px] font-mono text-text-muted mt-0.5">
                            Última atualização: {formatSyncTime(conn.last_synced_at)}
                          </p>
                        </div>

                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold shrink-0 ${st.tone}`}>
                          {st.label}
                        </span>
                      </div>

                      {(conn.error_message || st.hint) && (
                        <p className="text-[11px] text-text-muted leading-snug">
                          {/site is not available|maintenance/i.test(conn.error_message || '')
                            ? 'Banco temporariamente em manutenção. Tente atualizar em alguns minutos.'
                            : /invalid credentials|login/i.test(conn.error_message || '')
                              ? 'Credenciais ou autorização expiradas. Clique em Reconectar.'
                              : conn.error_message || st.hint}
                        </p>
                      )}

                      {connAccounts.length > 0 && (
                        <div className="space-y-1.5 pt-1.5 border-t border-border/50">
                          {bankAccounts.map((acc) => (
                            <div key={acc.account_id} className="flex items-center justify-between text-[12px]">
                              <span className="text-text-secondary truncate">
                                {acc.subtype === 'SAVINGS_ACCOUNT' ? 'Poupança' : 'Conta'} · {acc.name}
                              </span>
                              <span className="font-mono font-semibold text-[#2E7D6A] dark:text-[#94DFC8] shrink-0">
                                {formatBrl(acc.balance)}
                              </span>
                            </div>
                          ))}
                          {creditAccounts.map((acc) => (
                            <div key={acc.account_id} className="flex items-center justify-between text-[12px]">
                              <span className="text-text-secondary truncate">
                                Cartão · {acc.name}
                              </span>
                              <span className="font-mono font-semibold text-[#9E6F32] dark:text-[#F2CFA0] shrink-0">
                                {formatBrl(acc.balance)}
                              </span>
                            </div>
                          ))}
                          <div className="flex items-center justify-between text-[11.5px] pt-1 border-t border-border/40 font-semibold">
                            <span className="text-text-muted">Em conta</span>
                            <AnimatedMoney value={connBankTotal} className="font-mono text-[#2E7D6A] dark:text-[#94DFC8]" />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/40">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={syncingAll}
                          onClick={() => void handleSyncItem(conn.item_id, false)}
                          className="px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[11px] font-medium text-text-primary hover:border-medusa-primary"
                        >
                          Atualizar
                        </button>
                        {st.needsReconnect && (
                          <button
                            type="button"
                            disabled={pluggyLoading}
                            onClick={() => void handleOpenConnect({ itemId: conn.item_id, includeSandbox: conn.is_sandbox })}
                            className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-500/40 text-[11px] font-semibold text-amber-800 dark:text-amber-200"
                          >
                            Reconectar
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDisconnectItem(conn.item_id, conn.connector_name)}
                        className="text-[11px] text-text-muted hover:text-rose-500"
                      >
                        Remover
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Resumo consolidado + Feed de lançamentos com stagger 60ms e paginação por cursor */}
            <div className="rounded-2xl bg-surface-secondary/35 border border-border/60 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[12.5px] font-semibold text-text-primary">
                    Lançamentos recentes (Open Finance)
                  </span>
                  <span className="text-[11.5px] font-mono text-text-muted">
                    Em conta: <strong className="text-[#2E7D6A] dark:text-[#94DFC8]">{formatBrl(totalBankBalance)}</strong>
                    {totalCreditUsage > 0 && (
                      <> · Cartões: <strong className="text-[#9E6F32] dark:text-[#F2CFA0]">{formatBrl(totalCreditUsage)}</strong></>
                    )}
                  </span>
                </div>

                {accounts.length > 0 && (
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Filtrar lançamentos por conta"
                      value={selectedAccountId}
                      onChange={(e) => {
                        const accId = e.target.value;
                        setSelectedAccountId(accId);
                        if (!accId) {
                          setLiveTxs(null);
                          setNextCursor(null);
                        } else {
                          void handleLoadCursorPage(accId, null);
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[11.5px] text-text-primary"
                    >
                      <option value="">Todas as contas sincronizadas</option>
                      {connections.map((conn) => {
                        const grouped = accounts.filter(
                          (a) =>
                            a.item_id === conn.item_id &&
                            !(a.subtype === 'SAVINGS_ACCOUNT' && Number(a.balance) === 0),
                        );
                        if (grouped.length === 0) return null;
                        return (
                          <optgroup key={conn.item_id} label={conn.connector_name}>
                            {grouped.map((a) => (
                              <option key={a.account_id} value={a.account_id}>
                                {a.account_type === 'CREDIT' ? 'Cartão' : 'Conta'} · {a.name} ({formatBrl(a.balance)})
                              </option>
                            ))}
                          </optgroup>
                        );
                      })}
                    </select>
                  </div>
                )}
              </div>

              {displayedTransactions.length === 0 ? (
                <p className="text-[12px] text-text-muted py-2">
                  Nenhum lançamento retornado para esta conta ainda.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {displayedTransactions.map((tx, idx) => {
                    const isDebit = tx.tx_type === 'DEBIT' || tx.amount < 0;
                    const displayAmount = isDebit ? -Math.abs(tx.amount) : Math.abs(tx.amount);
                    return (
                      <motion.div
                        key={tx.transaction_id}
                        initial={reduced ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={reduced ? { duration: 0.01 } : { delay: Math.min(idx * 0.06, 0.48), duration: 0.22 }}
                        className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-surface border border-border/50 text-[12px]"
                      >
                        <div className="min-w-0 flex items-center gap-2.5">
                          <span className="text-[10.5px] font-mono text-text-muted shrink-0">
                            {tx.tx_date ? `${tx.tx_date.slice(8, 10)}/${tx.tx_date.slice(5, 7)}` : '--/--'}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-medium text-text-primary">{tx.description}</div>
                            <div className="text-[10.5px] text-text-muted truncate">
                              {accountNameById.get(tx.account_id) || 'Conta'}
                              {tx.category
                                ? ` · ${
                                    (
                                      {
                                        Bookstore: 'Livraria',
                                        'Digital services': 'Serviços digitais',
                                        Transfers: 'Transferências',
                                        Food: 'Alimentação',
                                        'Eating out': 'Alimentação',
                                        Services: 'Serviços',
                                        Shopping: 'Compras',
                                        Subscriptions: 'Assinaturas',
                                        'Credit card payment': 'Pagamento de fatura',
                                        Transport: 'Transporte',
                                        Health: 'Saúde',
                                        Education: 'Educação',
                                        University: 'Faculdade',
                                        Entertainment: 'Lazer',
                                        Groceries: 'Mercado',
                                        'Taxi and ride-hailing': 'Uber / 99',
                                        'Transfer - PIX': 'Pix',
                                        Insurance: 'Seguro',
                                        'Same person transfer': 'Transferência própria',
                                        'Online shopping': 'Compras online',
                                      } as Record<string, string>
                                    )[tx.category] || tx.category
                                  }`
                                : ''}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`font-mono font-semibold shrink-0 tabular-nums ${
                            displayAmount < 0
                              ? 'text-[#B95C68] dark:text-[#F0A8B0]'
                              : 'text-[#2E7D6A] dark:text-[#94DFC8]'
                          }`}
                        >
                          {formatBrl(displayAmount, true)}
                        </span>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {selectedAccountId && nextCursor && (
                <div className="pt-1 flex justify-center">
                  <button
                    type="button"
                    disabled={loadingMoreTx}
                    onClick={() => void handleLoadCursorPage(selectedAccountId, nextCursor)}
                    className="px-3.5 py-1.5 rounded-xl bg-surface border border-border/70 text-[11.5px] font-semibold text-text-primary"
                  >
                    {loadingMoreTx ? 'Carregando...' : 'Mostrar mais lançamentos'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Decisões práticas (persistidas em finance_settings no Supabase — ZERO localStorage) */}
      {settings && (
        <section
          aria-label="Decisões em andamento"
          className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm space-y-4"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-[14.5px] font-semibold text-text-primary">Decisões em andamento</h2>
            <label className="flex items-center gap-2 text-[11.5px] text-text-secondary cursor-pointer select-none">
              <input
                type="checkbox"
                checked={settings.clt_confirmed}
                onChange={(e) => void updateSettings({ clt_confirmed: e.target.checked })}
                className="rounded border-border text-medusa-primary"
              />
              <span>CLT TOPPAN confirmada</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <label className="p-3.5 rounded-xl bg-surface-secondary/45 border border-border/60 flex flex-col gap-2">
              <span className="text-[12.5px] font-semibold text-text-primary">Cancelamento Smart Fit</span>
              <select
                aria-label="Status do cancelamento Smart Fit"
                value={settings.smartfit_status}
                onChange={(e) => void updateSettings({ smartfit_status: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-surface border border-border/70 text-[12px] text-text-primary"
              >
                {(Object.keys(SMARTFIT_LABELS) as SmartFitStatus[]).map((k) => (
                  <option key={k} value={k}>
                    {SMARTFIT_LABELS[k]}
                  </option>
                ))}
              </select>
            </label>

            <label className="p-3.5 rounded-xl bg-surface-secondary/45 border border-border/60 flex flex-col gap-2">
              <span className="text-[12.5px] font-semibold text-text-primary">Telefonia · TIM para Claro</span>
              <select
                aria-label="Status portabilidade TIM para Claro"
                value={settings.tim_status}
                onChange={(e) => void updateSettings({ tim_status: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-surface border border-border/70 text-[12px] text-text-primary"
              >
                {(Object.keys(TIM_LABELS) as TimStatus[]).map((k) => (
                  <option key={k} value={k}>
                    {TIM_LABELS[k]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>
      )}

      {/* Modal oficial do Pluggy Connect Widget */}
      {pluggyConnectUrl && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg h-[min(660px,88vh)] rounded-2xl bg-surface border border-border/80 shadow-island flex flex-col overflow-hidden">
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
    </div>
  );
}
