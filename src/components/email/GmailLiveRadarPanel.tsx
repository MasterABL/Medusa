'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useShell } from '@/context/ShellContext';
import { decodeEmailEntities } from '@/lib/decodeEmailEntities';
import { playFeedback } from '@/lib/audioFeedback';
import { MascotAvatar } from '@/components/conselho/MascotesIA';
import {
  classifyEmailWithOverride,
  loadEmailTriageOverrides,
  maskSecurityCodeText,
  publishEmailSyncSnapshot,
  saveEmailTriageOverride,
  summarizeTriagedEmails,
  type ArchiveFolder,
  type EmailClassificationOverridesMap,
  type PriorityBucket,
} from '@/lib/email/triageRules';

interface ActionableEmail {
  id: string;
  threadId: string;
  from: string;
  subject: string;
  snippet: string;
  date: string;
  url: string;
  unread?: boolean;
}

const BUCKET_META: Record<
  PriorityBucket,
  {
    label: string;
    subtitle: string;
    icon: string;
    badgeClass: string;
    cardBorder: string;
    order: number;
  }
> = {
  urgente: {
    label: 'Urgente',
    subtitle: 'Saúde, TOPPAN, prazos críticos',
    icon: 'priority_high',
    badgeClass: 'bg-[#F0A8B0]/20 border-[#F0A8B0]/50 text-[#B95C68] dark:text-[#F0A8B0]',
    cardBorder: 'border-[#F0A8B0]/45 hover:border-[#F0A8B0]/75',
    order: 0,
  },
  acao: {
    label: 'Precisa de ação',
    subtitle: 'Faturas, respostas e decisões',
    icon: 'task_alt',
    badgeClass: 'bg-[#94DFC8]/20 border-[#94DFC8]/50 text-[#2E7D6A] dark:text-[#94DFC8]',
    cardBorder: 'border-[#94DFC8]/45 hover:border-[#94DFC8]/75',
    order: 1,
  },
  notas_fiscais: {
    label: 'Notas Fiscais',
    subtitle: 'Pasta Financeiro/Notas Fiscais',
    icon: 'receipt_long',
    badgeClass: 'bg-[#9ACBF5]/20 border-[#9ACBF5]/50 text-[#3B74A6] dark:text-[#9ACBF5]',
    cardBorder: 'border-[#9ACBF5]/45 hover:border-[#9ACBF5]/75',
    order: 2,
  },
  arquivar: {
    label: 'Candidatas a arquivar',
    subtitle: 'Separadas por assunto',
    icon: 'folder_copy',
    badgeClass: 'bg-[#C6B7F5]/20 border-[#C6B7F5]/45 text-[#6E5EB0] dark:text-[#C6B7F5]',
    cardBorder: 'border-[#C6B7F5]/40 hover:border-[#C6B7F5]/70',
    order: 3,
  },
  excluir: {
    label: 'Candidatas a exclusão',
    subtitle: 'Promoções, vagas e spams',
    icon: 'delete_sweep',
    badgeClass: 'bg-surface-secondary border-border/70 text-text-muted',
    cardBorder: 'border-border/70 hover:border-border-strong',
    order: 4,
  },
};

