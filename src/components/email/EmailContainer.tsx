'use client';

import React, { useState, useEffect } from 'react';
import { useEmailWorkspace } from '@/lib/useEmailWorkspace';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { EmailTriageView } from './EmailTriageView';
import { EmailRadarView } from './EmailRadarView';
import { EmailWorkspaceView } from './EmailWorkspaceView';
import { EmailAuditView } from './EmailAuditView';
import { EmailImportModal } from './EmailImportModal';
import { GmailLiveRadarPanel } from './GmailLiveRadarPanel';
import type { EmailFilterId } from '@/domains/email/selectors';

export type EmailSubView = 'gmail_vivo' | 'triagem' | 'radar' | 'workspace' | 'auditoria';

export function EmailContainer() {
  const {
    ready,
    filter,
    setFilter,
    inbox,
    proposals,
    importLocal,
    lastImport,
    approve,
    reject,
  } = useEmailWorkspace();

  const { triggerIslandNotification, setActiveRoute } = useShell();

  // Gmail ao vivo como padrão — funciona imediatamente mesmo sem e-mails colados localmente!
  const [subView, setSubView] = useState<EmailSubView>('gmail_vivo');
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [isImportModalOpen, setImportModalOpen] = useState(false);

  useEffect(() => {
    if (inbox.status === 'ready' && inbox.data.rows.length > 0 && !selectedThreadId) {
      setSelectedThreadId(inbox.data.rows[0].thread.threadId);
    }
  }, [inbox, selectedThreadId]);

  const handleOpenWorkspace = (threadId: string) => {
    setSelectedThreadId(threadId);
    setSubView('workspace');
  };

  const handleImport = (content: string) => {
    const result = importLocal(content);
    if (result) {
      setImportModalOpen(false);
      setSubView('triagem');
      triggerIslandNotification({
        title: result.duplicate ? 'E-mail já registrado' : 'E-mail importado',
        tag: 'E-MAIL',
        description: result.duplicate
          ? 'Conteúdo idêntico identificado.'
          : `${result.proposals} ação(ões) sugerida(s).`,
        badge: 'OK',
        state: 'active',
        durationMs: 4500,
      });
    }
  };

  const handleApprove = (actionId: string) => {
    approve(actionId);
    playFeedback('success');
  };

  const handleReject = (actionId: string) => {
    reject(actionId);
    playFeedback('close');
  };

  const currentThread =
    inbox.status === 'ready'
      ? inbox.data.rows.find((r) => r.thread.threadId === selectedThreadId)?.thread ??
        inbox.data.rows[0]?.thread ??
        null
      : null;

  const currentAnalyses =
    inbox.status === 'ready' && currentThread
      ? inbox.data.rows.find((r) => r.thread.threadId === currentThread.threadId)?.analyses ?? []
      : [];

  const allThreads =
    inbox.status === 'ready' ? inbox.data.rows.map((r) => r.thread) : [];

  const tabs: Array<{ id: EmailSubView; label: string; icon: string }> = [
    { id: 'gmail_vivo', label: 'Gmail', icon: 'mark_email_unread' },
    { id: 'triagem', label: 'Triagem', icon: 'flash_on' },
    { id: 'radar', label: 'Radar', icon: 'radar' },
    { id: 'workspace', label: 'Ações', icon: 'splitscreen' },
    { id: 'auditoria', label: 'Histórico', icon: 'fact_check' },
  ];

  const renderLocalEmptyNotice = () => (
    <section className="p-8 text-center rounded-2xl bg-surface border border-border/60 flex flex-col items-center justify-center gap-3">
      <div className="w-11 h-11 rounded-full bg-surface-secondary flex items-center justify-center text-text-muted">
        <span className="material-symbols-outlined text-[24px]">inbox</span>
      </div>
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-text-primary">
          Nenhuma mensagem colada localmente
        </h3>
        <p className="text-xs text-text-secondary max-w-sm mx-auto">
          Use a aba Gmail para ler e agir na sua caixa real, ou importe um texto de e-mail para extrair tarefas.
        </p>
      </div>
      <div className="flex items-center gap-2 flex-wrap justify-center">
        <button
          type="button"
          onClick={() => setSubView('gmail_vivo')}
          className="px-4 py-2 rounded-xl bg-medusa-primary text-[#1C2420] font-semibold text-xs shadow-subtle"
        >
          Ir para Gmail
        </button>
        <button
          type="button"
          onClick={() => {
            playFeedback('open');
            setImportModalOpen(true);
          }}
          className="px-4 py-2 rounded-xl bg-surface-secondary border border-border/70 text-text-primary font-medium text-xs"
        >
          Importar e-mail
        </button>
      </div>
    </section>
  );

  return (
    <main
      id="email-main"
      className="w-full pb-20 px-4 sm:px-8 max-w-[1360px] mx-auto flex flex-col gap-6 pt-6 flex-1 min-w-0"
    >
      {/* Cabeçalho limpo sem textos técnicos + abas funcionais que não estouram em 720px/390px */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/60 pb-4">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
          E-mail
        </h1>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 p-1 rounded-2xl bg-surface border border-border/70 shadow-subtle flex-wrap">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playFeedback('toggle');
                  setSubView(tab.id);
                }}
                className={`px-3 py-1.5 rounded-xl text-[12px] font-medium transition-colors duration-75 flex items-center gap-1.5 whitespace-nowrap ${
                  subView === tab.id
                    ? 'bg-surface-elevated text-text-primary font-semibold shadow-subtle border border-border/60'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]">{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              playFeedback('open');
              setImportModalOpen(true);
            }}
            className="px-3.5 py-2 rounded-2xl bg-medusa-primary text-[#1C2420] font-semibold text-xs shadow-subtle hover:opacity-90 flex items-center gap-1.5 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]">content_paste</span>
            <span>Importar</span>
          </button>
        </div>
      </header>

      {/* Conteúdo REAL da sub-aba clicada — sempre responde ao clique! */}
      {subView === 'gmail_vivo' && <GmailLiveRadarPanel />}

      {subView !== 'gmail_vivo' && (
        <>
          {!ready || inbox.status === 'loading' ? (
            <section className="p-10 text-center rounded-2xl bg-surface border border-border/60 flex flex-col items-center justify-center gap-3">
              <span className="w-5 h-5 rounded-full border-2 border-medusa-primary border-t-transparent animate-spin" />
              <p className="text-xs text-text-secondary">Carregando mensagens...</p>
            </section>
          ) : inbox.status === 'ready' ? (
            <>
              {subView === 'triagem' && (
                <EmailTriageView
                  inbox={inbox.data}
                  activeFilter={filter}
                  onSelectFilter={(f: EmailFilterId) => setFilter(f)}
                  selectedThreadId={selectedThreadId}
                  onSelectThread={(id: string) => setSelectedThreadId(id)}
                  onOpenWorkspace={handleOpenWorkspace}
                  onApproveProposal={handleApprove}
                  proposals={proposals}
                />
              )}

              {subView === 'radar' && (
                <EmailRadarView
                  inbox={inbox.data}
                  onOpenWorkspace={handleOpenWorkspace}
                  onApproveProposal={handleApprove}
                  proposals={proposals}
                />
              )}

              {subView === 'workspace' && (
                <EmailWorkspaceView
                  thread={currentThread}
                  allThreads={allThreads}
                  onSelectThread={(id: string) => setSelectedThreadId(id)}
                  analyses={currentAnalyses}
                  proposals={proposals}
                  onApprove={handleApprove}
                  onReject={handleReject}
                  onNavigateToRoute={(route: string) => setActiveRoute(route)}
                />
              )}

              {subView === 'auditoria' && (
                <EmailAuditView
                  inbox={inbox.data}
                  onOpenWorkspace={handleOpenWorkspace}
                />
              )}
            </>
          ) : (
            renderLocalEmptyNotice()
          )}
        </>
      )}

      <EmailImportModal
        isOpen={isImportModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImport={handleImport}
        lastImportStatus={lastImport}
      />
    </main>
  );
}
