'use client';
import { useShell } from '@/context/ShellContext';
import { useSystemReducedMotion } from '@/lib/useSystemReducedMotion';
import { useMedusaChat } from '@/context/MedusaChatContext';
import { m } from 'framer-motion';
import { domainTides, motionSpring } from '@/lib/medusaMotion';
import { playFeedback } from '@/lib/audioFeedback';

const shortcuts = [
  ['hoje', 'home', 'Hoje'], ['agenda', 'calendar_month', 'Agenda'],
  ['educacao', 'school', 'Estudo'], ['financas', 'wallet', 'Finanças'],
] as const;

export function MobileDock() {
  const { setActiveRoute, activeRoute, mode, isDrawerOpen, isContextOpen, isCommandOpen } = useShell();
  const reduced = useSystemReducedMotion();
  const { openChat, isChatOpen, hasUnread, loading } = useMedusaChat();
  if (mode === 'foco' || isDrawerOpen || isContextOpen || isChatOpen || isCommandOpen) return null;
  return <nav aria-label="Atalhos" className="fixed md:hidden bottom-0 inset-x-0 z-30 grid grid-cols-5 border-t border-border bg-surface/95 backdrop-blur-lg pt-1 pb-[max(6px,env(safe-area-inset-bottom))]">
    {shortcuts.map(([id,icon,label])=>
      <button key={id} type="button" data-tide={domainTides[id]} aria-current={id === activeRoute ? 'page' : undefined}
        onClick={()=>{playFeedback('navigation');setActiveRoute(id);window.scrollTo(0,0);}}
        className="flex min-h-11 flex-col items-center gap-1 text-[11px] py-1 font-medium">
        <span className="motion-nav-item relative isolate rounded-full px-3 py-1" aria-hidden="true">
          {id === activeRoute && <m.span layoutId={reduced ? undefined : 'mobile-nav-selection'} transition={motionSpring.precise} className="motion-selection" />}
          <span className="material-symbols-outlined text-[20px] text-text-primary">{icon}</span>
        </span>
        {label}
      </button>)}
    <button type="button" onClick={()=>openChat()} aria-label="Abrir Medusa IA" className="flex flex-col items-center gap-1 py-1 text-[11px]">
      <span className="material-symbols-outlined text-[20px] py-1 px-3 rounded-full bg-[#c6b7f5]/40" aria-hidden>auto_awesome</span>
      {loading?'Pensando…': hasUnread?'Resposta':'Medusa IA'}
    </button>
  </nav>;
}