async function callIaHub(payload: Record<string, unknown>) {
  const res = await fetch('/api/iahub', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export function GmailLiveRadarPanel() {
  const { setIslandState, setActiveRoute } = useShell();
  const [emails, setEmails] = useState<ActionableEmail[]>([]);
  const [visibleCount, setVisibleCount] = useState<number>(10);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [expandedBody, setExpandedBody] = useState<Record<string, string>>({});
  const [aiNotes, setAiNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyOp, setBusyOp] = useState<'ler' | 'analisar_ia' | 'other' | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [useDirectGoogle, setUseDirectGoogle] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'loading' | 'connected' | 'disconnected' | 'unavailable'>('loading');
  const [overrides, setOverrides] = useState<EmailClassificationOverridesMap>({});

  useEffect(() => {
    setOverrides(loadEmailTriageOverrides());
  }, []);

  // Padrão = 'dashboard' (prioridades em destaque, NÃO lista crua de todos os e-mails)
  const [activeView, setActiveView] = useState<'dashboard' | PriorityBucket | 'all'>('dashboard');
  const [selectedArchiveFolder, setSelectedArchiveFolder] = useState<ArchiveFolder | 'todas'>('todas');

  const loadEmails = async (forcePulse = false) => {
    setLoading(true);
    setSyncStatus('loading');
    setIslandState('processing');
    try {
      // 1. Tenta primeiro Google OAuth direto (Fase 4)
      if (forcePulse) {
        await fetch('/api/google/sync', { method: 'POST' }).catch(() => null);
      }
      const gRes = await fetch('/api/google/sync', { cache: 'no-store' }).catch(() => null);
      const gData = gRes && gRes.ok ? await gRes.json().catch(() => null) : null;
      if (gData?.ok && gData.connected && Array.isArray(gData.emails)) {
        const mapped: ActionableEmail[] = gData.emails.map(
          (row: {
            message_id?: string;
            thread_id?: string;
            from_header?: string;
            subject?: string;
            snippet?: string;
            received_at?: string;
            gmail_url?: string;
            is_unread?: boolean;
          }) => ({
            id: String(row.message_id || ''),
            threadId: String(row.thread_id || row.message_id || ''),
            from: String(row.from_header || ''),
            subject: String(row.subject || '(sem assunto)'),
            snippet: String(row.snippet || ''),
            date: row.received_at
              ? new Date(row.received_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
              : '',
            url: String(row.gmail_url || `https://mail.google.com/mail/u/0/#inbox/${row.thread_id || ''}`),
            unread: Boolean(row.is_unread),
          }),
        );
        setUseDirectGoogle(true);
        setEmails(mapped);
        setUpdatedAt(typeof gData.lastSyncAt === 'string' ? gData.lastSyncAt : new Date().toISOString());
        setSource('Gmail conectado');
        setSyncStatus('connected');
        if (forcePulse) setNotice(`Gmail sincronizado (${mapped.length} mensagens).`);
        return;
      }

      // 2. Fallback para ponte legada enquanto Google OAuth não for conectado
      setUseDirectGoogle(false);
      const r = await callIaHub({ action: forcePulse ? 'atualizar_pulse' : 'estado' });
      if (r && r.ok && Array.isArray(r.emailsAcionaveis)) {
        setEmails(r.emailsAcionaveis);
        setUpdatedAt(typeof r.emailsUpdatedAt === 'string' ? r.emailsUpdatedAt : null);
        setSource('Gmail (ponte)');
        setSyncStatus('connected');
        if (forcePulse) setNotice(`Caixa atualizada (${r.emailsAcionaveis.length} mensagens classificadas).`);
      } else {
        setSyncStatus('disconnected');
        setSource(null);
        setNotice('Conecte sua conta Google em Configurações para sincronizar o Gmail direto.');
      }
    } catch {
      setSyncStatus('unavailable');
      setSource(null);
      setNotice('Não foi possível consultar o Gmail agora.');
    } finally {
      setLoading(false);
      setIslandState('active');
    }
  };

  useEffect(() => {
    loadEmails(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const classified = useMemo(() => {
    return emails
      .map((em) => {
        const triage = classifyEmailWithOverride(em, overrides);
        return { em, bucket: triage.bucket, triage };
      })
      .sort((a, b) => BUCKET_META[a.bucket].order - BUCKET_META[b.bucket].order);
  }, [emails, overrides]);

  // Publica fonte única de verdade para o EmailContextPanel (elimina divergência entre lista sincronizada e resumo lateral)
  useEffect(() => {
    publishEmailSyncSnapshot({
      status: syncStatus,
      total: emails.length,
      countsByBucket: summarizeTriagedEmails(emails, overrides),
      updatedAt,
      sourceLabel: source,
    });
  }, [emails, overrides, syncStatus, updatedAt, source]);

  const handleOverrideBucket = (emailId: string, nextBucket: PriorityBucket) => {
    const updated = saveEmailTriageOverride(emailId, nextBucket);
    setOverrides(updated);
    playFeedback('success');
    setNotice(`Classificação ajustada para "${BUCKET_META[nextBucket].label}".`);
  };

  const byBucket = useMemo(() => {
    const acc: Record<PriorityBucket, ActionableEmail[]> = {
      urgente: [],
      acao: [],
      notas_fiscais: [],
      arquivar: [],
      excluir: [],
    };
    for (const item of classified) acc[item.bucket].push(item.em);
    return acc;
  }, [classified]);

  const archiveFoldersCount = useMemo(() => {
    const map = new Map<ArchiveFolder, number>();
    for (const item of classified) {
      if (item.bucket === 'arquivar' && item.triage.archiveFolder) {
        map.set(item.triage.archiveFolder, (map.get(item.triage.archiveFolder) || 0) + 1);
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [classified]);

  const displayedList = useMemo(() => {
    if (activeView === 'all') return classified;
    if (activeView === 'dashboard') {
      // No Dashboard principal: foco em Urgente, Precisa de ação e Notas Fiscais
      return classified.filter(
        (x) => x.bucket === 'urgente' || x.bucket === 'acao' || x.bucket === 'notas_fiscais',
      );
    }
    if (activeView === 'arquivar' && selectedArchiveFolder !== 'todas') {
      return classified.filter(
        (x) => x.bucket === 'arquivar' && x.triage.archiveFolder === selectedArchiveFolder,
      );
    }
    return classified.filter((x) => x.bucket === activeView);
  }, [classified, activeView, selectedArchiveFolder]);

  const handleAction = async (
    em: ActionableEmail,
    op: 'ler' | 'arquivar' | 'excluir' | 'mover_pasta' | 'marcar_lido' | 'marcar_nao_lido' | 'analisar_ia' | 'ignorar',
    labelName?: string,
  ) => {
    if (op === 'ignorar') {
      setEmails((prev) => prev.filter((x) => x.id !== em.id));
      playFeedback('press');
      return;
    }

    if (op === 'analisar_ia') {
      const triage = classifyEmailWithOverride(em, overrides);
      const bucket = triage.bucket;
      setBusyId(em.id);
      setBusyOp('analisar_ia');
      setIslandState('processing');
      try {
        const res = await fetch('/api/ia', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: 'auto',
            prompt: `Analise este e-mail do Abimael e responda em 3 tópicos curtos:
1) Por que classificar como "${BUCKET_META[bucket].label}" (ou se deve mover para pasta / arquivar / excluir)
2) Ação recomendada (Agenda, Finanças, Financeiro/Notas Fiscais, Responder ou Arquivar)
3) Rascunho curto de resposta (se precisar responder)

De: ${em.from}
Assunto: ${em.subject}
Trecho: ${em.snippet}`,
          }),
        });
        const data = await res.json();
        if (data?.ok && data.text) {
          setAiNotes((prev) => ({ ...prev, [em.id]: String(data.text) }));
          playFeedback('success');
        } else {
          setAiNotes((prev) => ({ ...prev, [em.id]: triage.reason }));
        }
      } catch {
        setAiNotes((prev) => ({ ...prev, [em.id]: triage.reason }));
      } finally {
        setBusyId(null);
        setBusyOp(null);
        setIslandState('idle');
      }
      return;
    }

    if (op === 'excluir' && confirmDeleteId !== em.id) {
      setConfirmDeleteId(em.id);
      setNotice('Confirme: clique em Excluir novamente para mover esta mensagem para a lixeira do Gmail.');
      return;
    }
    setConfirmDeleteId(null);

    setBusyId(em.id);
    setBusyOp(op === 'ler' ? 'ler' : 'other');
    setIslandState('processing');
    try {
      const r = useDirectGoogle
        ? await fetch('/api/google/gmail/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messageId: em.id, op, labelName }),
          }).then((res) => res.json())
        : await callIaHub({ action: 'gmail_acao', threadId: em.threadId, op: op === 'mover_pasta' ? 'arquivar' : op });
      if (r && r.ok) {
        if (op === 'ler' && r.body) {
          setExpandedBody((prev) => ({ ...prev, [em.id]: r.body }));
        } else if (op === 'marcar_lido' || op === 'marcar_nao_lido') {
          const nextUnread = op === 'marcar_nao_lido';
          setEmails((prev) =>
            prev.map((x) => (x.id === em.id ? { ...x, unread: nextUnread } : x)),
          );
          playFeedback('success');
          setNotice(r.message || (nextUnread ? 'Marcado como não lido no Gmail.' : 'Marcado como lido no Gmail.'));
        } else if (op === 'arquivar' || op === 'excluir' || op === 'mover_pasta') {
          setEmails((prev) => prev.filter((x) => x.id !== em.id));
          playFeedback('success');
          setNotice(r.message || r.mensagem || 'Ação confirmada pelo Gmail.');
        }
      } else if (op === 'arquivar' || op === 'excluir' || op === 'mover_pasta' || op === 'marcar_lido' || op === 'marcar_nao_lido') {
        setNotice(
          `Ação não concluída: o Gmail não confirmou (${op === 'mover_pasta' ? `mover para ${labelName}` : op}). Nada foi alterado na caixa.`
        );
        playFeedback('error');
      } else if (op === 'ler') {
        setExpandedBody((prev) => ({
          ...prev,
          [em.id]: em.snippet || 'Abra no Gmail para ver o corpo completo.',
        }));
      }
    } finally {
      setBusyId(null);
      setBusyOp(null);
      setIslandState('idle');
    }
  };

  const [confirmBulkBucket, setConfirmBulkBucket] = useState<'arquivar' | 'excluir' | null>(null);

  const handleBulkClean = async (bucket: 'arquivar' | 'excluir') => {
    const targets = byBucket[bucket];
    if (targets.length === 0) return;

    if (!useDirectGoogle) {
      const ids = new Set(targets.map((x) => x.id));
      playFeedback('press');
      setEmails((prev) => prev.filter((x) => !ids.has(x.id)));
      setNotice(
        `${ids.size === 1 ? '1 mensagem dispensada' : `${ids.size} mensagens dispensadas`} apenas desta tela (Gmail direto não conectado).`,
      );
      return;
    }

    if (confirmBulkBucket !== bucket) {
      setConfirmBulkBucket(bucket);
      setNotice(
        `Confirme: clique novamente para ${bucket === 'excluir' ? 'mover para a lixeira' : 'arquivar'} ${targets.length} ${targets.length === 1 ? 'e-mail' : 'e-mails'} direto no Gmail.`,
      );
      return;
    }

    setConfirmBulkBucket(null);
    setIslandState('processing');
    try {
      const res = await fetch('/api/google/gmail/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          op: bucket,
          messageIds: targets.map((x) => x.id),
          confirmed: true,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        succeeded?: string[];
        failed?: Array<{ messageId: string; error: string }>;
        error?: string;
      } | null;

      const succeededSet = new Set(data?.succeeded ?? []);
      if (succeededSet.size > 0) {
        setEmails((prev) => prev.filter((x) => !succeededSet.has(x.id)));
      }
      const failedCount = data?.failed?.length ?? 0;
      if (data?.ok && failedCount === 0) {
        playFeedback('success');
        setNotice(
          `${succeededSet.size} ${succeededSet.size === 1 ? 'mensagem atualizada' : 'mensagens atualizadas'} direto no Gmail.`,
        );
      } else {
        playFeedback('error');
        setNotice(
          succeededSet.size > 0
            ? `${succeededSet.size} concluídas no Gmail; ${failedCount} falharam.`
            : data?.error || 'Não foi possível executar a ação em lote no Gmail.',
        );
      }
    } catch {
      playFeedback('error');
      setNotice('Falha de rede ao executar ação em lote no Gmail.');
    } finally {
      setIslandState('idle');
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* 1. CABEÇALHO DO DASHBOARD DE PRIORIDADES */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-text-primary">
            Prioridades do e-mail
          </h2>
          <p className="text-[12px] text-text-muted">
            {updatedAt
              ? `Sincronizado na nuvem · Última atualização em ${new Date(updatedAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' })}${
                  Date.now() - Date.parse(updatedAt) > 60 * 60 * 1000 ? ' · mais de 1h atrás' : ''
                }`
              : source
              ? `${source} · aguardando atualização`
              : 'Aguardando atualização'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeView !== 'dashboard' && (
            <button
              type="button"
              onClick={() => setActiveView('dashboard')}
              className="px-3 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] font-medium text-text-primary hover:bg-surface-elevated transition-colors duration-75"
            >
              Voltar ao Dashboard
            </button>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={() => loadEmails(true)}
            className="btn-interactive px-3.5 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[15px]">refresh</span>
            <span>{loading ? 'Classificando...' : 'Atualizar'}</span>
          </button>
        </div>
      </div>

      {/* 2. QUATRO CARTÕES DE PRIORIDADE; notas fiscais continuam na fila */}
      <div className="orbita-email-priorities grid grid-cols-2 xl:grid-cols-4 gap-3">
        {(['urgente', 'acao', 'arquivar', 'excluir'] as PriorityBucket[]).map((b) => {
          const meta = BUCKET_META[b];
          const count = byBucket[b].length;
          const isSelected = activeView === b;
          return (
            <button
              key={b}
              type="button"
              onClick={() => {
                playFeedback('press');
                setSelectedArchiveFolder('todas');
                setActiveView(isSelected ? 'dashboard' : b);
              }}
              aria-pressed={isSelected}
              className={`p-4 rounded-2xl border text-left transition-colors duration-75 flex flex-col justify-between gap-2 shadow-subtle  ${
                isSelected
                  ? 'bg-surface-elevated border-medusa-primary ring-1 ring-medusa-primary/40'
                  : `bg-surface ${meta.cardBorder}`
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold border ${meta.badgeClass}`}>
                  {meta.label}
                </span>
                <span className="material-symbols-outlined text-[18px] text-text-muted">
                  {meta.icon}
                </span>
              </div>
              <div>
                <div className="text-2xl font-bold font-mono text-text-primary tabular-nums">
                  {loading || syncStatus !== 'connected' ? '—' : count}
                </div>
                <div className="text-[11px] text-text-muted mt-0.5 leading-snug">
                  {meta.subtitle}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 3. FAIXA RÁPIDA DE LIMPEZA EM LOTE (ARQUIVAR / EXCLUIR) QUANDO NO DASHBOARD */}
      {activeView === 'dashboard' && (byBucket.arquivar.length > 0 || byBucket.excluir.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {byBucket.arquivar.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-surface border border-border/70 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[12.5px] font-semibold text-text-primary">
                  {byBucket.arquivar.length === 1
                    ? '1 sugestão para arquivar'
                    : `${byBucket.arquivar.length} sugestões para arquivar`}
                </div>
                <div className="text-[11px] text-text-muted truncate">
                  {byBucket.arquivar[0]?.subject}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveView('arquivar')}
                  className="px-2.5 py-1 rounded-lg bg-surface-secondary border border-border/60 text-[11px] font-medium text-text-primary"
                >
                  Ver
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkClean('arquivar')}
                  className="px-2.5 py-1 rounded-lg bg-medusa-support/25 border border-medusa-support/50 text-[11px] font-semibold text-text-primary"
                >
                  Dispensar lote
                </button>
              </div>
            </div>
          )}

          {byBucket.excluir.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-surface border border-border/70 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[12.5px] font-semibold text-text-primary">
                  {byBucket.excluir.length === 1
                    ? '1 sugestão para excluir'
                    : `${byBucket.excluir.length} sugestões para excluir`}
                </div>
                <div className="text-[11px] text-text-muted truncate">
                  {byBucket.excluir[0]?.subject}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveView('excluir')}
                  className="px-2.5 py-1 rounded-lg bg-surface-secondary border border-border/60 text-[11px] font-medium text-text-primary"
                >
                  Ver
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkClean('excluir')}
                  className="px-2.5 py-1 rounded-lg bg-medusa-alert/15 border border-medusa-alert/40 text-[11px] font-semibold text-medusa-alert"
                >
                  Dispensar lote
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {notice && (
        <div className="summary-item-rise px-3.5 py-2 rounded-xl bg-medusa-primary/15 border border-medusa-primary/35 text-[12px] text-text-primary">
          {notice}
        </div>
      )}

      {/* 4. FILA PRIORITÁRIA (OU FILA DA CATEGORIA SELECIONADA) */}
      <div className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="text-[13.5px] font-semibold text-text-primary">
            {syncStatus !== 'connected' ? 'Mensagens' : activeView === 'dashboard'
              ? byBucket.notas_fiscais.length > 0
                ? `Prioridade agora · Urgente, Ação & Notas Fiscais (${displayedList.length})`
                : `Prioridade agora · Urgente & Ação (${displayedList.length})`
              : activeView === 'all'
              ? `Todos os e-mails (${displayedList.length})`
              : `${BUCKET_META[activeView].label} (${displayedList.length})`}
          </h3>

          <button
            type="button"
            onClick={() => setActiveView(activeView === 'all' ? 'dashboard' : 'all')}
            className="text-[11.5px] font-medium text-text-muted hover:text-text-primary"
          >
            {activeView === 'all' ? 'Focar em prioridades' : syncStatus === 'connected' ? `Ver todos (${emails.length})` : 'Ver todos'}
          </button>
        </div>

        {/* Subpastas de 'Candidatas a arquivar' separadas por assunto */}
        {activeView === 'arquivar' && archiveFoldersCount.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-1">
            <button
              type="button"
              onClick={() => setSelectedArchiveFolder('todas')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                selectedArchiveFolder === 'todas'
                  ? 'bg-[#C6B7F5]/25 border-[#C6B7F5]/60 text-text-primary'
                  : 'bg-surface-secondary/50 border-border/60 text-text-secondary hover:text-text-primary'
              }`}
            >
              Todas ({byBucket.arquivar.length})
            </button>
            {archiveFoldersCount.map(([folder, count]) => (
              <button
                key={folder}
                type="button"
                onClick={() => setSelectedArchiveFolder(folder)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                  selectedArchiveFolder === folder
                    ? 'bg-[#C6B7F5]/25 border-[#C6B7F5]/60 text-text-primary'
                    : 'bg-surface-secondary/50 border-border/60 text-text-secondary hover:text-text-primary'
                }`}
              >
                {folder} ({count})
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div role="status" aria-busy="true" className="min-h-[120px] grid place-items-center p-7 text-center rounded-xl bg-surface-secondary/45 border border-border/50 text-[12.5px] text-text-muted">Carregando prévias de e-mail…</div>
        ) : displayedList.length === 0 ? (
          <div className="p-7 text-center rounded-xl bg-surface-secondary/45 border border-border/50 text-[12.5px] text-text-muted">
            {syncStatus !== 'connected' ? 'Não foi possível consultar as mensagens.' : activeView === 'dashboard'
              ? 'Nenhum e-mail urgente, pedindo ação ou nota fiscal pendente agora. Os demais estão separados nos cartões acima.'
              : 'Nenhuma mensagem nesta categoria.'}
          </div>
        ) : (
          <div className="orbita-email-list">
            {displayedList.slice(0, visibleCount).map(({ em, bucket, triage }) => {
              const isSecCode = triage.isSecurityCode;
              return (
              <details key={em.id} className="orbita-email-row">
                <summary className="orbita-email-summary">
                  <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 text-[11px] text-text-muted min-w-0 flex-wrap">
                      <span className="truncate font-semibold text-text-secondary">
                        {em.from.replace(/<.*>/, '').trim()}
                      </span>
                      <span>·</span>
                      <span className="shrink-0">{em.date}</span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {triage.archiveFolder && (
                        <span className="text-[10.5px] font-medium px-2 py-0.5 rounded-full bg-surface border border-border/70 text-text-secondary">
                          Pasta: {triage.archiveFolder}
                        </span>
                      )}
                      <span
                        className={`text-[10.5px] font-medium px-2 py-0.5 rounded-full border ${BUCKET_META[bucket].badgeClass}`}
                      >
                        {BUCKET_META[bucket].label}
                      </span>
                    </div>
                  </div>
                  <h4 className="text-[13.5px] font-semibold text-text-primary mt-1">
                    {maskSecurityCodeText(em.subject, isSecCode)}
                  </h4>
                  <p className="text-[12px] text-text-secondary mt-0.5 line-clamp-2">
                    {maskSecurityCodeText(decodeEmailEntities(em.snippet), isSecCode)}
                  </p>
                  </div>
                  <span className="orbita-email-chevron material-symbols-outlined" aria-hidden="true">expand_more</span>
                </summary>
                <div className="orbita-email-detail">
                  <p className="text-[11px] font-medium text-[#2A7A73] dark:text-medusa-primary">
                    {triage.reason}
                  </p>

                {expandedBody[em.id] && (
                  <div className="summary-item-rise p-3 rounded-xl bg-surface border border-border/60 text-[12px] text-text-secondary whitespace-pre-line max-h-52 overflow-y-auto">
                    {maskSecurityCodeText(expandedBody[em.id], isSecCode)}
                  </div>
                )}

                {aiNotes[em.id] && (
                  <div className="summary-item-rise p-3 rounded-xl bg-medusa-primary/12 border border-medusa-primary/35 flex items-start gap-2.5">
                    <MascotAvatar id="qwen" size={34} />
                    <div className="text-[12px] text-text-primary whitespace-pre-line">{aiNotes[em.id]}</div>
                  </div>
                )}

                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  {!isSecCode && (
                    <button
                      type="button"
                      disabled={busyId === em.id}
                      onClick={() => handleAction(em, 'analisar_ia')}
                      className="btn-interactive px-2.5 py-1 rounded-lg bg-medusa-primary/20 border border-medusa-primary/45 text-[11.5px] font-semibold text-text-primary"
                    >
                      {busyId === em.id && busyOp === 'analisar_ia' ? 'Analisando...' : 'Explicar & Rascunho IA'}
                    </button>
                  )}
                  {!isSecCode && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const res = await fetch('/api/guardian/approvals', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              action: 'create',
                              idempotencyKey: `email:${em.id}`,
                              domain: 'E-mail',
                              actionType: 'email_decision',
                              title: `Decidir ação: ${em.subject}`.slice(0, 140),
                              payload: {
                                emailId: em.id,
                                from: em.from.replace(/<.*>/, '').trim(),
                                reason: triage.reason,
                                url: em.url,
                              },
                            }),
                          });
                          const result = await res.json();
                          if (res.ok && result.ok && !result.approval) {
                            setNotice('Já existe uma solicitação para este e-mail. Consulte o Guardian.');
                          } else if (res.ok && result.ok) {
                            playFeedback('success');
                            setNotice('Enviado para aprovação do Guardian.');
                          } else {
                            setNotice('Não foi possível enviar para o Guardian agora.');
                          }
                        } catch {
                          setNotice('Erro ao conectar ao Guardian.');
                        }
                      }}
                      className="btn-interactive px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[11.5px] font-medium text-text-primary"
                    >
                      Enviar p/ Guardian
                    </button>
                  )}
                  {!isSecCode && bucket === 'acao' && (
                    <button
                      type="button"
                      onClick={() => {
                        playFeedback('navigation');
                        setActiveRoute('financas');
                      }}
                      className="btn-interactive px-2.5 py-1 rounded-lg bg-[#94DFC8]/22 border border-[#5EB89C]/45 text-[11.5px] font-semibold text-text-primary"
                    >
                      Conferir em Finanças
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === em.id}
                    aria-busy={busyId === em.id && busyOp === 'ler'}
                    onClick={() => handleAction(em, 'ler')}
                    className="btn-interactive px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[11.5px] font-medium text-text-primary disabled:opacity-60"
                  >
                    {busyId === em.id && busyOp === 'ler' ? 'Carregando prévia...' : 'Prévia'}
                  </button>
                  {useDirectGoogle && (
                    <button
                      type="button"
                      disabled={busyId === em.id}
                      onClick={() => handleAction(em, em.unread ? 'marcar_lido' : 'marcar_nao_lido')}
                      className="btn-interactive px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[11.5px] font-medium text-text-primary disabled:opacity-60"
                    >
                      {em.unread ? 'Marcar lido' : 'Marcar não lido'}
                    </button>
                  )}
                  <a
                    href={em.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-interactive px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[11.5px] font-medium text-text-primary"
                  >
                    Abrir no Gmail
                  </a>
                  {bucket === 'notas_fiscais' ? (
                    <button
                      type="button"
                      disabled={busyId === em.id}
                      onClick={() => handleAction(em, 'mover_pasta', 'Financeiro/Notas Fiscais')}
                      className="btn-interactive px-2.5 py-1 rounded-lg bg-[#9ACBF5]/25 border border-[#9ACBF5]/55 text-[11.5px] font-semibold text-text-primary"
                    >
                      Mover p/ Financeiro/Notas Fiscais
                    </button>
                  ) : triage.targetFolder ? (
                    <button
                      type="button"
                      disabled={busyId === em.id}
                      onClick={() => handleAction(em, 'mover_pasta', triage.targetFolder || undefined)}
                      className="btn-interactive px-2.5 py-1 rounded-lg bg-[#C6B7F5]/20 border border-[#C6B7F5]/45 text-[11.5px] font-medium text-text-primary"
                    >
                      Mover p/ {triage.targetFolder}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === em.id}
                      onClick={() => handleAction(em, 'arquivar')}
                      className="btn-interactive px-2.5 py-1 rounded-lg bg-medusa-support/20 border border-medusa-support/45 text-[11.5px] font-medium text-text-primary"
                    >
                      Arquivar
                    </button>
                  )}
                  <label className="inline-flex items-center gap-1 text-[11px] text-text-muted">
                    <span className="sr-only">Reclassificar e-mail</span>
                    <select
                      aria-label="Reclassificar e-mail"
                      value={bucket}
                      onChange={(e) => handleOverrideBucket(em.id, e.target.value as PriorityBucket)}
                      className="px-2 py-1 rounded-lg bg-surface border border-border/70 text-[11px] font-medium text-text-primary focus:outline-none focus:border-medusa-primary"
                    >
                      <option value="urgente">Urgente</option>
                      <option value="acao">Precisa de ação</option>
                      <option value="notas_fiscais">Notas Fiscais</option>
                      <option value="arquivar">Arquivar</option>
                      <option value="excluir">Excluir</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    disabled={busyId === em.id}
                    onClick={() => handleAction(em, 'excluir')}
                    className="btn-interactive ml-auto px-2.5 py-1 rounded-lg bg-medusa-alert/15 border border-medusa-alert/35 text-[11.5px] font-medium text-medusa-alert"
                  >
                    {confirmDeleteId === em.id ? 'Confirmar exclusão' : 'Excluir'}
                  </button>
                </div>
                </div>
              </details>
              );
            })}
            {displayedList.length > visibleCount && (
              <button
                type="button"
                onClick={() => setVisibleCount((n) => n + 10)}
                className="btn-interactive self-center px-4 py-2 rounded-xl bg-surface-secondary border border-border/70 hover:border-medusa-primary text-[12px] font-semibold text-text-primary"
              >
                Mostrar mais ({displayedList.length - visibleCount} restantes)
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
