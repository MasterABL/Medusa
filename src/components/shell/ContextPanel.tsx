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
              <span className="text-[10px] font-mono font-medium uppercase tracking-widest text-text-muted">
                Painel
              </span>
            </div>
            <div className="flex items-center gap-1.5">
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
  const { geometry, isContextOpen, setContextOpen, breakpoint, panelMaxWidth, setPanelWidth } = useShell();
  const { isChatOpen, closeChat } = useMedusaChat();
  const sheetRef = React.useRef<HTMLDialogElement>(null);
  const panelRef = React.useRef<HTMLElement>(null);
  const draggingRef = React.useRef(false);
  const mobileVisible = isContextOpen || isChatOpen;

  React.useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    if (mobileVisible && !sheet.open) sheet.showModal();
    if (!mobileVisible && sheet.open) sheet.close();
    return () => { if (sheet.open) sheet.close(); };
  }, [mobileVisible, breakpoint]);

  const desktopOpen = geometry.isContextVisible || isChatOpen;
  React.useEffect(() => {
    if (panelRef.current) panelRef.current.inert = !desktopOpen;
  }, [desktopOpen, breakpoint]);

  if (breakpoint === 'mobile') {
    return (
        <dialog
          id="context-panel-mobile-sheet"
          ref={sheetRef}
          aria-label="Painel de Contexto Regional"
          onCancel={(event) => { event.preventDefault(); closeChat(); setContextOpen(false); }}
          onClick={(event) => {
            if (event.target === event.currentTarget) { closeChat(); setContextOpen(false); }
          }}
          className="fixed inset-x-0 top-auto bottom-0 m-0 w-full max-w-none bg-surface text-text-primary rounded-t-2xl shadow-island max-h-[85vh] pt-2 pb-6 border-0 border-t border-border/70 backdrop:bg-black/40 backdrop:backdrop-blur-sm"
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
        </dialog>
    );
  }

  // T2 Canônico: o painel direito usa geometry.contextWidth (redimensionável e persistente)
  // e também abre a Medusa IA única durante o Modo Foco sem perder a conversa ao recolher.
  const isOpen = desktopOpen;

  const handleResizeStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const panelWidth = geometry.contextWidth;

  return (
    <aside
      id="context-panel"
      ref={panelRef}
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
      {isOpen && breakpoint === 'desktop' && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Redimensionar painel"
          aria-valuemin={280}
          aria-valuemax={panelMaxWidth}
          aria-valuenow={panelWidth}
          tabIndex={0}
          title="Arraste para redimensionar o painel"
          onPointerDown={handleResizeStart}
          onPointerMove={(e) => {
            if (draggingRef.current) setPanelWidth(Math.min(panelMaxWidth, Math.max(280, window.innerWidth - e.clientX)));
          }}
          onPointerUp={() => { draggingRef.current = false; }}
          onLostPointerCapture={() => { draggingRef.current = false; }}
          onKeyDown={(e) => {
            const next = e.key === 'ArrowLeft' ? panelWidth + 20
              : e.key === 'ArrowRight' ? panelWidth - 20
              : e.key === 'Home' ? 280
              : e.key === 'End' ? panelMaxWidth : null;
            if (next !== null) {
              e.preventDefault();
              setPanelWidth(Math.min(panelMaxWidth, Math.max(280, next)));
            }
          }}
          className="absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize touch-none hover:bg-[#94DFC8]/60 focus-visible:bg-[#94DFC8] transition-colors z-40"
        />
      )}
      <ContextPanelBody
        onRequestClose={() => {
          closeChat();
          setContextOpen(false);
        }}
        closeIcon="chevron_right"
      />
    </aside>
  );
}
