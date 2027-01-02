'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { flushSync } from 'react-dom';
import { Theme, ShellMode, IslandState, Breakpoint, ShellGeometry, IslandNotification, calculateShellGeometry } from '@/types/shell';
import { unlockAudioOnFirstGesture } from '@/lib/audioFeedback';

import { changeView } from '@/lib/viewTransition';
import { motionPriority } from '@/lib/medusaMotion';
import { closeDockedAIChat } from '@/lib/aiPanelBus';

function preference(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

interface ShellContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  mode: ShellMode;
  setMode: (mode: ShellMode) => void;
  isContextOpen: boolean;
  toggleContext: () => void;
  setContextOpen: (open: boolean) => void;
  geometry: ShellGeometry;
  panelMaxWidth: number;
  setPanelWidth: (width: number) => void;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  isCommandOpen: boolean;
  openCommand: () => void;
  closeCommand: () => void;
  islandState: IslandState;
  setIslandState: (state: IslandState) => void;
  islandNotification: IslandNotification | null;
  triggerIslandNotification: (notification: IslandNotification) => void;
  islandActivity: IslandNotification | null;
  setIslandActivity: (activity: IslandNotification | null, source?: string) => void;
  isVoiceActive: boolean;
  setVoiceActive: (active: boolean) => void;
  isQuiet: boolean;
  toggleQuiet: (forced?: boolean) => void;
  breakpoint: Breakpoint;
  activeRoute: string;
  setActiveRoute: (route: string) => void;
}

const ShellContext = createContext<ShellContextValue | undefined>(undefined);

