'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { MascotAvatar } from '@/components/conselho/MascotesIA';

interface ActionableEmail {
  id: string;
  threadId: string;
  from: string;
  subject: string;
  snippet: string;
  date: string;
  url: string;
}

type TriageTier = 'urgente' | 'acao_hoje' | 'fatura_prazo' | 'pode_arquivar';

const TRIAGE_META: Record<
  TriageTier,
  { label: string; badgeClass: string; order: number }
> = {
  urgente: {
    label: 'Urgente',
    badgeClass: 'bg-medusa-alert/18 border-medusa-alert/45 text-medusa-alert',
    order: 0,
  },
  acao_hoje: {
    label: 'Ação Hoje',
    badgeClass: 'bg-medusa-primary/18 border-medusa-primary/45 text-[#2A7A73] dark:text-medusa-primary',
    order: 1,
  },
  fatura_prazo: {
    label: 'Fatura / Prazo',
    badgeClass: 'bg-medusa-accent/25 border-medusa-accent/60 text-text-primary',
    order: 2,
  },
  pode_arquivar: {
    label: 'Pode Arquivar',
    badgeClass: 'bg-surface-secondary border-border/60 text-text-muted',
    order: 3,
  },
};

/**
 * 4 regras oficiais de triagem do Gmail (entrega Gemini — Fase 2):
 * 1. Urgente (Saúde/Exames, TOPPAN/RH, Faculdade <= 48h/prova)
 * 2. Fatura-Prazo (Inter, Nubank, TIM, fatura, boleto, entrega/Amazon)
 * 3. Ação Hoje (Faculdade geral, TOPPAN rotina, IA-Hub com [DECISAO-HUMANA])
 * 4. Pode Arquivar (promoções, newsletters, LinkedIn genérico, IA-Hub encerrado)
 */
