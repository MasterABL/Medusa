'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { MascotAvatar } from '@/components/conselho/MascotesIA';
import { summonMascotCompanion } from '@/lib/mascotCompanionBus';

interface ActionableEmail {
  id: string;
  threadId: string;
  from: string;
  subject: string;
  snippet: string;
  date: string;
  url: string;
}

type PriorityBucket = 'urgente' | 'acao' | 'arquivar' | 'excluir';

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
    badgeClass: 'bg-medusa-alert/18 border-medusa-alert/45 text-medusa-alert',
    cardBorder: 'border-medusa-alert/45 hover:border-medusa-alert/75',
    order: 0,
  },
  acao: {
    label: 'Precisa de ação',
    subtitle: 'Faturas, respostas e decisões',
    icon: 'task_alt',
    badgeClass: 'bg-medusa-primary/18 border-medusa-primary/45 text-[#2A7A73] dark:text-medusa-primary',
    cardBorder: 'border-medusa-primary/45 hover:border-medusa-primary/75',
    order: 1,
  },
  arquivar: {
    label: 'Candidatas a arquivar',
    subtitle: 'Informativos e IA-Hub resolvido',
    icon: 'archive',
    badgeClass: 'bg-medusa-support/18 border-medusa-support/45 text-[#2E6F40] dark:text-medusa-support',
    cardBorder: 'border-medusa-support/40 hover:border-medusa-support/70',
    order: 2,
  },
  excluir: {
    label: 'Candidatas a exclusão',
    subtitle: 'Promoções e descartáveis (você decide)',
    icon: 'delete_sweep',
    badgeClass: 'bg-surface-secondary border-border/70 text-text-muted',
    cardBorder: 'border-border/70 hover:border-border-strong',
    order: 3,
  },
};

function isSecurityCodeEmailClient(em: ActionableEmail): boolean {
  const hay = `${em.from} ${em.subject} ${em.snippet}`.toLowerCase();
  return /(security code|verification code|c[óo]digo de verifica|c[óo]digo de seguran|one-time|otp|2fa|sign-?in code|vercel.*code|openai.*code)/.test(
    hay,
  );
}

function maskSecurityCodeText(text: string, isSec: boolean): string {
  if (!isSec) return text;
  return text.replace(/\b\d{4,8}\b/g, '[código oculto]');
}

function classifyEmailBucket(em: ActionableEmail): PriorityBucket {
  const subjectLower = (em.subject || '').toLowerCase();
  const hay = `${em.from} ${em.subject} ${em.snippet}`.toLowerCase();

  // 1. Mensagens internas [IA-HUB] nunca poluem o topo como Urgente
  if (/\[ia-?hub\]/.test(subjectLower) || /ia-hub\s*2\.?1/.test(subjectLower)) {
    return 'arquivar';
  }

  // 2. Códigos de segurança / OTP são avisos descartáveis, nunca ação nem IA
  if (isSecurityCodeEmailClient(em)) {
    return 'arquivar';
  }

  // 3. Promoções e newsletters
  if (
    /(pinterest|chess\.com|prime video|promo[çc][ãa]o|oferta|desconto|cupom|black friday|unsubscribe|descadastrar|newsletter|vagas? recomendadas|linkedin.*alert)/.test(
      hay,
    )
  ) {
    return 'excluir';
  }

  // 4. Urgente real
  if (
    /(toppan|\brh\b|\bciee\b|cruzeiro do sul|\bunicid\b|m[eé]dico|laudo|exame|consulta|holerite|efetiva[çc][ãa]o|\bprova\b|matr[íi]cula|processo seletivo|prazo.*(hoje|amanh[ãa]|48h)|\[decisao-humana\])/.test(
      hay,
    )
  ) {
    return 'urgente';
  }

  // 5. Financeiro real (com fronteira de palavra \binter\b!)
  if (/(\bbanco inter\b|\binter\b|nubank|picpay|\bfatura\b|\bboleto\b|vencimento|\bpix\b|comprovante)/.test(hay)) {
    return 'acao';
  }

  return 'arquivar';
}

