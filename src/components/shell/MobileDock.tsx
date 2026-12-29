'use client';

import type { CSSProperties } from 'react';
import { useShell } from '@/context/ShellContext';
import { useMedusaChat } from '@/context/MedusaChatContext';
import { playFeedback } from '@/lib/audioFeedback';
import { domainTides } from '@/lib/medusaMotion';

const shortcuts = [
  ['hoje', 'home', 'Hoje'], ['agenda', 'calendar_month', 'Agenda'],
  ['educacao', 'school', 'Estudo'], ['financas', 'wallet', 'Finanças'],
] as const;

export function MobileDock() {
  const { setActiveRoute, activeRoute, mode, isDrawerOpen, isContextOpen, isCommandOpen } = useShell();
  const { openChat, isChatOpen, hasUnread, loading } = useMedusaChat();
  if (mode === 'foco' || isDrawerOpen || isContextOpen || isChatOpen || isCommandOpen) return null;
  const selected = shortcuts.findIndex(([id]) => id === activeRoute);

  return (
    <nav aria-label="Atalhos" className="orbita-dock fixed md:hidden bottom-0 inset-x-0 z-30 grid grid-cols-5 border-t border-border bg-surface/95 pt-1 pb-[max(6px,env(safe-area-inset-bottom))]">
      <span
        aria-hidden="true"
        className="motion-dock-indicator"
        data-visible={selected >= 0}
        data-tide={domainTides[activeRoute]}
        style={{ '--dock-index': Math.max(0, selected) } as CSSProperties}
      ><span /></span>
      {shortcuts.map(([id, icon, label]) => (
        <button
          key={id}
          type="button"
          aria-current={id === activeRoute ? 'page' : undefined}
          onClick={() => { playFeedback('navigation'); setActiveRoute(id); window.scrollTo(0, 0); }}
          className="relative flex min-h-11 flex-col items-center gap-1 py-1 text-[11px] font-medium"
        >
          <span aria-hidden="true" className="material-symbols-outlined px-3 py-1 text-[20px] text-text-primary">{icon}</span>
          {label}
        </button>
      ))}
      <button type="button" onClick={() => openChat()} aria-label="Abrir Medusa IA" className="relative flex min-h-11 flex-col items-center gap-1 py-1 text-[11px]">
        <span className="material-symbols-outlined rounded-full bg-[#c6b7f5]/40 px-3 py-1 text-[20px]" aria-hidden="true">forum</span>
        {loading ? 'Pensando…' : hasUnread ? 'Resposta' : 'Medusa IA'}
      </button>
    </nav>
  );
}