export function ShellProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('light');
  const [mode, setModeState] = useState<ShellMode>('compacto');
  const [desktopOpen, setContextOpenState] = useState<boolean>(false);
  const [panelWidth, setPanelWidthState] = useState<number | null>(null);
  const [viewportWidth, setViewportWidth] = useState(1280);
  const setPanelWidth = useCallback((width: number) => {
    setPanelWidthState(Math.max(280, Math.min(640, Math.round(width))));
  }, []);
  const [isDrawerOpen, setDrawerOpenState] = useState<boolean>(false);
  const [isCommandOpen, setCommandOpenState] = useState<boolean>(false);
  const [islandState, setIslandState] = useState<IslandState>('active');
  // Sobreposição do modo Voz sobre o catálogo canônico (fechado) do Island — não é um 11º
  // estado do catálogo, é um overlay ortogonal (ver DynamicIsland.tsx).
  const [isVoiceActive, setVoiceActive] = useState<boolean>(false);
  const [isQuietManual, setIsQuietManual] = useState<boolean>(false);
  const [breakpoint, setBreakpoint] = useState<Breakpoint>('desktop');
  const [sheetOpen, setSheetOpen] = useState(false);
  const isContextOpen = breakpoint === 'desktop' ? desktopOpen : sheetOpen;
  useEffect(() => { setSheetOpen(false); }, [breakpoint]);
  const [activeRoute, setActiveRouteState] = useState<string>('hoje');
  const [islandNotification, setIslandNotification] = useState<IslandNotification | null>(null);
  const [activities, setActivities] = useState<Record<string, IslandNotification>>({});
  const setIslandActivity = useCallback((activity: IslandNotification | null, source = 'default') => {
    setActivities((current) => {
      if (activity) return { ...current, [source]: activity };
      if (!(source in current)) return current;
      const next = { ...current };
      delete next[source];
      return next;
    });
  }, []);
  const islandActivity = activities.microphone
    ?? Object.values(activities).find((activity) => activity.state === 'processing')
    ?? Object.values(activities).find((activity) => activity.kind === 'focus')
    ?? activities.study
    ?? activities['education-stage']
    ?? Object.values(activities)[0]
    ?? null;
  const notificationTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const notificationQueueRef = React.useRef<IslandNotification[]>([]);
  const currentNotificationRef = React.useRef<IslandNotification | null>(null);
  const [mounted, setMounted] = useState(false);

  // Inicialização e persistência de tema, rotas e do painel regional
  useEffect(() => {
    setMounted(true);
    // Recuperação de rota persistida via URL hash ou localStorage
    const validRoutes = ['hoje', 'agenda', 'email', 'educacao', 'corpo', 'financas', 'guardian', 'espiritual', 'progresso'];
    const hash = window.location.hash.replace('#', '').toLowerCase();
    const savedRoute = preference('medusa-active-route');
    if (hash && validRoutes.includes(hash)) {
      setActiveRouteState(hash);
    } else if (savedRoute && validRoutes.includes(savedRoute)) {
      setActiveRouteState(savedRoute);
    }

    // Round 7 §4: Sépia foi removido da UI — quem tinha 'sepia' salvo de uma visita anterior
    // (valor válido até esta rodada) migra silenciosamente para 'light' em vez de ficar preso a
    // um tema que não existe mais em nenhum seletor.
    const rawSavedTheme = preference('medusa-theme-v2');
    const savedTheme: Theme = rawSavedTheme === 'dark' ? 'dark' : 'light';
    if (rawSavedTheme && rawSavedTheme !== savedTheme) {
      try {
        localStorage.setItem('medusa-theme-v2', savedTheme);
      } catch {
        // Fallback para storage restrito
      }
    }
    setThemeState(savedTheme);
    applyThemeToDOM(savedTheme);

    // Feedback sonoro (Round 5 §10): o AudioContext nasce suspenso até um gesto real do
    // usuário — registrado aqui, no provedor raiz, porque é o único lugar que garante cobrir
    // o app inteiro desde o primeiro clique/tecla, não só uma tela específica.
    unlockAudioOnFirstGesture();

    // Persistência local do Context Panel (sobrevive a reload sem persistência no servidor)
    const savedContext = preference('medusa-context-panel-open');
    if (savedContext !== null) {
      setContextOpenState(savedContext === 'true');
    }
    const savedMode = preference('medusa-shell-mode');
    if (savedMode === 'amplo' || savedMode === 'compacto' || savedMode === 'foco') {
      setModeState(savedMode);
    }
    const savedPanelWidth = Number(preference('medusa-context-panel-width'));
    if (savedPanelWidth >= 280 && savedPanelWidth <= 640) setPanelWidthState(savedPanelWidth);

    // Detecção de Breakpoint (Desktop >= 1024, Tablet 768-1023, Mobile < 768)
    const updateBreakpoint = () => {
      const w = window.innerWidth;
      setViewportWidth(w);
      if (w >= 1024) {
        setBreakpoint('desktop');
      } else if (w >= 768) {
        setBreakpoint('tablet');
      } else {
        setBreakpoint('mobile');
      }
    };

    updateBreakpoint();
    window.addEventListener('resize', updateBreakpoint);
    return () => {
      window.removeEventListener('resize', updateBreakpoint);
      if (notificationTimerRef.current) clearTimeout(notificationTimerRef.current);
    };
  }, []);

  const applyThemeToDOM = (t: Theme) => {
    const doc = document.documentElement;
    doc.classList.add('theme-transitioning');
    doc.classList.remove('light', 'dark');
    doc.classList.add(t === 'dark' ? 'dark' : 'light');

    setTimeout(() => {
      doc.classList.remove('theme-transitioning');
    }, 380);
  };

  const setTheme = useCallback((newTheme: Theme) => {
    setThemeState(newTheme);
    try {
      localStorage.setItem('medusa-theme-v2', newTheme);
    } catch {
      // Ignorar fallback de storage restrito
    }

    changeView(() => applyThemeToDOM(newTheme));
  }, []);

  const setMode = useCallback((newMode: ShellMode) => {
    const update = () => {
      setModeState(newMode);
      try { localStorage.setItem('medusa-shell-mode', newMode); } catch { /* sessão privada */ }
      if (newMode === 'foco') {
        closeDockedAIChat();
        setContextOpenState(false);
        setSheetOpen(false);
        try { localStorage.setItem('medusa-context-panel-open', 'false'); } catch { /* sessão privada */ }
        setIslandState('focus');
      } else if (newMode === 'compacto') {
        setIslandState('context');
      } else {
        setIslandState('active');
      }
    };

    changeView(() => flushSync(update));
  }, []);

  const setContextOpen = useCallback((open: boolean) => {
    if (!open) closeDockedAIChat();
    if (breakpoint !== 'desktop') return setSheetOpen(open);
    setContextOpenState(open);
    try { localStorage.setItem('medusa-context-panel-open', String(open)); } catch { /* sessão privada */ }
  }, [breakpoint]);
  const toggleContext = useCallback(() => setContextOpen(!isContextOpen), [isContextOpen, setContextOpen]);

  // Cálculo da Geometria Unificada (Fonte Única da Verdade — ver src/types/shell.ts)
  const geometry = useMemo(() => {
    const base = calculateShellGeometry(mode, breakpoint, isContextOpen);
    if (breakpoint !== 'desktop' || panelWidth === null) return base;
    const width = Math.min(panelWidth, Math.max(300, Math.min(640, viewportWidth - base.sidebarWidth - 440)));
    const effective = base.isContextVisible ? width : 0;
    return {
      ...base,
      contextWidth: width,
      effectiveContextWidth: effective,
      contentPaddingRight: `${effective}px`,
      headerStyle: { ...base.headerStyle, right: `${effective}px` },
      mainPaddingStyle: { ...base.mainPaddingStyle, paddingRight: `${effective}px` },
    };
  }, [mode, breakpoint, isContextOpen, panelWidth, viewportWidth]);
  const panelMaxWidth = Math.max(300, Math.min(640, viewportWidth - geometry.sidebarWidth - 440));

  useEffect(() => {
    if (panelWidth === null) return;
    const timer = setTimeout(() => {
      try { localStorage.setItem('medusa-context-panel-width', String(panelWidth)); } catch { /* sessão privada */ }
    }, 200);
    return () => clearTimeout(timer);
  }, [panelWidth]);

  const openDrawer = useCallback(() => {
    setDrawerOpenState(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawerOpenState(false);
  }, []);

  const openCommand = useCallback(() => {
    setCommandOpenState(true);
  }, []);

  const closeCommand = useCallback(() => {
    setCommandOpenState(false);
  }, []);

  const toggleQuiet = useCallback((forced?: boolean) => {
    setIsQuietManual((prev) => (forced !== undefined ? forced : !prev));
  }, []);

  const triggerIslandNotification = useCallback((notification: IslandNotification) => {
    const current = currentNotificationRef.current;
    const queue = notificationQueueRef.current;
    const priority = (item: IslandNotification) => {
      if (item.state === 'error') return motionPriority.error;
      if (item.state === 'attention') return motionPriority.attention;
      if (item.state === 'success') return motionPriority.success;
      return motionPriority.context;
    };
    const show = (next: IslandNotification) => {
      currentNotificationRef.current = next;
      setIslandNotification(next);
      notificationTimerRef.current = setTimeout(() => {
        notificationTimerRef.current = null;
        const queued = queue.shift();
        if (queued) {
          show(queued);
        } else {
          currentNotificationRef.current = null;
          setIslandNotification(null);
        }
      }, Math.max(1400, next.durationMs || 1800));
    };

    if (!current || priority(notification) > priority(current)) {
      if (notificationTimerRef.current) clearTimeout(notificationTimerRef.current);
      show(notification);
      return;
    }
    if (current.title === notification.title && current.state === notification.state) return;
    const duplicate = queue.findIndex((item) => item.title === notification.title && item.state === notification.state);
    if (duplicate >= 0) queue.splice(duplicate, 1);
    queue.push(notification);
    queue.sort((left, right) => priority(right) - priority(left));
    queue.splice(3);
  }, []);

  const setActiveRoute = useCallback((route: string) => {
    const update = () => {
      setActiveRouteState(route);
      setDrawerOpenState(false);
      setSheetOpen(false);
      try { localStorage.setItem('medusa-active-route', route); } catch { /* sessão privada */ }
      if (typeof window !== 'undefined' && window.location.hash !== '#' + route) {
        window.location.hash = route;
      }
    };
    changeView(() => flushSync(update));
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      const validRoutes = ['hoje', 'agenda', 'email', 'educacao', 'corpo', 'financas', 'guardian', 'espiritual', 'progresso'];
      const hash = window.location.hash.replace('#', '').toLowerCase();
      if (hash && validRoutes.includes(hash)) {
        setActiveRouteState(hash);
        setDrawerOpenState(false);
        setSheetOpen(false);
        try { localStorage.setItem('medusa-active-route', hash); } catch { /* sessão privada */ }
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Atalho de Teclado Global: ⌘K e ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpenState((prev) => !prev);
      }
      if (e.key === 'Escape') {
        if (isCommandOpen) {
          setCommandOpenState(false);
        } else if (isDrawerOpen) {
          setDrawerOpenState(false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCommandOpen, isDrawerOpen]);

  // Quiet State é ativado se o Command Modal estiver aberto OU ativado manualmente
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);
  const isQuiet = isCommandOpen || isQuietManual;

  return (
    <ShellContext.Provider
      value={{
        theme,
        setTheme,
        mode,
        setMode,
        isContextOpen,
        toggleContext,
        setContextOpen,
        geometry,
        panelMaxWidth,
        setPanelWidth,
        isDrawerOpen,
        openDrawer,
        closeDrawer,
        isCommandOpen,
        openCommand,
        closeCommand,
        islandState,
        setIslandState,
        islandNotification,
        triggerIslandNotification,
        islandActivity: offline ? { title: 'Sem conexão', desc: 'Os dados podem estar desatualizados', state: 'attention' } : islandActivity,
        setIslandActivity,
        isVoiceActive,
        setVoiceActive,
        isQuiet,
        toggleQuiet,
        breakpoint,
        activeRoute,
        setActiveRoute,
      }}
    >
      {children}
    </ShellContext.Provider>
  );
}

export function useShell() {
  const context = useContext(ShellContext);
  if (!context) {
    throw new Error('useShell must be used within a ShellProvider');
  }
  return context;
}
