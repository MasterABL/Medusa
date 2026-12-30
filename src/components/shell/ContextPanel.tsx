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
  const { geometry, isContextOpen, setContextOpen, breakpoint } = useShell();
  const { isChatOpen, closeChat } = useMedusaChat();
  const sheetRef = React.useRef<HTMLElement>(null);
  const [customWidth, setCustomWidth] = React.useState<number | null>(null);
  const draggingRef = React.useRef(false);
  const mobileVisible = isContextOpen || isChatOpen;

  React.useEffect(() => {
    if (sheetRef.current) sheetRef.current.inert = !mobileVisible;
  }, [mobileVisible, breakpoint]);

  React.useEffect(() => {
    try {
      const saved = Number(localStorage.getItem('medusa-context-panel-width'));
      if (Number.isFinite(saved) && saved >= 300 && saved <= 640) {
        setCustomWidth(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  if (breakpoint === 'mobile') {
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
          ref={sheetRef}
          aria-label="Painel de Contexto Regional"
          aria-hidden={!mobileVisible}
          className={`fixed left-0 right-0 bottom-0 z-50 bg-surface rounded-t-2xl shadow-island max-h-[85vh] flex flex-col pt-2 pb-6 panel-transition border-t border-border/70 ${
            mobileVisible ? 'translate-y-0' : 'translate-y-full pointer-events-none invisible'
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

  // T2 Canônico: o painel direito usa geometry.contextWidth (redimensionável e persistente)
  // e também abre a Medusa IA única durante o Modo Foco sem perder a conversa ao recolher.
  const isOpen = geometry.isContextVisible || isChatOpen;

  const handleResizeStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    draggingRef.current = true;
    const onMove = (ev: PointerEvent) => {
      if (!draggingRef.current) return;
      const next = Math.min(640, Math.max(300, Math.round(window.innerWidth - ev.clientX)));
      setCustomWidth(next);
    };
    const onUp = () => {
      draggingRef.current = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setCustomWidth((cur) => {
        if (cur !== null) {
          try {
            localStorage.setItem('medusa-context-panel-width', String(cur));
          } catch {
            // ignore
          }
        }
        return cur;
      });
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const baseWidth = geometry.contextWidth > 0 ? geometry.contextWidth : 360;
  const panelWidth = customWidth ?? baseWidth;

  return (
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
      {isOpen && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Redimensionar painel"
          title="Arraste para redimensionar o painel"
          onPointerDown={handleResizeStart}
          className="absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-[#94DFC8]/60 transition-colors z-40"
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
