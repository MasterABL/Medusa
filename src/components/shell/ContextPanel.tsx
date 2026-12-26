'use client';

import React from 'react';
import { useShell } from '@/context/ShellContext';
import { useAgenda } from '@/context/AgendaContext';
import { useMedusaChat } from '@/context/MedusaChatContext';
import { AgendaContextSummary } from '@/components/agenda/AgendaContextSummary';
import { TrackContextPanel } from '@/components/education/TrackContextPanel';
import { TodayContextPanel } from '@/components/hoje/TodayContextPanel';
import { FinanceContextPanel } from '@/components/financas/FinanceContextPanel';
import { BodyContextPanel } from '@/components/corpo/BodyContextPanel';
import { GuardianContextPanel } from '@/components/guardian/GuardianContextPanel';
import { SpiritualContextPanel } from '@/components/espiritual/SpiritualContextPanel';
import { EmailContextPanel } from '@/components/email/EmailContextPanel';
import { DockedAIChatPanel } from '@/components/conselho/DockedAIChatPanel';

function ContextPanelBody({
  onRequestClose,
  closeIcon,
}: {
  onRequestClose: () => void;
  closeIcon: string;
}) {
  const { activeRoute } = useShell();
  const agenda = useAgenda();
  const { isChatOpen, openChat, closeChat, loading, hasUnread } = useMedusaChat();

  if (isChatOpen) {
    return (
      <div className="px-4 h-full">
        <DockedAIChatPanel
          onBackToPanel={closeChat}
          onClosePanel={() => {
            closeChat();
            onRequestClose();
          }}
        />
      </div>
    );
  }

  return (
    <div className="px-6 flex flex-col space-y-6">
      {activeRoute === 'agenda' ? (
        <AgendaContextSummary
          currentDate={agenda.currentDate}
          items={agenda.items}
          onGoToToday={agenda.goToToday}
        />
      ) : (
        <>
          <div className="flex items-center justify-between pb-3 border-b border-border/60">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-medusa-primary living-pulse" />
              <span className="text-[10px] font-mono font-medium uppercase tracking-widest text-text-muted">
                Painel
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => openChat()}
                className="relative px-2.5 py-1 rounded-lg bg-medusa-primary/15 border border-medusa-primary/40 text-[10.5px] font-semibold text-text-primary hover:bg-medusa-primary/25 transition-colors flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[14px] text-medusa-primary">auto_awesome</span>
                <span>{loading ? 'Respondendo...' : 'Medusa IA'}</span>
                {(hasUnread || loading) && (
                  <span className="w-2 h-2 rounded-full bg-medusa-primary animate-pulse" />
                )}
              </button>
              <button
                type="button"
                id="btn-close-context"
                onClick={onRequestClose}
                title="Recolher Painel"
                aria-label="Recolher Painel"
                className="btn-interactive p-1 rounded-full text-text-muted hover:text-text-primary hover:bg-surface-secondary focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
              >
                <span className="material-symbols-outlined text-[16px]">{closeIcon}</span>
              </button>
            </div>
          </div>

          {activeRoute === 'educacao' ? (
            <TrackContextPanel />
          ) : activeRoute === 'hoje' ? (
            <TodayContextPanel />
          ) : activeRoute === 'financas' ? (
            <FinanceContextPanel />
          ) : activeRoute === 'corpo' ? (
            <BodyContextPanel />
          ) : activeRoute === 'guardian' ? (
            <GuardianContextPanel />
          ) : activeRoute === 'espiritual' ? (
            <SpiritualContextPanel />
          ) : activeRoute === 'email' ? (
            <EmailContextPanel />
          ) : activeRoute === 'progresso' ? (
            <div className="space-y-3 text-[12px] text-text-secondary">
              <p className="font-medium text-text-primary">Resumo de consistência</p>
              <p className="leading-relaxed">
                Os números de hidratação, educação e faturas nesta tela vêm direto do banco em tempo real.
              </p>
            </div>
          ) : (
            <TodayContextPanel />
          )}
        </>
      )}
    </div>
  );
}

export function ContextPanel() {
  const { geometry, isContextOpen, setContextOpen, breakpoint } = useShell();
  const { isChatOpen, closeChat } = useMedusaChat();

  if (breakpoint === 'mobile') {
    const mobileVisible = isContextOpen || isChatOpen;
    return (
      <>
        <div
          id="context-sheet-backdrop"
          aria-hidden="true"
          onClick={() => {
            closeChat();
            setContextOpen(false);
          }}
          className={`fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity duration-200 ${
            mobileVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        />

        <aside
          id="context-panel-mobile-sheet"
          aria-label="Painel de Contexto Regional"
          aria-hidden={!mobileVisible}
          className={`fixed left-0 right-0 bottom-0 z-50 bg-surface rounded-t-2xl shadow-island max-h-[85vh] flex flex-col pt-2 pb-6 panel-transition border-t border-border/70 ${
            mobileVisible ? 'translate-y-0' : 'translate-y-full pointer-events-none'
          }`}
        >
          <div className="flex justify-center pb-3 flex-shrink-0">
            <div className="w-10 h-1.5 rounded-full bg-border/80" />
          </div>
          <div className="overflow-y-auto">
            <ContextPanelBody
              onRequestClose={() => {
                closeChat();
                setContextOpen(false);
              }}
              closeIcon="close"
            />
          </div>
        </aside>
      </>
    );
  }

  // T2 Canônico: o painel direito SEMPRE usa exatamente geometry.contextWidth (mesma largura
  // reservada em mainPaddingStyle.paddingRight e headerStyle.right — zero sobreposição em todas as guias).
  const isOpen = geometry.isContextVisible;
  const panelWidth = geometry.contextWidth;

  return (
    <>
      <aside
        id="context-panel"
        aria-label="Painel de Contexto Regional"
        aria-hidden={!isOpen}
        style={{
          width: `${panelWidth}px`,
          pointerEvents: isOpen ? 'auto' : 'none',
        }}
        className={`fixed right-0 top-0 h-full bg-surface z-30 shadow-sm flex flex-col pt-16 pb-6 overflow-y-auto panel-transition ${
          isOpen
            ? 'translate-x-0 border-l border-border opacity-100'
            : 'translate-x-full border-l-0 border-transparent opacity-0'
        }`}
      >
        <ContextPanelBody
          onRequestClose={() => {
            closeChat();
            setContextOpen(false);
          }}
          closeIcon="chevron_right"
        />
      </aside>

      {geometry.isContextAvailable && !isOpen && (
        <button
          type="button"
          id="btn-reopen-context"
          onClick={() => setContextOpen(true)}
          title="Reabrir Painel de Contexto"
          aria-label="Reabrir Painel de Contexto"
          className="btn-interactive fixed right-4 bottom-6 z-30 bg-surface border border-border p-2.5 rounded-full shadow-lg text-text-secondary hover:text-text-primary flex items-center justify-center focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
        >
          <span className="material-symbols-outlined text-[20px]">dock_to_left</span>
        </button>
      )}
    </>
  );
}
