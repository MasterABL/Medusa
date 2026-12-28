'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ContextPanelSection } from '@/components/shell/ContextPanelSection';
import { ProvenanceBadge } from '@/components/ui/ProvenanceBadge';
import { useEmailWorkspace } from '@/lib/useEmailWorkspace';
import { usePersonalOS } from '@/context/PersonalOSContext';
import { useDemoMode } from '@/lib/dataMode';
import { playFeedback } from '@/lib/audioFeedback';
import {
  getLatestEmailSyncSnapshot,
  subscribeEmailSyncSnapshot,
  type EmailSyncSummarySnapshot,
} from '@/lib/email/triageRules';

interface EmailContextPanelProps {
  onOpenImport?: () => void;
  onSelectSubView?: (view: 'triagem' | 'radar' | 'workspace' | 'auditoria') => void;
}

export function EmailContextPanel({ onOpenImport, onSelectSubView }: EmailContextPanelProps) {
  const { inbox, providers, proposals } = useEmailWorkspace();
  const { os, version } = usePersonalOS();
  const demo = useDemoMode();
  const [liveSync, setLiveSync] = useState<EmailSyncSummarySnapshot>(() => getLatestEmailSyncSnapshot());

  useEffect(() => {
    setLiveSync(getLatestEmailSyncSnapshot());
    return subscribeEmailSyncSnapshot(setLiveSync);
  }, []);

  const hasLiveSnapshot = liveSync.status === 'connected';
  const counts = useMemo(() => {
    if (hasLiveSnapshot) {
      return {
        total: liveSync.total,
        urgent: liveSync.countsByBucket.urgente,
        actions: liveSync.countsByBucket.acao,
        invoices: liveSync.countsByBucket.notas_fiscais,
        archive: liveSync.countsByBucket.arquivar,
      };
    }
    if (inbox.status !== 'ready') {
      return { total: null, urgent: null, actions: null, invoices: null, archive: null };
    }
    return {
      total: inbox.data.counts.todos ?? 0,
      urgent: inbox.data.counts.com_prazo ?? 0,
      actions: inbox.data.counts.preciso_agir ?? 0,
      invoices: 0,
      archive: Math.max(0, (inbox.data.counts.todos ?? 0) - (inbox.data.counts.preciso_agir ?? 0)),
    };
  }, [hasLiveSnapshot, inbox, liveSync]);

  const gmailStatusMeta =
    liveSync.status === 'connected'
      ? { label: 'CONECTADO', subtitle: liveSync.sourceLabel || 'Sincronizado na nuvem', tone: 'text-[#2E7D6A] dark:text-[#94DFC8]', dot: 'bg-[#2E7D6A] dark:bg-[#94DFC8]' }
      : liveSync.status === 'loading'
        ? { label: 'CARREGANDO', subtitle: 'Consultando Gmail...', tone: 'text-text-muted', dot: 'bg-amber-400' }
        : liveSync.status === 'unavailable'
          ? { label: 'INDISPONÍVEL', subtitle: 'Falha temporária na sincronização', tone: 'text-[#B95C68] dark:text-[#F0A8B0]', dot: 'bg-[#F0A8B0]' }
          : liveSync.status === 'disconnected'
            ? { label: 'DESCONECTADO', subtitle: 'Conecte o Google em Configurações', tone: 'text-text-muted', dot: 'bg-border-strong' }
            : { label: 'SEM LEITURA', subtitle: 'Aguardando sincronização', tone: 'text-text-muted', dot: 'bg-border-strong' };

  const upcomingImpacts = useMemo(() => {
    if (inbox.status !== 'ready') return [];
    return inbox.data.rows
      .flatMap((r) =>
        r.analyses.flatMap((a) =>
          a.candidates
            .filter((c) => c.status === 'proposed')
            .map((c) => ({
              threadId: r.thread.threadId,
              subject: r.thread.subject,
              kind: c.kind,
              label: 'title' in c ? c.title : c.kind,
              confidence: c.confidence,
              evidence: c.evidence[0]?.excerpt ?? '',
            }))
        )
      )
      .slice(0, 4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inbox, os, version]);

  return (
    <div className="flex flex-col gap-5 text-text-primary">
      {/* 1. STATUS DE INTEGRAÇÃO & PROVEDORES (ESTADO HONESTO) */}
      <ContextPanelSection
        label="Contas de E-mail"
        rightSlot={
          <span className={`text-[10px] font-mono font-semibold ${gmailStatusMeta.tone}`}>
            {gmailStatusMeta.subtitle}
          </span>
        }
      >
        <div className="flex flex-col gap-2 text-[11px]">
          <div className="flex flex-col gap-1.5">
            {/* Gmail sincronizado (estado real: desconhecido / carregando / conectado / desconectado / indisponível) */}
            <div className="flex items-center justify-between p-2 rounded-xl bg-surface-secondary/70 border border-border/60">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${gmailStatusMeta.dot}`} />
                <span className="font-semibold text-text-primary text-[12px]">Gmail principal</span>
              </div>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-surface border border-border/60 ${gmailStatusMeta.tone}`}>
                {gmailStatusMeta.label}
              </span>
            </div>

            {/* Provedor Local */}
            <div className="flex items-center justify-between p-2 rounded-xl bg-surface-secondary/70 border border-border/60">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#2E7D6A] dark:bg-[#94DFC8]" />
                <span className="font-semibold text-text-primary text-[12px]">Importação manual</span>
              </div>
              <span className="text-[10px] font-mono font-bold text-[#2E7D6A] dark:text-[#94DFC8] px-2 py-0.5 rounded bg-[#94DFC8]/18 border border-[#2E7D6A]/25 dark:border-[#94DFC8]/35">
                ATIVO
              </span>
            </div>
          </div>
        </div>
      </ContextPanelSection>

      {/* 2. RESUMO DA CAIXA (mesma fonte da lista sincronizada) */}
      <ContextPanelSection
        label="Resumo da caixa"
        rightSlot={
          <span className="text-[10px] font-mono text-text-secondary font-semibold tabular-nums">
            {counts.total === null
              ? 'sem leitura'
              : `${counts.total} ${counts.total === 1 ? 'mensagem' : 'mensagens'}`}
          </span>
        }
      >
        <div className="grid grid-cols-2 gap-2 text-center pt-0.5">
          <div className="p-2.5 rounded-xl bg-surface-secondary/60 border border-border/60">
            <span className="text-[10px] font-mono uppercase text-text-muted block">Urgente</span>
            <span className="text-base font-bold font-mono text-[#B95C68] dark:text-[#F0A8B0] tabular-nums">
              {counts.urgent ?? '—'}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-surface-secondary/60 border border-border/60">
            <span className="text-[10px] font-mono uppercase text-text-muted block">Precisa Agir</span>
            <span className="text-base font-bold font-mono text-[#2E7D6A] dark:text-[#94DFC8] tabular-nums">
              {counts.actions ?? '—'}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-surface-secondary/60 border border-border/60">
            <span className="text-[10px] font-mono uppercase text-text-muted block">Notas Fiscais</span>
            <span className="text-base font-bold font-mono text-text-primary tabular-nums">
              {counts.invoices ?? '—'}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-surface-secondary/60 border border-border/60">
            <span className="text-[10px] font-mono uppercase text-text-muted block">Arquivar</span>
            <span className="text-base font-bold font-mono text-text-primary tabular-nums">
              {counts.archive ?? '—'}
            </span>
          </div>
        </div>
      </ContextPanelSection>

      {/* 3. PROPOSTAS & GUARDIAN */}
      <ContextPanelSection
        label="Propostas Guardian"
        rightSlot={
          <span className="text-[11px] font-mono font-bold text-[#2E7D6A] dark:text-[#94DFC8] tabular-nums">
            {proposals.length > 0 ? `${proposals.length} aguardando` : '0 pendentes'}
          </span>
        }
      >
        <div className="flex flex-col gap-2">
          {proposals.length === 0 ? (
            <p className="text-[11px] text-text-muted leading-relaxed">
              Nenhuma ação aguardando autorização no Guardian. Todas as transformações foram resolvidas ou arquivadas.
            </p>
          ) : (
            <div className="space-y-2">
              {proposals.slice(0, 3).map((p) => (
                <div
                  key={p.actionId}
                  className="p-2.5 rounded-xl bg-[#FAFDF5] dark:bg-surface-secondary border border-[#D0EAA3] dark:border-border text-[11px] space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded bg-[#D0EAA3] text-[#1C2420] font-bold">
                      {p.view?.autonomy ?? 'L2'}
                    </span>
                    <span className="text-[10px] font-mono text-text-muted">
                      {p.view?.state === 'aguardando_aprovacao' ? 'Aguardando Aprovação' : p.view?.stateLabel || p.view?.state}
                    </span>
                  </div>
                  <h5 className="font-semibold text-text-primary text-[12px] truncate">
                    {p.view?.intent}
                  </h5>
                  <p className="text-[10px] text-text-secondary line-clamp-1">
                    {p.view?.reason || p.view?.intent}
                  </p>
                </div>
              ))}
              {onSelectSubView && (
                <button
                  type="button"
                  onClick={() => {
                    playFeedback('press');
                    onSelectSubView('workspace');
                  }}
                  className="w-full text-center text-[11px] font-medium text-[#2E7D6A] dark:text-[#94DFC8] hover:underline pt-1"
                >
                  Ver ações pendentes →
                </button>
              )}
            </div>
          )}
        </div>
      </ContextPanelSection>

      {/* 4. ATALHOS DE E-MAIL */}
      <ContextPanelSection label="Atalhos de E-mail" noBorder>
        <div className="flex flex-col gap-2 pt-1">
          {onOpenImport && (
            <button
              type="button"
              onClick={() => {
                playFeedback('press');
                onOpenImport();
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-medusa-primary text-[#14221E] font-semibold text-[12px] flex items-center justify-center gap-1.5 shadow-subtle hover:opacity-90 active:scale-[0.98] transition-all"
            >
              <span className="material-symbols-outlined text-[16px]">content_paste</span>
              <span>Colar / Importar E-mail</span>
            </button>
          )}

          <div className="flex items-center justify-between px-1 pt-1 text-[11px] text-text-muted">
            <span>Modo de demonstração:</span>
            <span className="font-mono font-semibold text-text-secondary">
              {demo ? 'Ativo' : 'Desativado'}
            </span>
          </div>
        </div>
      </ContextPanelSection>
    </div>
  );
}
