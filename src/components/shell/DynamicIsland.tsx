'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useShell } from '@/context/ShellContext';
import { useFinance } from '@/context/FinanceContext';
import { useAgenda } from '@/context/AgendaContext';
import { usePersonalOS } from '@/context/PersonalOSContext';
import { ISLAND_FIXTURES } from '@/fixtures/islandFixtures';
import { routeIslandDefault } from '@/lib/islandDefaults';
import { domainTides } from '@/lib/medusaMotion';
import { playFeedback } from '@/lib/audioFeedback';
import { mascotVoiceEngine } from '@/lib/mascotVoiceEngine';
import { IslandWaveform } from '@/components/motion/IslandWaveform';
import { IslandSurface, type IslandTone, type IslandView } from '@/components/motion/IslandSurface';

function watchConnection(notify: () => void) {
  window.addEventListener('online', notify);
  window.addEventListener('offline', notify);
  return () => {
    window.removeEventListener('online', notify);
    window.removeEventListener('offline', notify);
  };
}

const isOnline = () => navigator.onLine;
const serverOnline = () => true;
const watchPlayback = (notify: () => void) => mascotVoiceEngine.subscribe(notify);
const isPlaying = () => mascotVoiceEngine.getSnapshot().isPlaying;
const serverNotPlaying = () => false;
const tones: Partial<Record<keyof typeof ISLAND_FIXTURES, IslandTone>> = {
  idle: 'rest', active: 'context', collapsed: 'rest', focus: 'focus',
  success: 'success', attention: 'attention', error: 'error',
};

export function DynamicIsland({ mobile = false }: { mobile?: boolean }) {
  const {
    islandState, islandNotification, islandActivity, isVoiceActive,
    setVoiceActive, setIslandState, isQuiet, activeRoute, breakpoint,
  } = useShell();
  const { os, syncState } = usePersonalOS();
  const finance = useFinance();
  const { items: agendaItems } = useAgenda();
  const online = useSyncExternalStore(watchConnection, isOnline, serverOnline);
  const playing = useSyncExternalStore(watchPlayback, isPlaying, serverNotPlaying);

  const event = islandNotification ?? islandActivity;
  const state = event?.state ?? islandState;
  const fixture = ISLAND_FIXTURES[state];
  const contextual = routeIslandDefault(ISLAND_FIXTURES.active, activeRoute, os, {
    finance: {
      bundle: finance.bundle, equation: finance.equation, cashflow: finance.cashflow,
      radar: finance.radar, loading: finance.loading, selectedMonth: finance.selectedMonth,
      onOpenCards: () => finance.setActiveTab('cartoes'),
      onOpenFlow: () => finance.setActiveTab('visao'),
    },
    agendaItems,
  });

  const view: IslandView = {
    title: event?.title || event?.tag || (tones[state] === 'focus' ? 'Modo foco' : contextual.tag),
    detail: event ? event.desc || event.description : contextual.desc,
    badge: event ? event.badge : contextual.timerBadge,
    tone: event?.kind ?? (event && state === 'processing' ? 'processing' : tones[state] ?? 'context'),
    progress: event?.progress,
    action: event?.onAction && event.actionLabel
      ? { label: event.actionLabel, run: event.onAction }
      : !event && contextual.realAction
        ? { label: contextual.realAction.label, run: contextual.realAction.onClick }
        : undefined,
  };

  if (state === 'collapsed' && !event) {
    view.title = 'Medusa';
    view.action = { label: 'Voltar ao contexto', run: () => setIslandState('active') };
  }
  if (isVoiceActive && state !== 'error' && state !== 'attention') {
    view.title = 'Modo de voz';
    view.tone = 'voice';
    view.detail = 'A conversa por voz está aberta.';
    view.badge = undefined;
    view.progress = undefined;
    view.action = { label: 'Encerrar modo de voz', run: () => setVoiceActive(false) };
  } else if (playing && !event) {
    view.title = 'Voz em reprodução';
    view.tone = 'playback';
    view.detail = 'Áudio do mascote.';
    view.badge = undefined;
    view.indicator = <IslandWaveform />;
    view.action = { label: 'Parar reprodução', run: () => mascotVoiceEngine.stop() };
  } else if (!online && !event) {
    view.title = 'Sem conexão';
    view.tone = 'offline';
    view.detail = 'O Medusa volta a se conectar quando a rede retornar.';
    view.badge = undefined;
    view.action = undefined;
  } else if (!event && syncState.syncing && syncState.pendingCount > 0) {
    view.title = 'Enviando alterações';
    view.tone = 'sync';
    view.detail = syncState.pendingCount === 1 ? 'Uma alteração pendente.' : `${syncState.pendingCount} alterações pendentes.`;
    view.badge = undefined;
    view.action = undefined;
  } else if (!view.detail) {
    view.detail = !event && state === 'idle' ? fixture.desc : undefined;
  }

  const previousTone = useRef(view.tone);
  useEffect(() => {
    if (mobile || previousTone.current === view.tone) return;
    previousTone.current = view.tone;
    if (isQuiet) return;
    if (view.tone === 'success') playFeedback('success');
    if (view.tone === 'error') playFeedback('error');
    if (view.tone === 'attention') playFeedback('notification');
  }, [isQuiet, mobile, view.tone]);

  if (mobile !== (breakpoint === 'mobile')) return null;
  return (
    <div id={mobile ? 'mobile-dynamic-island' : 'island-capsule'} className={mobile ? 'motion-island-mobile' : 'motion-island-desktop'}>
      <IslandSurface view={view} mobile={mobile} tide={domainTides[activeRoute]} quiet={isQuiet} />
    </div>
  );
}