function explainBucketReason(em: ActionableEmail, bucket: PriorityBucket): string {
  const hay = `${em.from} ${em.subject} ${em.snippet}`.toLowerCase();
  if (isSecurityCodeEmailClient(em)) return 'Código de segurança ocultado por privacidade — seguro para arquivar.';
  if (/\[ia-?hub\]/.test((em.subject || '').toLowerCase())) return 'Registro do Conselho — já disponível na aba Conselho.';
  if (bucket === 'urgente') {
    if (/(m[eé]dico|laudo|exame|consulta)/.test(hay)) return 'Envolve saúde, exame ou consulta médica.';
    if (/(toppan|\brh\b|\bciee\b|efetiva)/.test(hay)) return 'Assunto direto de trabalho (TOPPAN/CIEE/RH).';
    if (/(cruzeiro do sul|\bprova\b|matr[íi]cula)/.test(hay)) return 'Prazo ou aviso acadêmico da faculdade.';
    return 'Contém prazo crítico ou decisão prioritária.';
  }
  if (bucket === 'excluir') return 'Padrão promocional ou newsletter — seguro para descartar.';
  if (bucket === 'arquivar') return 'Informativo — seguro para arquivar.';
  if (/(\bbanco inter\b|\binter\b|nubank|picpay|\bfatura\b|\bboleto\b|vencimento|\bpix\b)/.test(hay)) {
    return 'Movimentação bancária ou fatura para conferir em Finanças.';
  }
  return 'Pode exigir resposta curta ou registro na Agenda.';
}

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
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [useDirectGoogle, setUseDirectGoogle] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Padrão = 'dashboard' (prioridades em destaque, NÃO lista crua de todos os e-mails)
  const [activeView, setActiveView] = useState<'dashboard' | PriorityBucket | 'all'>('dashboard');

  const loadEmails = async (forcePulse = false) => {
    setLoading(true);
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
          }),
        );
        setUseDirectGoogle(true);
        setEmails(mapped);
        setUpdatedAt(typeof gData.lastSyncAt === 'string' ? gData.lastSyncAt : new Date().toISOString());
        setSource('Gmail conectado');
        if (forcePulse) setNotice(`Gmail sincronizado (${mapped.length} mensagens).`);
        return;
      }

      // 2. Fallback para ponte legada enquanto Google OAuth não for conectado
      setUseDirectGoogle(false);
      const r = await callIaHub({ action: forcePulse ? 'atualizar_pulse' : 'estado' });
      if (r && r.ok && Array.isArray(r.emailsAcionaveis)) {
        setEmails(r.emailsAcionaveis);
        setUpdatedAt(typeof r.emailsUpdatedAt === 'string' ? r.emailsUpdatedAt : null);
        setSource('Gmail conectado');
        if (forcePulse) setNotice(`Caixa atualizada (${r.emailsAcionaveis.length} mensagens classificadas).`);
      } else {
        setNotice('Conecte sua conta Google em Configurações para sincronizar o Gmail direto.');
      }
    } catch {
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
      .map((em) => ({ em, bucket: classifyEmailBucket(em) }))
      .sort((a, b) => BUCKET_META[a.bucket].order - BUCKET_META[b.bucket].order);
  }, [emails]);

  const byBucket = useMemo(() => {
    const acc: Record<PriorityBucket, ActionableEmail[]> = {
      urgente: [],
      acao: [],
      arquivar: [],
      excluir: [],
    };
    for (const item of classified) acc[item.bucket].push(item.em);
    return acc;
  }, [classified]);

  const displayedList = useMemo(() => {
    if (activeView === 'all') return classified;
    if (activeView === 'dashboard') {
      // No Dashboard principal: foco APENAS em Urgente e Precisa de ação
      return classified.filter((x) => x.bucket === 'urgente' || x.bucket === 'acao');
    }
    return classified.filter((x) => x.bucket === activeView);
  }, [classified, activeView]);

  const handleAction = async (
    em: ActionableEmail,
    op: 'ler' | 'arquivar' | 'excluir' | 'analisar_ia' | 'ignorar'
  ) => {
    if (op === 'ignorar') {
      setEmails((prev) => prev.filter((x) => x.id !== em.id));
      playFeedback('press');
      return;
    }

    if (op === 'analisar_ia') {
      const bucket = classifyEmailBucket(em);
      setBusyId(em.id);
      setIslandState('processing');
      try {
        const res = await fetch('/api/ia', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: 'auto',
            prompt: `Analise este e-mail do Abimael e responda em 3 tópicos curtos:
1) Por que classificar como "${BUCKET_META[bucket].label}" (ou se deve arquivar/excluir)
2) Ação recomendada (Agenda, Finanças, Responder ou Arquivar)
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
          setAiNotes((prev) => ({ ...prev, [em.id]: explainBucketReason(em, bucket) }));
        }
      } catch {
        setAiNotes((prev) => ({ ...prev, [em.id]: explainBucketReason(em, bucket) }));
      } finally {
        setBusyId(null);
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
    setIslandState('processing');
    try {
      const r = useDirectGoogle
        ? await fetch('/api/google/gmail/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messageId: em.id, op }),
          }).then((res) => res.json())
        : await callIaHub({ action: 'gmail_acao', threadId: em.threadId, op });
      if (r && r.ok) {
        if (op === 'ler' && r.body) {
          setExpandedBody((prev) => ({ ...prev, [em.id]: r.body }));
        } else if (op === 'arquivar' || op === 'excluir') {
          setEmails((prev) => prev.filter((x) => x.id !== em.id));
          playFeedback('success');
          setNotice(r.message || r.mensagem || 'Ação confirmada pelo Gmail.');
        }
      } else if (op === 'arquivar' || op === 'excluir') {
        // Não esconde nem afirma sucesso: a mensagem continua na fila, sinalizada.
        setNotice(
          `Ação não concluída: o Gmail não confirmou (${op === 'arquivar' ? 'arquivar' : 'excluir'}). Nada foi alterado na caixa. Use Dispensar para tirar só desta tela.`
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
      setIslandState('idle');
    }
  };

  const handleBulkClean = (bucket: 'arquivar' | 'excluir') => {
    const ids = new Set(byBucket[bucket].map((x) => x.id));
    if (ids.size === 0) return;
    playFeedback('press');
    setEmails((prev) => prev.filter((x) => !ids.has(x.id)));
    setNotice(
      `${ids.size === 1 ? '1 mensagem dispensada' : `${ids.size} mensagens dispensadas`} apenas desta tela. Nada foi arquivado ou excluído no Gmail.`
    );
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
              ? `Sincronizado na nuvem · Última atualização em ${new Date(updatedAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}${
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

      {/* 2. QUATRO CARTÕES DE KPI POR PRIORIDADE (CLICÁVEIS) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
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
                setActiveView(isSelected ? 'dashboard' : b);
              }}
              className={`p-4 rounded-2xl border text-left transition-colors duration-75 flex flex-col justify-between gap-2 shadow-subtle ${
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
                  {loading ? '—' : count}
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
            {activeView === 'dashboard'
              ? `Prioridade agora · Urgente & Ação (${displayedList.length})`
              : activeView === 'all'
              ? `Todos os e-mails (${displayedList.length})`
              : `${BUCKET_META[activeView].label} (${displayedList.length})`}
          </h3>

          <button
            type="button"
            onClick={() => setActiveView(activeView === 'all' ? 'dashboard' : 'all')}
            className="text-[11.5px] font-medium text-text-muted hover:text-text-primary"
          >
            {activeView === 'all' ? 'Focar em prioridades' : `Ver todos (${emails.length})`}
          </button>
        </div>

        {!loading && displayedList.length === 0 ? (
          <div className="p-7 text-center rounded-xl bg-surface-secondary/45 border border-border/50 text-[12.5px] text-text-muted">
            {activeView === 'dashboard'
              ? 'Nenhum e-mail urgente ou pedindo ação agora. Os demais estão separados nos cartões acima.'
              : 'Nenhuma mensagem nesta categoria.'}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {displayedList.slice(0, visibleCount).map(({ em, bucket }) => {
              const isSecCode = isSecurityCodeEmailClient(em);
              return (
              <div
                key={em.id}
                className="summary-item-rise p-4 rounded-xl bg-surface-secondary/50 border border-border/60 flex flex-col gap-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 text-[11px] font-mono text-text-muted min-w-0">
                      <span className="truncate font-semibold text-text-secondary">
                        {em.from.replace(/<.*>/, '').trim()}
                      </span>
                      <span>·</span>
                      <span className="shrink-0">{em.date}</span>
                    </div>
                    <span
                      className={`text-[10.5px] font-medium px-2 py-0.5 rounded-full border ${BUCKET_META[bucket].badgeClass}`}
                    >
                      {BUCKET_META[bucket].label}
                    </span>
                  </div>
                  <h4 className="text-[13.5px] font-semibold text-text-primary mt-1">
                    {maskSecurityCodeText(em.subject, isSecCode)}
                  </h4>
                  <p className="text-[12px] text-text-secondary mt-0.5 line-clamp-2">
                    {maskSecurityCodeText(em.snippet, isSecCode)}
                  </p>
                  <p className="text-[11px] font-medium text-[#2A7A73] dark:text-medusa-primary mt-1">
                    {explainBucketReason(em, bucket)}
                  </p>
                </div>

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
                      {busyId === em.id ? 'Analisando...' : 'Explicar & Rascunho IA'}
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
                                reason: explainBucketReason(em, bucket),
                                url: em.url,
                              },
                            }),
                          });
                          if (res.ok) {
                            playFeedback('success');
                            setNotice('Enviado para a fila real de aprovação do Guardian.');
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
                    onClick={() => handleAction(em, 'ler')}
                    className="btn-interactive px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[11.5px] font-medium text-text-primary"
                  >
                    Prévia
                  </button>
                  <a
                    href={em.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-interactive px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[11.5px] font-medium text-text-primary"
                  >
                    Abrir no Gmail
                  </a>
                  <button
                    type="button"
                    disabled={busyId === em.id}
                    onClick={() => handleAction(em, 'arquivar')}
                    className="btn-interactive px-2.5 py-1 rounded-lg bg-medusa-support/20 border border-medusa-support/45 text-[11.5px] font-medium text-text-primary"
                  >
                    Arquivar
                  </button>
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