function classifyEmailTier(em: ActionableEmail): TriageTier {
  const hay = `${em.from} ${em.subject} ${em.snippet}`.toLowerCase();

  if (
    /(laudo|exame|consulta|retorno|pneumo|urol|holerite|efetiva[çc][ãa]o|gest[ãa]o|prova|matr[íi]cula|urgente|prazo.*(hoje|amanh[ãa]|48h))/.test(
      hay
    )
  ) {
    return 'urgente';
  }

  if (
    /(fatura|boleto|vencimento|cobran[çc]a|fechamento|comprovante|nubank|banco inter|tim\b|amazon|nota fiscal|entrega|devolu[çc][ãa]o|smart\s?fit)/.test(
      hay
    )
  ) {
    return 'fatura_prazo';
  }

  if (
    /(promo[çc][ãa]o|newsletter|oferta|desconto|linkedin|vagas? recomendadas|unsubscribe|descadastrar)/.test(hay) ||
    (/\[ia-hub\]/.test(hay) && !/\[decisao-humana\]/.test(hay))
  ) {
    return 'pode_arquivar';
  }

  return 'acao_hoje';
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
  const { setIslandState } = useShell();
  const [emails, setEmails] = useState<ActionableEmail[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [expandedBody, setExpandedBody] = useState<Record<string, string>>({});
  const [aiNotes, setAiNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [tierFilter, setTierFilter] = useState<'all' | TriageTier>('all');

  const loadEmails = async (forcePulse = false) => {
    setLoading(true);
    setIslandState('processing');
    try {
      const r = await callIaHub({ action: forcePulse ? 'atualizar_pulse' : 'estado' });
      if (r && r.ok && Array.isArray(r.emailsAcionaveis)) {
        setEmails(r.emailsAcionaveis);
        if (forcePulse) setNotice(`Inbox atualizada (${r.emailsAcionaveis.length} mensagens).`);
      } else {
        setNotice('Aguardando sincronização com a ponte do Gmail.');
      }
    } catch {
      setNotice('Não foi possível consultar o Gmail agora.');
    } finally {
      setLoading(false);
      setIslandState('idle');
    }
  };

  useEffect(() => {
    loadEmails(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const classifiedEmails = useMemo(() => {
    return emails
      .map((em) => ({ em, tier: classifyEmailTier(em) }))
      .sort((a, b) => TRIAGE_META[a.tier].order - TRIAGE_META[b.tier].order);
  }, [emails]);

  const counts = useMemo(() => {
    const acc: Record<TriageTier, number> = {
      urgente: 0,
      acao_hoje: 0,
      fatura_prazo: 0,
      pode_arquivar: 0,
    };
    for (const item of classifiedEmails) acc[item.tier] += 1;
    return acc;
  }, [classifiedEmails]);

  const filteredEmails = useMemo(() => {
    if (tierFilter === 'all') return classifiedEmails;
    return classifiedEmails.filter((x) => x.tier === tierFilter);
  }, [classifiedEmails, tierFilter]);

  const handleAction = async (
    em: ActionableEmail,
    op: 'ler' | 'arquivar' | 'excluir' | 'analisar_ia' | 'ignorar'
  ) => {
    if (op === 'ignorar') {
      setEmails((prev) => prev.filter((x) => x.id !== em.id));
      playFeedback('press');
      return;
    }
    setBusyId(em.id);
    setIslandState('processing');
    try {
      const r = await callIaHub({ action: 'gmail_acao', threadId: em.threadId, op });
      if (r && r.ok) {
        if (op === 'ler' && r.body) {
          setExpandedBody((prev) => ({ ...prev, [em.id]: r.body }));
        } else if (op === 'analisar_ia' && r.analise) {
          setAiNotes((prev) => ({ ...prev, [em.id]: r.analise }));
          playFeedback('success');
        } else if (op === 'arquivar' || op === 'excluir') {
          setEmails((prev) => prev.filter((x) => x.id !== em.id));
          playFeedback('success');
          setNotice(r.mensagem || 'Ação concluída no Gmail.');
        }
      } else {
        setNotice(r?.error || 'Não foi possível executar essa ação agora.');
      }
    } finally {
      setBusyId(null);
      setIslandState('idle');
    }
  };

  return (
    <div className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-[15px] font-semibold text-text-primary">
          Gmail · Triagem da Coruja
        </h2>
        <button
          type="button"
          disabled={loading}
          onClick={() => loadEmails(true)}
          className="btn-interactive px-3.5 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[15px]">refresh</span>
          <span>{loading ? 'Sincronizando...' : 'Atualizar'}</span>
        </button>
      </div>

      {/* Filtros das 4 regras oficiais de triagem */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => setTierFilter('all')}
          className={`px-3 py-1 rounded-full text-[11.5px] font-medium border transition-colors ${
            tierFilter === 'all'
              ? 'bg-surface-elevated border-medusa-primary/60 text-text-primary font-semibold'
              : 'bg-surface-secondary/50 border-border/60 text-text-muted'
          }`}
        >
          Todos ({emails.length})
        </button>
        {(['urgente', 'acao_hoje', 'fatura_prazo', 'pode_arquivar'] as TriageTier[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTierFilter(t)}
            className={`px-3 py-1 rounded-full text-[11.5px] font-medium border transition-colors ${
              tierFilter === t
                ? `${TRIAGE_META[t].badgeClass} font-semibold`
                : 'bg-surface-secondary/50 border-border/60 text-text-muted hover:text-text-primary'
            }`}
          >
            {TRIAGE_META[t].label} ({counts[t]})
          </button>
        ))}
      </div>

      {notice && (
        <div className="summary-item-rise px-3.5 py-2 rounded-xl bg-medusa-primary/15 border border-medusa-primary/35 text-[12px] text-text-primary">
          {notice}
        </div>
      )}

      {!loading && filteredEmails.length === 0 ? (
        <div className="p-8 text-center rounded-xl bg-surface-secondary/45 border border-border/50 text-[13px] text-text-muted">
          {emails.length === 0
            ? 'Nenhuma mensagem aguardando ação agora.'
            : 'Nenhuma mensagem nesta categoria.'}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredEmails.map(({ em, tier }) => (
            <div
              key={em.id}
              className="summary-item-rise p-4 rounded-xl bg-surface-secondary/50 border border-border/60 flex flex-col gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-[11px] font-mono text-text-muted min-w-0">
                    <span className="truncate font-semibold text-text-secondary">{em.from}</span>
                    <span>·</span>
                    <span className="shrink-0">{em.date}</span>
                  </div>
                  <span
                    className={`text-[10.5px] font-medium px-2 py-0.5 rounded-full border ${TRIAGE_META[tier].badgeClass}`}
                  >
                    {TRIAGE_META[tier].label}
                  </span>
                </div>
                <h3 className="text-[13.5px] font-semibold text-text-primary mt-1">{em.subject}</h3>
                <p className="text-[12.5px] text-text-secondary mt-1 line-clamp-2">{em.snippet}</p>
              </div>

              {expandedBody[em.id] && (
                <div className="summary-item-rise p-3 rounded-xl bg-surface border border-border/60 text-[12px] text-text-secondary whitespace-pre-line max-h-56 overflow-y-auto">
                  {expandedBody[em.id]}
                </div>
              )}

              {aiNotes[em.id] && (
                <div className="summary-item-rise p-3 rounded-xl bg-medusa-primary/12 border border-medusa-primary/35 flex items-start gap-2.5">
                  <MascotAvatar id="gemini" size={34} />
                  <div className="text-[12px] text-text-primary whitespace-pre-line">{aiNotes[em.id]}</div>
                </div>
              )}

              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                <button
                  type="button"
                  disabled={busyId === em.id}
                  onClick={() => handleAction(em, 'ler')}
                  className="btn-interactive px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[11.5px] font-medium text-text-primary"
                >
                  Ler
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
                  onClick={() => handleAction(em, 'analisar_ia')}
                  className="btn-interactive px-2.5 py-1 rounded-lg bg-medusa-primary/20 border border-medusa-primary/45 text-[11.5px] font-semibold text-text-primary"
                >
                  {busyId === em.id ? 'Analisando...' : 'Coruja analisar'}
                </button>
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
                  className="btn-interactive px-2.5 py-1 rounded-lg bg-medusa-alert/15 border border-medusa-alert/35 text-[11.5px] font-medium text-medusa-alert"
                >
                  Excluir
                </button>
                <button
                  type="button"
                  onClick={() => handleAction(em, 'ignorar')}
                  className="btn-interactive px-2.5 py-1 rounded-lg text-[11.5px] text-text-muted hover:text-text-primary"
                >
                  Ignorar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
