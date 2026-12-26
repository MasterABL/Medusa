# MEDUSA PERSONAL OS — CÓDIGO-FONTE SANITIZADO PARA AUDITORIA DAS IAs
> Gerado em 26/12/2026 · 100% sanitizado (zero chaves, zero senhas, zero e-mails privados, zero saldos pessoais).

# BLOCO DE CÓDIGO: SHELL

### `src/app/page.tsx` (356 linhas)
```tsx
'use client';

import React from 'react';
import Link from 'next/link';
import { useShell } from '@/context/ShellContext';
import { EducationContainer } from '@/components/education/EducationContainer';
import { AgendaContainer } from '@/components/agenda/AgendaContainer';
import { HojeContainer } from '@/components/hoje/HojeContainer';
import { FinanceContainer } from '@/components/financas/FinanceContainer';
import { BodyContainer } from '@/components/corpo/BodyContainer';
import { GuardianContainer } from '@/components/guardian/GuardianContainer';
import { SpiritualContainer } from '@/components/espiritual/SpiritualContainer';
import { EmailContainer } from '@/components/email/EmailContainer';
import { ProgressContainer } from '@/components/progresso/ProgressContainer';
import { RoutePending } from '@/components/shell/RoutePending';

const PENDING_ROUTES: string[] = [];

export default function HomePage() {
  const { setMode, mode, theme, setIslandState, activeRoute } = useShell();

  // Roteamento encapsulado: Agenda / Temporal OS
  if (activeRoute === 'agenda') {
    return <AgendaContainer />;
  }

  // Roteamento encapsulado: a experiência da Educação vive inteiramente no EducationContainer
  if (activeRoute === 'educacao') {
    return <EducationContainer />;
  }

  if (activeRoute === 'hoje') {
    return <HojeContainer />;
  }

  if (activeRoute === 'financas') {
    return <FinanceContainer />;
  }

  if (activeRoute === 'corpo') {
    return <BodyContainer />;
  }

  if (activeRoute === 'guardian') {
    return <GuardianContainer />;
  }

  if (activeRoute === 'espiritual') {
    return <SpiritualContainer />;
  }

  if (activeRoute === 'email') {
    return <EmailContainer />;
  }

  if (activeRoute === 'progresso') {
    return <ProgressContainer />;
  }

  if (PENDING_ROUTES.includes(activeRoute)) {
    return <RoutePending route={activeRoute} />;
  }

  return (
    <main className="w-full pb-20 px-4 sm:px-8 max-w-5xl mx-auto flex flex-col gap-10 pt-6 flex-1">
      {/* ================= PAINEL OPERACIONAL PRINCIPAL (ACIMA DA DOBRA) ================= */}
      <section aria-label="Painel Operacional" className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 border-b border-border/60 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-medium tracking-widest uppercase text-text-muted">
                Life OS · Shell V2 Foundation
              </span>
              <span className="text-text-muted/40">•</span>
              <span className="text-[11px] text-text-secondary">
                Terça-feira, 15 de Setembro
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
              Minha Vida · Shell Estrutural V2
            </h1>
            <p className="text-[13px] text-text-secondary leading-relaxed max-w-2xl">
              Arquitetura funcional completa: Header 3-Zone com Island centralizado na Main Shell Area, Sidebar c/ Drawer no Modo Foco e Context Panel Regional.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-mono font-semibold tracking-wider text-text-muted bg-surface border border-border/60 px-3 py-1 rounded-full shadow-subtle">
              MODO: {mode.toUpperCase()}
            </span>
            <span className="text-[10px] font-mono font-semibold tracking-wider text-[#18534B] dark:text-[#71DBD2] bg-[#71DBD2]/20 border border-[#71DBD2]/30 px-3 py-1 rounded-full shadow-subtle">
              TEMA: {theme.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Bloco de Ação Direta Acima da Dobra (Fluxo Editorial Contínuo sem Gavetas Empilhadas) */}
        <div className="bg-surface rounded-2xl p-6 sm:p-7 border border-border/60 shadow-calm flex flex-col gap-6">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-medusa-primary living-pulse" />
              <h3 className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
                Ação Operacional da Sessão
              </h3>
            </div>
            <span className="text-[10px] font-mono text-text-muted uppercase tabular-nums">
              Bloco: 09:00 — 12:30
            </span>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-medusa-primary flex items-center justify-center text-[#1C2420] flex-shrink-0 mt-0.5 shadow-subtle">
                <span className="material-symbols-outlined text-[19px]">terminal</span>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
                  Em Execução Contínua
                </span>
                <h4 className="text-[15px] font-semibold text-text-primary tracking-tight">
                  Consolidação do Blueprint Estrutural &amp; Protocolo de Transição
                </h4>
                <p className="text-[12px] text-text-secondary leading-relaxed max-w-xl">
                  Sincronização assíncrona, View Transitions API e contenção estrita do eixo do Island.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => setIslandState('success')}
                className="bg-medusa-primary hover:opacity-90 active:scale-[0.98] text-[#1C2420] px-4 py-2 rounded-full text-[12px] font-semibold transition-all shadow-subtle flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
              >
                <span className="material-symbols-outlined text-[16px]">check_circle</span>
                <span>Concluir</span>
              </button>
              <button
                type="button"
                onClick={() => setIslandState('idle')}
                className="bg-surface hover:bg-surface-secondary border border-border/60 text-text-secondary px-4 py-2 rounded-full text-[12px] font-medium transition-all shadow-subtle focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
// ... [truncado em 140 de 356 linhas para leitura eficiente pelas IAs]
```

### `src/components/shell/ShellLayout.tsx` (54 linhas)
```tsx
'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { useShell } from '@/context/ShellContext';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { ContextPanel } from './ContextPanel';
import { CommandModal } from './CommandModal';
import { MobileIsland } from './MobileIsland';
import { GuiaMascotCompanion } from '@/components/conselho/GuiaMascotCompanion';

export function ShellLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { geometry } = useShell();

  if (pathname === '/login') {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-background text-text-primary flex flex-col transition-colors duration-300 overflow-x-clip">
      {/* 1. Sidebar Estrutural e Drawer */}
      <Sidebar />

      {/* 2. Main Shell Area (Fluida e Centralizada entre os Painéis) */}
      <div
        id="content-layout"
        style={geometry.mainPaddingStyle}
        className="min-h-screen flex flex-col panel-transition"
      >
        {/* Header com 3-Zone Grid [1fr auto 1fr] */}
        <Header />

        {/* Conteúdo Principal do Shell */}
        <div className="w-full flex-1 flex flex-col pt-14">
          {/* Mobile Island Estrutural (Ativo exclusivamente em viewport mobile < md) */}
          <div className="w-full flex md:hidden justify-center pt-2.5 pb-1 px-4 z-20" id="mobile-island-wrapper">
            <MobileIsland />
          </div>
          {/* Mascote residente da guia ativa (1 por guia, zero overlay flutuante) */}
          <GuiaMascotCompanion />
          {children}
        </div>
      </div>

      {/* 3. Context Panel Regional */}
      <ContextPanel />

      {/* 4. Command Modal ⌘K */}
      <CommandModal />
    </div>
  );
}
```

### `src/components/shell/Sidebar.tsx` (307 linhas)
```tsx
'use client';

import React from 'react';
import { useShell } from '@/context/ShellContext';
import { AnimatedIcon, IconSemanticType } from '@/components/ui/AnimatedIcon';
import { playFeedback } from '@/lib/audioFeedback';
import { useAgenda } from '@/context/AgendaContext';
import { withoutAgendaExamples } from '@/lib/agendaExamples';
import { useDemoMode } from '@/lib/dataMode';
import { usePersonalOS } from '@/context/PersonalOSContext';
import { expandRecurringItems } from '@/components/agenda/agendaHelpers';

export function Sidebar() {
  const {
    mode,
    setMode,
    isDrawerOpen,
    closeDrawer,
    openCommand,
    activeRoute,
    setActiveRoute,
    breakpoint,
    geometry,
  } = useShell();

  const isCompact = mode === 'compacto';
  const isFocus = mode === 'foco';
  const isMobile = breakpoint === 'mobile';
  const isTablet = breakpoint === 'tablet';

  // No Foco ou Mobile/Tablet, a sidebar permanente é 0px estrutural
  const isDrawerActive = (isFocus || isMobile || isTablet) && isDrawerOpen;

  // Contadores CALCULADOS (antes: '3' e '14' escritos no código). Sem dado real, sem número.
  const { items: agendaItems } = useAgenda();
  const { os, version, ready } = usePersonalOS();
  const demo = useDemoMode();
  const badges = React.useMemo(() => {
    const nowIso = os.now();
    const today = nowIso.slice(0, 10);
    const d = new Date(`${today}T00:00:00`);
    const remainingToday = withoutAgendaExamples(expandRecurringItems(ready ? agendaItems : [], d, d), demo).filter(
      (it) => it.date === today && it.status !== 'cancelled' && (it.allDay || !it.endTime || it.endTime > nowIso.slice(11, 16))
    ).length;
    const pendingApprovals = os.actionViews(100).filter((a) => a.state === 'aguardando_aprovacao').length;
    const overdueTasks = os.taskViews().filter((t) => t.overdue).length;
    const emailInbox = os.emailInbox();
    const emailUnread = emailInbox.status === 'ready' ? emailInbox.data.counts.nao_lidos : 0;
    return { remainingToday, pendingApprovals, overdueTasks, emailUnread };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agendaItems, os, version, demo, ready]);

  const navItems: Array<{ route: string; label: string; icon: IconSemanticType; badge: string | null; badgePill?: boolean; dot?: boolean; accentDot?: boolean }> = [
    { route: 'hoje', label: 'Hoje', icon: 'bolt', badge: null, dot: badges.overdueTasks > 0 || badges.pendingApprovals > 0 },
    { route: 'agenda', label: 'Agenda', icon: 'calendar', badge: badges.remainingToday > 0 ? String(badges.remainingToday) : null, dot: false },
    { route: 'email', label: 'E-mail', icon: 'mail', badge: badges.emailUnread > 0 ? String(badges.emailUnread) : null, dot: false },
    { route: 'educacao', label: 'Educação', icon: 'school', badge: null, dot: false },
    { route: 'corpo', label: 'Corpo', icon: 'motion_mode', badge: null, dot: false },
    { route: 'financas', label: 'Finanças', icon: 'layers', badge: null, dot: false },
    { route: 'guardian', label: 'Guardian', icon: 'shield', badge: badges.pendingApprovals > 0 ? String(badges.pendingApprovals) : null, badgePill: true, dot: false },
    { route: 'espiritual', label: 'Espiritual', icon: 'self_improvement', badge: null, dot: false },
    { route: 'progresso', label: 'Progresso', icon: 'analytics', badge: null, dot: false },
  ];

  // Conteúdo dos links de navegação compartilhado entre Sidebar e Drawer
  //
  // Achado de auditoria (real, pré-existente, não introduzido nesta rodada): este wrapper
  // ficava com `w-[240px]` FIXO mesmo em Modo Compacto (68px). Os ícones de navegação usam
  // `mx-auto` para centralizar quando colapsados — mas `mx-auto` centraliza contra a largura
  // REAL do próprio contêiner, então contra um contêiner de 240px eles ficavam centralizados
  // por volta de x≈98-142px, fora da faixa de 0-68px que o `<aside>` pai (com
  // `overflow-hidden`) de fato exibe. Resultado visual real (confirmado por screenshot antes
  // desta correção, com e sem o restante desta rodada): os ícones ficavam clipados/invisíveis
  // em Modo Compacto, sobrando só fragmentos de texto de rótulo vazando para fora da faixa
  // visível. A correção é fazer este wrapper acompanhar a largura real do `<aside>`
  // (`geometry.sidebarWidth`) em vez de um valor fixo — assim `mx-auto`/`items-center` centralizam
  // contra a largura verdadeira, e a transição de largura (`panel-transition`, mesmo token
  // `--duration-layout` já usado pelo `<aside>`) produz refluxo real da composição interna,
  // não apenas um clip estático de uma camada que não se move.
  const renderNavContent = (isDrawerContext = false) => {
    const isVisuallyCompact = isCompact || (isTablet && !isDrawerContext);
    const showLabels = !isVisuallyCompact || isDrawerContext;

    return (
      <div
        style={{ width: isDrawerContext ? '240px' : `${geometry.sidebarWidth}px` }}
        className="flex flex-col justify-between h-full pt-5 pb-5 overflow-hidden panel-transition"
      >
        <div className="flex flex-col gap-5 overflow-hidden">
          {/* Header da Sidebar */}
          <div className="flex items-center justify-between px-3 h-8 overflow-hidden">
            <div className="flex items-center gap-2 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/icon-192.png"
                alt="Medusa"
                className="w-6 h-6 rounded-lg flex-shrink-0 mx-0.5 shadow-subtle"
              />
              <div className={`sidebar-label-collapse flex items-center overflow-hidden whitespace-nowrap ${showLabels ? 'sidebar-label-in max-w-[140px]' : 'sidebar-label-out max-w-0 pointer-events-none'}`}>
                <span className="font-medium text-[15px] tracking-tight text-text-primary">
                  Medusa
                </span>
              </div>
            </div>

            <div className={`sidebar-label-collapse flex items-center gap-1 overflow-hidden ${showLabels ? 'sidebar-label-in max-w-[140px]' : 'sidebar-label-out max-w-0 pointer-events-none'}`}>
              {!isDrawerContext && (
                <button
                  type="button"
                  id="toggle-sidebar-collapse"
                  onClick={() => setMode(isCompact ? 'amplo' : 'compacto')}
                  aria-label="Alternar Largura da Sidebar (240px / 68px)"
                  title="Alternar Largura da Sidebar"
                  className="p-1 text-text-muted hover:text-text-primary rounded hover:bg-surface transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
                >
                  <span className="material-symbols-outlined text-[18px]">first_page</span>
                </button>
              )}
              {isDrawerContext && (
                <button
                  type="button"
                  onClick={closeDrawer}
                  aria-label="Fechar Navegação"
                  title="Fechar"
                  className="p-1 text-text-muted hover:text-text-primary rounded hover:bg-surface transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              )}
            </div>
          </div>

          {/* Recuperação da Sidebar em Modo Compacto (Desktop) — achado de auditoria: o botão de
              expandir dentro do header ficava dentro de `.sidebar-label-out`, que tem
              `pointer-events: none` quando recolhido, tornando-o inclicável e fora da faixa
              visível de 68px. Este botão dedicado fica sempre clicável, dentro da largura
              compacta, com o mesmo estilo dos ícones de navegação. Tablet fica de fora
              deliberadamente: lá a largura compacta é uma regra de breakpoint, não uma escolha
              reversível do usuário (calculateShellGeometry() ignora `mode` no tablet). */}
          {isCompact && !isTablet && !isDrawerContext && (
            <div className="flex justify-center px-2.5">
              <button
                type="button"
                id="btn-sidebar-expand-compact"
                onClick={() => setMode('amplo')}
                aria-label="Expandir Sidebar"
                title="Expandir Sidebar"
                className="btn-interactive w-9 h-9 flex items-center justify-center rounded-lg text-text-muted hover:text-text-primary hover:bg-surface transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
              >
                <span className="material-symbols-outlined text-[18px]">last_page</span>
              </button>
            </div>
          )}

          {/* Navegação Primária */}
          <nav aria-label="Rotas Operacionais" className="flex flex-col gap-1 px-2.5">
            {navItems.map((item) => {
              const isActive = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  id={`nav-item-${item.route}`}
                  type="button"
                  onClick={() => {
                    playFeedback('navigation');
                    setActiveRoute(item.route);
                    if (isDrawerContext) closeDrawer();
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`nav-link btn-interactive group relative flex items-center rounded-lg focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none text-left transition-all duration-280 ${
                    showLabels ? 'px-3 py-2 w-full gap-0' : 'justify-center w-11 h-10 mx-auto gap-0'
                  } ${
                    isActive
                      ? 'bg-surface text-text-primary font-medium shadow-sm'
                      : 'text-text-secondary hover:text-text-primary hover:bg-surface'
                  }`}
                  title={item.label}
                >
                  {isActive && (
                    <div
                      className={`absolute left-0 top-1.5 bottom-1.5 w-[3px] bg-medusa-primary rounded-r transition-opacity duration-200 ${
                        showLabels ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  )}
                  <AnimatedIcon
                    name={item.icon}
                    state={isActive ? 'active' : 'idle'}
                    size={19}
                    className={`flex-shrink-0 ${
                      isActive ? 'text-[#2c6956] dark:text-medusa-primary' : 'text-text-muted'
                    }`}
                  />

                  <div
                    className={`sidebar-label-collapse flex items-center flex-1 overflow-hidden whitespace-nowrap ${
                      showLabels ? 'sidebar-label-in max-w-[170px] ml-3' : 'sidebar-label-out max-w-0 ml-0 pointer-events-none'
                    }`}
                  >
                    <span className="text-[14px] truncate">{item.label}</span>
                    {item.dot && isActive && (
                      <span className="ml-auto w-1.5 h-1.5 rounded-full bg-medusa-primary flex-shrink-0" />
                    )}
                    {item.accentDot && (
                      <span className="ml-auto w-1.5 h-1.5 rounded-full bg-medusa-accent flex-shrink-0" />
                    )}
                    {item.badge && !item.badgePill && (
                      <span className="ml-auto text-[11px] text-text-muted tabular-nums">
                        {item.badge}
                      </span>
                    )}
                    {item.badge && item.badgePill && (
                      <span className="ml-auto font-medium text-[11px] px-2 py-0.5 rounded-full bg-medusa-secondary text-[#1C2420] tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
// ... [truncado em 220 de 307 linhas para leitura eficiente pelas IAs]
```

### `src/components/shell/Header.tsx` (342 linhas)
```tsx
'use client';

import React, { useState, useRef } from 'react';
import { useShell } from '@/context/ShellContext';
import { DynamicIsland } from './DynamicIsland';
import { SpotifyMusicWidget } from './SpotifyMusicWidget';
import { AudioSettingsWidget } from './AudioSettingsWidget';
import { ConnectionsSettingsModal } from './ConnectionsSettingsModal';
import { Theme } from '@/types/shell';
import { useClickOutside } from '@/lib/useClickOutside';

export function Header() {
  const {
    mode,
    setMode,
    theme,
    setTheme,
    toggleContext,
    openDrawer,
    openCommand,
    breakpoint,
    activeRoute,
    geometry,
  } = useShell();

  const [toolsExpanded, setToolsExpanded] = useState(false);
  const [modeDropdownOpen, setModeDropdownOpen] = useState(false);
  const [themeDropdownOpen, setThemeDropdownOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const toolsRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  useClickOutside(modeRef, () => setModeDropdownOpen(false));
  useClickOutside(themeRef, () => setThemeDropdownOpen(false));
  useClickOutside(accountRef, () => setAccountMenuOpen(false), accountMenuOpen);
  useClickOutside(toolsRef, () => {
    setToolsExpanded(false);
    setModeDropdownOpen(false);
    setThemeDropdownOpen(false);
  }, toolsExpanded);

  async function handleLockNow() {
    if (authBusy) return;
    setAuthBusy(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      window.location.replace('/login');
    }
  }

  async function handleRevokeAllSessions() {
    if (authBusy) return;
    setAuthBusy(true);
    try {
      await fetch('/api/auth/revoke-all', { method: 'POST' });
    } finally {
      window.location.replace('/login');
    }
  }

  const getThemeLabel = (t: Theme) => (t === 'dark' ? 'Escuro' : 'Claro');
  const getThemeIcon = (t: Theme) => (t === 'dark' ? 'dark_mode' : 'wb_sunny');

  const formatRoute = (route: string) => {
    switch (route) {
      case 'agenda':
        return 'Agenda';
      case 'educacao':
        return 'Educação';
      case 'corpo':
        return 'Corpo';
      case 'financas':
        return 'Finanças';
      case 'guardian':
        return 'Guardian';
      case 'espiritual':
        return 'Espiritual';
      case 'email':
        return 'E-mail';
      case 'progresso':
        return 'Progresso';
      default:
        return 'Hoje';
    }
  };

  return (
    <header
      id="top-header"
      role="banner"
      style={geometry.headerStyle}
      className="fixed top-0 h-14 bg-background/90 backdrop-blur-md border-b border-border/70 dark:border-border/50 z-30 panel-transition"
    >
      <div className="w-full h-full px-4 sm:px-6 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center">
        {/* ================= ZONA 1 (ESQUERDA): Breadcrumb & Drawer ================= */}
        <div className="flex items-center gap-2.5 justify-self-start overflow-hidden min-w-0">
          {(mode === 'foco' || breakpoint !== 'desktop') && (
            <button
              type="button"
              id="btn-focus-drawer-trigger"
              onClick={openDrawer}
              aria-label="Abrir Navegação (Drawer)"
              title="Abrir Navegação"
              className="btn-interactive p-1.5 rounded-full border border-border/60 bg-surface/80 text-text-secondary hover:text-text-primary focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none shadow-subtle flex items-center justify-center flex-shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]">menu</span>
            </button>
          )}

          <nav aria-label="Trilha de navegação" className="flex items-center gap-1.5 text-[12px] font-medium text-text-secondary whitespace-nowrap overflow-hidden min-w-0">
            <span className="w-1.5 h-1.5 rounded-full bg-medusa-primary living-pulse flex-shrink-0" aria-hidden="true" />
            <span className="text-text-primary font-semibold truncate">{formatRoute(activeRoute)}</span>
          </nav>
        </div>

        {/* ================= ZONA 2 (CENTRAL): DYNAMIC ISLAND ================= */}
        <div className="justify-self-center hidden md:flex">
          <DynamicIsland />
        </div>

        {/* ================= ZONA 3 (DIREITA): Limpa com barra recolhível ================= */}
        <div className="flex items-center gap-1.5 justify-self-end">
          {/* Quick Command ⌘K */}
          <button
            type="button"
            id="btn-quick-command"
            onClick={openCommand}
            title="Buscar (⌘K)"
            className="btn-interactive w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-surface/80 border border-border/60 text-text-secondary hover:text-text-primary hover:border-medusa-primary/40 text-[12px] shadow-subtle focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none flex items-center justify-center flex-shrink-0"
          >
            <span className="material-symbols-outlined text-[15px]">search</span>
          </button>

          {/* Barra recolhível de controles extras (Modo, Tema, Música, Som, Configurações) */}
          <div ref={toolsRef} className="flex items-center gap-1">
            {toolsExpanded && (
              <div className="flex items-center gap-1 p-0.5 rounded-full bg-surface-secondary/70 border border-border/70 animate-in fade-in slide-in-from-right-2 duration-150">
                {/* Modo do Shell */}
                <div className="relative flex-shrink-0" ref={modeRef}>
                  <button
                    type="button"
                    id="btn-shell-mode-dropdown"
                    onClick={() => setModeDropdownOpen((prev) => !prev)}
                    aria-expanded={modeDropdownOpen}
                    aria-haspopup="true"
                    title={`Modo: ${mode}`}
                    className="btn-interactive w-7 h-7 rounded-full bg-surface border border-border/60 text-text-primary hover:border-medusa-primary/40 flex items-center justify-center"
                  >
                    <span className="w-2 h-2 rounded-full bg-medusa-primary" aria-hidden="true" />
                    <span id="current-shell-mode-label" className="sr-only">{mode}</span>
                  </button>

                  {modeDropdownOpen && (
                    <div className="absolute right-0 top-full mt-2 w-48 bg-surface/95 backdrop-blur-md border border-border/70 rounded-2xl shadow-calm p-1.5 flex flex-col gap-0.5 z-50 text-[12px]">
                      {(
                        [
                          { id: 'amplo', title: 'Amplo', sub: 'Menu e painel visíveis' },
                          { id: 'compacto', title: 'Compacto', sub: 'Menu só com ícones' },
                          { id: 'foco', title: 'Foco (Zen)', sub: 'Só o conteúdo' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setMode(opt.id);
                            setModeDropdownOpen(false);
                          }}
                          className={`flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg text-left transition-colors ${
                            mode === opt.id
                              ? 'bg-surface-secondary text-text-primary font-medium'
                              : 'hover:bg-surface-secondary text-text-secondary'
                          }`}
                        >
// ... [truncado em 180 de 342 linhas para leitura eficiente pelas IAs]
```

### `src/components/shell/DynamicIsland.tsx` (281 linhas)
```tsx
'use client';

import React, { useEffect, useRef } from 'react';
import { useShell } from '@/context/ShellContext';
import { useFinance } from '@/context/FinanceContext';
import { useAgenda } from '@/context/AgendaContext';
import { ISLAND_FIXTURES } from '@/fixtures/islandFixtures';
import { playFeedback } from '@/lib/audioFeedback';
import { usePersonalOS } from '@/context/PersonalOSContext';
import { routeIslandDefault, type ResolvedIslandView } from '@/lib/islandDefaults';

/**
 * Dynamic Island (Desktop) — T4:
 * - Nunca desmonta entre estados ou troca de guias (container e nós de texto persistentes).
 * - Mostra dados reais e úteis do domínio ativo (ex.: em Finanças, fatura mais urgente + selo + Saldo Real).
 * - Respeita prefers-reduced-motion via classes CSS globais.
 */
export function DynamicIsland() {
  const {
    islandState,
    isQuiet,
    setIslandState,
    breakpoint,
    geometry,
    isVoiceActive,
    setVoiceActive,
    islandNotification,
    islandActivity,
    activeRoute,
  } = useShell();

  const { os, version } = usePersonalOS();
  const finance = useFinance();
  const { items: agendaItems } = useAgenda();

  const effectiveNotif = islandNotification || islandActivity;
  const effectiveState = effectiveNotif?.state || islandState;
  const baseFixture = ISLAND_FIXTURES[effectiveState] || ISLAND_FIXTURES.active;

  const domainDefaultFixture: ResolvedIslandView = React.useMemo(() => {
    if (effectiveState !== 'active') {
      return { ...baseFixture, primaryAction: undefined, secondaryAction: undefined };
    }
    return routeIslandDefault(baseFixture, activeRoute, os, {
      finance: {
        bundle: finance.bundle,
        equation: finance.equation,
        cashflow: finance.cashflow,
        radar: finance.radar,
        loading: finance.loading,
        selectedMonth: finance.selectedMonth,
        onOpenCards: () => finance.setActiveTab('cartoes'),
        onOpenFlow: () => finance.setActiveTab('visao'),
      },
      agendaItems,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    effectiveState,
    activeRoute,
    baseFixture,
    os,
    version,
    finance.bundle,
    finance.equation,
    finance.cashflow,
    finance.radar,
    finance.loading,
    finance.selectedMonth,
    agendaItems,
  ]);

  const fixture: ResolvedIslandView = effectiveNotif
    ? {
        ...domainDefaultFixture,
        tag: effectiveNotif.title || effectiveNotif.tag || domainDefaultFixture.tag,
        desc: effectiveNotif.desc || effectiveNotif.description || '',
        timerBadge: effectiveNotif.badge || domainDefaultFixture.timerBadge,
        badgeType:
          effectiveNotif.state === 'error'
            ? 'tertiary'
            : effectiveNotif.state === 'processing'
              ? 'accent'
              : effectiveNotif.state === 'success'
                ? 'support'
                : domainDefaultFixture.badgeType,
        realAction: effectiveNotif.actionLabel && effectiveNotif.onAction
          ? {
              label: effectiveNotif.actionLabel,
              icon: 'arrow_forward',
              variant: 'primary',
              onClick: effectiveNotif.onAction,
            }
          : undefined,
      }
    : domainDefaultFixture;

  const isFocusMode = effectiveState === 'focus' && !effectiveNotif;
  const isCollapsed = effectiveState === 'collapsed' && !effectiveNotif;
  const isMobile = breakpoint === 'mobile';

  // Deduplicação de áudio de transição de estado
  const prevStateRef = useRef(islandState);
  const prevVoiceRef = useRef(isVoiceActive);

  useEffect(() => {
    if (prevStateRef.current !== islandState) {
      const prev = prevStateRef.current;
      prevStateRef.current = islandState;
      if (islandState === 'processing') playFeedback('processing');
      else if (islandState === 'success') playFeedback('success');
      else if (islandState === 'error') playFeedback('error');
      else if (islandState === 'attention') playFeedback('tutor');
      else if (islandState === 'active' && prev === 'idle') playFeedback('open');
    }
  }, [islandState]);

  useEffect(() => {
    if (prevVoiceRef.current !== isVoiceActive) {
      prevVoiceRef.current = isVoiceActive;
      if (isVoiceActive) playFeedback('voice');
    }
  }, [isVoiceActive]);

  const getStateAnimationClass = () => {
    switch (effectiveState) {
      case 'processing':
        return 'island-processing-active';
      case 'attention':
        return 'island-attention-active';
      case 'error':
        return 'island-error-shake';
      case 'success':
        return 'island-success-settle';
      case 'idle':
        return 'living-pulse';
      default:
        return '';
    }
  };

  const getBadgeStyle = () => {
    switch (fixture.badgeType) {
      case 'primary':
        return 'text-[#2E7D6A] dark:text-[#94DFC8] bg-[#94DFC8]/15 border border-[#94DFC8]/35';
      case 'secondary':
        return 'text-[#343A36] dark:text-[#EEFFDB] bg-[#EEFFDB]/60 dark:bg-white/[0.08] border border-border/70';
      case 'accent':
        return 'text-[#9E6F32] dark:text-[#F2CFA0] bg-[#F2CFA0]/15 border border-[#F2CFA0]/35';
      case 'support':
        return 'text-[#1B502C] dark:text-[#ADE4B5] bg-[#ADE4B5]/20 border border-[#ADE4B5]/35';
      case 'tertiary':
        return 'text-[#B95C68] dark:text-[#F0A8B0] bg-[#F0A8B0]/15 border border-[#F0A8B0]/35';
      default:
        return 'text-text-muted bg-surface-secondary border border-border/60';
    }
  };

  const getIndicatorColor = () => {
    if (effectiveState === 'processing' || effectiveState === 'attention') return 'bg-[#F2CFA0]';
    if (effectiveState === 'error' || fixture.badgeType === 'tertiary') return 'bg-[#F0A8B0]';
    return 'bg-[#94DFC8]';
  };

  const showDesc = Boolean(fixture.desc && !isFocusMode && !isCollapsed && !isMobile);
  const showBadge = Boolean(fixture.timerBadge && !isFocusMode && !isCollapsed);
  const showAction = Boolean(!isMobile && !isFocusMode && !isCollapsed && fixture.realAction);
  const showTitle = !isCollapsed;
  // Quando ambos os painéis estão abertos em 1280px (~700px de cabeçalho útil),
  // oculta a descrição longa até 2xl para a Island nunca encostar nos ícones de busca/tema.
  const descVisibilityClass = geometry.isContextVisible ? 'hidden 2xl:flex' : 'hidden xl:flex';

  return (
    <div className="justify-self-center z-10 max-w-full min-w-0" id="island-wrapper">
      <div
        id="island-capsule"
        role="status"
        aria-live="polite"
        aria-label={isVoiceActive ? 'Modo de voz ativo — clique para encerrar' : `Island: ${fixture.tag}`}
        title={isVoiceActive ? 'Encerrar modo de voz' : fixture.desc || fixture.tag}
        className={`island-fluid-capsule flex items-center bg-surface/95 dark:bg-[#11161C]/95 backdrop-blur-md border border-border/70 dark:border-white/[0.1] rounded-full shadow-island dark:shadow-island-dark hover:border-[#94DFC8]/45 cursor-pointer select-none max-w-full overflow-hidden ${
          isVoiceActive
            ? 'w-11 h-11 min-w-[44px] justify-center p-0 gap-0 bg-medusa-primary/95 border-medusa-primary'
            : isCollapsed
              ? 'w-[34px] h-[34px] min-w-[34px] justify-center p-0 gap-0'
              : 'px-3 py-1.5 gap-1.5 sm:gap-2 min-w-[120px]'
        } ${isQuiet ? 'island-quiet' : ''} ${isVoiceActive ? 'island-voice-active' : getStateAnimationClass()}`}
        onClick={() => {
          if (isVoiceActive) {
            setVoiceActive(false);
          } else if (fixture.realAction) {
            fixture.realAction.onClick();
          } else if (effectiveNotif?.onAction) {
            effectiveNotif.onAction();
          } else if (isCollapsed) {
            setIslandState('active');
          }
        }}
      >
        {isVoiceActive ? (
          <span className="material-symbols-outlined text-[19px] text-[#1C2420]" aria-hidden="true">
            mic
          </span>
        ) : (
          <>
            {/* Indicador semântico persistente */}
            <span className="relative flex items-center justify-center h-2 w-2 flex-shrink-0" aria-hidden="true">
              <span
                className={`inline-flex rounded-full h-2 w-2 transition-colors duration-200 ${getIndicatorColor()} ${
                  effectiveState === 'processing' || effectiveState === 'idle' ? 'living-pulse' : ''
                }`}
              />
            </span>

            {/* Grupo de Título + Contexto útil (visível a partir de lg / 1024px — nunca escondido até 2xl!) */}
            <div
              className={`island-collapsible flex items-center gap-1.5 text-[12px] sm:text-[12.5px] overflow-hidden ${
                showTitle ? 'island-item-in max-w-[440px]' : 'island-item-out max-w-0 pointer-events-none'
              }`}
              id="island-title-group"
// ... [truncado em 220 de 281 linhas para leitura eficiente pelas IAs]
```

### `src/components/shell/ContextPanel.tsx` (196 linhas)
```tsx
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
```

### `src/lib/islandDefaults.ts` (248 linhas)
```ts
/**
 * Fonte única da Dynamic Island (Desktop + Mobile) quando não há notificação/atividade transitória.
 * Regra T4: mostra APENAS dados reais do domínio ativo (zero fixture falsa, zero botão "Concluir" falso).
 */
import type { IslandFixture } from '@/types/shell';
import type { PersonalOS } from '@/foundation/runtime/personalOS';
import type {
  DueRadarItem,
  FinanceBundle,
  MonthlyCashflowIntelligence,
  RealEquationResult,
} from '@/lib/finance/types';
import type { AgendaItem } from '@/types/agenda';

export interface IslandDomainContext {
  finance?: {
    bundle: FinanceBundle | null;
    equation: RealEquationResult | null;
    cashflow: MonthlyCashflowIntelligence | null;
    radar: DueRadarItem[];
    loading: boolean;
    selectedMonth: string;
    onOpenCards?: () => void;
    onOpenFlow?: () => void;
  };
  agendaItems?: AgendaItem[];
}

export interface ResolvedIslandView extends IslandFixture {
  realAction?: {
    label: string;
    icon?: string;
    variant: 'primary' | 'accent' | 'tertiary' | 'secondary';
    onClick: () => void;
  };
}

function minutesBetween(fromIso: string, toIso: string): number {
  return Math.max(0, Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 60000));
}

function brlShort(val: number, showSign = false): string {
  const neg = val < 0;
  const abs = Math.abs(val);
  const formatted = abs.toLocaleString('pt-BR', {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  const sign = neg ? '-' : showSign && val > 0 ? '+' : '';
  return `${sign}R$ ${formatted}`;
}

export function routeIslandDefault(
  base: IslandFixture,
  route: string,
  os: PersonalOS,
  ctx?: IslandDomainContext,
): ResolvedIslandView {
  // Limpa ações genéricas falsas de fixture ("Concluir" / "Pausar") por padrão
  const cleanBase: ResolvedIslandView = {
    ...base,
    primaryAction: undefined,
    secondaryAction: undefined,
  };

  switch (route) {
    case 'financas': {
      const fin = ctx?.finance;
      if (!fin || fin.loading || !fin.bundle || !fin.equation) {
        return {
          ...cleanBase,
          tag: 'Finanças',
          desc: 'Carregando...',
          timerBadge: '...',
          badgeType: 'muted',
        };
      }

      const { bundle, equation, cashflow, radar, selectedMonth, onOpenCards, onOpenFlow } = fin;
      const cardById = new Map(bundle.creditCards.map((c) => [c.id, c]));

      // Calcula faturas descobertas do mês atual
      const availableForInvoices = Math.max(
        0,
        Math.round((equation.entradas - equation.fixos - equation.variaveis - equation.parcelaDivida) * 100) / 100,
      );
      const openInvoices = bundle.invoices
        .filter((i) => i.reference_month === selectedMonth && i.status !== 'paga' && i.amount > 0)
        .sort((a, b) => (a.due_date || '').localeCompare(b.due_date || ''));

      let running = 0;
      const uncoveredInvoices = openInvoices.filter((inv) => {
        running = Math.round((running + inv.amount) * 100) / 100;
        return running > availableForInvoices;
      });

      const urgentInvoice = uncoveredInvoices[0] || openInvoices[0];
      if (urgentInvoice) {
        const card = cardById.get(urgentInvoice.card_id);
        const isUncovered = uncoveredInvoices.some((u) => u.id === urgentInvoice.id);
        const dueDay = urgentInvoice.due_date ? Number(urgentInvoice.due_date.slice(8, 10)) : card?.due_day || 25;
        const payNote =
          card?.planned_pay_day && card.planned_pay_day !== dueDay
            ? `vence dia ${dueDay} → paga dia ${card.planned_pay_day}`
            : `vence dia ${dueDay}`;

        return {
          ...cleanBase,
          tag: `${card?.name || 'Fatura'} ${brlShort(urgentInvoice.amount)}`,
          desc: `${payNote} · Saldo ${brlShort(equation.saldoReal, true)}`,
          timerBadge: isUncovered ? 'SEM CAIXA' : equation.isNegative ? 'ATENÇÃO' : 'COBERTA',
          badgeType: isUncovered ? 'tertiary' : equation.isNegative ? 'accent' : 'primary',
          realAction: onOpenCards
            ? { label: 'Faturas', icon: 'credit_card', variant: isUncovered ? 'tertiary' : 'secondary', onClick: onOpenCards }
            : undefined,
        };
      }

      const nextRadar = radar[0];
      if (nextRadar) {
        return {
          ...cleanBase,
          tag: `Saldo ${brlShort(equation.saldoReal, true)}`,
          desc: `Próximo: ${nextRadar.title} (${brlShort(nextRadar.amount)})`,
          timerBadge: nextRadar.daysUntilDue === 0 ? 'HOJE' : `EM ${nextRadar.daysUntilDue}D`,
          badgeType: nextRadar.isUrgent ? 'accent' : 'primary',
          realAction: onOpenFlow
            ? { label: 'Fluxo', icon: 'timeline', variant: 'secondary', onClick: onOpenFlow }
            : undefined,
        };
      }

      return {
        ...cleanBase,
        tag: `Saldo ${brlShort(equation.saldoReal, true)}`,
        desc:
          cashflow?.tightestDay != null && cashflow.lowestBalance < 0
            ? `Menor saldo dia ${String(cashflow.tightestDay).padStart(2, '0')} (${brlShort(cashflow.lowestBalance)})`
            : 'Faturas do mês em dia',
        timerBadge: equation.isNegative ? 'DÉFICIT' : 'EM DIA',
        badgeType: equation.isNegative ? 'tertiary' : 'primary',
      };
    }

    case 'corpo': {
      const sessions = os.body.sessions();
      return {
        ...cleanBase,
        tag: 'Corpo',
        desc: sessions.length ? `${sessions.length} treino(s) registrado(s)` : 'Nenhum treino registrado ainda',
        timerBadge: sessions.length ? `${sessions[0].startedAt.slice(8, 10)}/${sessions[0].startedAt.slice(5, 7)}` : 'SEM REGISTRO',
        badgeType: 'secondary',
      };
    }

    case 'guardian': {
      const pending = os.actionViews(100).filter((a) => a.state === 'aguardando_aprovacao').length;
      return {
        ...cleanBase,
        tag: 'Guardian',
        desc: pending ? `${pending} ação(ões) aguardando aprovação` : 'Cofre protegido · sem pendências',
        timerBadge: pending ? `${pending} PENDENTE${pending > 1 ? 'S' : ''}` : 'EM DIA',
        badgeType: pending ? 'accent' : 'primary',
      };
    }

    case 'espiritual': {
      const presence = os.spiritual.presence();
      return {
        ...cleanBase,
        tag: 'Espiritual',
        desc: presence.message,
        timerBadge: presence.presentToday ? 'PRESENTE' : 'HOJE',
        badgeType: 'accent',
      };
    }

    case 'educacao': {
      return {
        ...cleanBase,
        tag: 'Educação',
        desc: 'ADM · ENEM · Inglês A2–B1 prontos',
        timerBadge: 'ESTUDO',
        badgeType: 'primary',
      };
    }

    case 'email': {
      return {
        ...cleanBase,
        tag: 'E-mail',
        desc: 'Triagem de prioridades ativa',
        timerBadge: 'INBOX',
        badgeType: 'secondary',
      };
    }

    default: {
      // Hoje, Agenda, Progresso: lê primeiro a Agenda real do dia (inclui Radar de Finanças!)
      const todayIso = new Date().toISOString().slice(0, 10);
      const liveToday = (ctx?.agendaItems || [])
        .filter((it) => it.date === todayIso && it.status !== 'cancelled' && it.status !== 'completed')
        .sort((a, b) => (a.startTime || '99:99').localeCompare(b.startTime || '99:99'));

      if (liveToday.length > 0) {
        const next = liveToday[0];
        return {
          ...cleanBase,
          tag: next.title.length > 26 ? `${next.title.slice(0, 26)}…` : next.title,
          desc: `${liveToday.length} compromisso(s) hoje`,
          timerBadge: next.startTime || 'HOJE',
          badgeType: next.domain === 'finance' ? 'accent' : 'primary',
        };
      }

      const today = os.todayContext();
      const data = today.status === 'ready' || today.status === 'partial' ? today.data : undefined;
      const now = os.now();
      if (data?.agora) {
        const left = data.agora.endIso ? minutesBetween(now, data.agora.endIso) : undefined;
        return {
          ...cleanBase,
          tag: data.agora.title,
          desc: 'Em andamento agora',
          timerBadge: left !== undefined ? `${left} min` : 'AGORA',
          badgeType: 'primary',
        };
      }
      if (data?.proximo) {
        const m = data.proximo.minutesUntilStart;
        return {
          ...cleanBase,
          tag: data.proximo.title,
          desc: 'Próximo na fila',
          timerBadge: m !== undefined ? `em ${m} min` : 'HOJE',
          badgeType: 'secondary',
        };
      }
      return {
        ...cleanBase,
        tag: route === 'agenda' ? 'Agenda' : 'Hoje',
        desc: 'Nenhum compromisso pendente hoje',
        timerBadge: 'LIVRE',
        badgeType: 'secondary',
      };
    }
  }
}
```

### `src/fixtures/islandFixtures.ts` (168 linhas)
```ts
/**
 * ==============================================================================
 * MEDUSA SHELL V2 — ISLAND DEMONSTRATION FIXTURES (SHELL V2 CLOSED CATALOG)
 * ==============================================================================
 * NOTA DE ARQUITETURA:
 * Os textos e estados abaixo ("Física Quântica", "Refinamento Arquitetural",
 * "Sessão Concluída", "Síntese Diária", etc.) são ESTRITAMENTE FIXTURES DEMONSTRATIVOS
 * do Shell V2 nesta etapa de fundação visual.
 * 
 * NÃO representam modelos de domínio ou lógicas de estudo ativas.
 * O catálogo abaixo é rigorosamente fechado em exatamente 10 estados canônicos.
 * ==============================================================================
 */

import { IslandFixture, IslandState } from '@/types/shell';

export const ISLAND_FIXTURES: Record<IslandState, IslandFixture> = {
  idle: {
    state: 'idle',
    num: 1,
    label: 'Idle',
    signature: '[ • Hoje ]',
    tag: 'Hoje',
    desc: 'Ciclo 03 · Tudo em dia',
    timerBadge: 'Pronto',
    badgeType: 'primary',
    primaryAction: {
      label: 'Iniciar',
      variant: 'primary',
    },
    returnBehavior: 'Persistente',
  },
  context: {
    state: 'context',
    num: 2,
    label: 'Context',
    signature: '[ Estudo · ADM ]',
    tag: 'Estudo',
    desc: 'Administração',
    timerBadge: 'Ativo',
    badgeType: 'secondary',
    primaryAction: {
      label: 'Ver',
      variant: 'secondary',
    },
    returnBehavior: 'Ao navegar',
  },
  active: {
    state: 'active',
    num: 3,
    label: 'Active',
    signature: '[ ● Física · 32m | Pausar | Concluir ]',
    tag: 'Foco Contínuo',
    desc: 'Revisão de Rotina',
    timerBadge: '32 min',
    badgeType: 'primary',
    secondaryAction: {
      label: 'Pausar',
      variant: 'ghost',
    },
    primaryAction: {
      label: 'Concluir',
      icon: 'check',
      variant: 'primary',
    },
    returnBehavior: 'Sessão em curso',
  },
  processing: {
    state: 'processing',
    num: 4,
    label: 'Processing',
    signature: '[ Sincronizando... ]',
    tag: 'Sincronizando',
    desc: 'Gravando na nuvem pessoal',
    timerBadge: '...',
    badgeType: 'accent',
    returnBehavior: 'Auto (800ms)',
  },
  success: {
    state: 'success',
    num: 5,
    label: 'Success',
    signature: '[ ✓ Sessão Concluída ]',
    tag: 'Sessão Concluída',
    desc: '32m registrados no Ciclo',
    timerBadge: '✓ 100%',
    badgeType: 'support',
    returnBehavior: 'Retorno 3s',
  },
  attention: {
    state: 'attention',
    num: 6,
    label: 'Attention',
    signature: '[ Alinhamento em 15m ]',
    tag: 'Alinhamento Iminente',
    desc: 'Início em 15 minutos',
    timerBadge: '14:30',
    badgeType: 'accent',
    primaryAction: {
      label: 'Abrir',
      variant: 'accent',
    },
    returnBehavior: 'Ao dispensar',
  },
  error: {
    state: 'error',
    num: 7,
    label: 'Error',
    signature: '[ ! Falha de Sync · Tentar ]',
    tag: 'Aviso de Sincronia',
    desc: 'Reconectando rede...',
    timerBadge: '!',
    badgeType: 'tertiary',
    primaryAction: {
      label: 'Repetir',
      variant: 'tertiary',
    },
    returnBehavior: 'Manual',
  },
  summary: {
    state: 'summary',
    num: 8,
    label: 'Summary',
    signature: '[ 3/4 Blocos Feitos · Próximo 14h ]',
    tag: 'Síntese Diária',
    desc: '3 de 4 Blocos Feitos',
    timerBadge: '75%',
    badgeType: 'secondary',
    primaryAction: {
      label: 'Ver',
      variant: 'secondary',
    },
    returnBehavior: 'Ao clicar',
  },
  focus: {
    state: 'focus',
    num: 9,
    label: 'Focus (Zen)',
    signature: '[ ● Foco · Estudo ]',
    tag: '● Em Estudo',
// ... [truncado em 140 de 168 linhas para leitura eficiente pelas IAs]
```


# BLOCO DE CÓDIGO: HOJE_MAPS

### `src/components/hoje/HojeContainer.tsx` (1178 linhas)
```tsx
'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { IaHubV2LivePanel } from '@/components/conselho/IaHubV2LivePanel';
import { MapaTrajetoHojeCard } from './MapaTrajetoHojeCard';
import { trackMedusaSignal, useDomainDwell } from '@/lib/learning/medusaLearner';

type HojeTab = 'visao' | 'conselho' | 'tarefas';
type TaskCategory = 'todas' | 'atrasadas' | 'estudo' | 'trabalho' | 'saude' | 'financas' | 'pessoal';

interface GoogleTaskItem {
  id: string;
  title: string;
  notes?: string | null;
  due_iso: string | null;
  status: string;
}

interface CockpitData {
  ok: boolean;
  now: {
    greeting: string;
    dayContextLabel: string;
    todayIso: string;
    brtHour: number;
    isFridayCiee: boolean;
  };
  agenda: {
    nextEvent: { id: string; title: string; timeLabel: string; location: string | null; allDay: boolean } | null;
    todayEvents: Array<{ id: string; title: string; timeLabel: string; location: string | null; allDay: boolean }>;
    openTasks: GoogleTaskItem[];
  };
  money: {
    freeCash: number | null;
    urgentInvoices: Array<{ id: string; cardName: string; amount: number; dueDate: string; daysLeft: number }>;
    recentPhoneExpenses: Array<{
      id: string;
      bank_name: string;
      merchant: string;
      amount: number;
      remaining_free_cash: number | null;
      status: string;
      detected_at: string;
    }>;
    referenceMonth: string;
  };
  energy: {
    hasWatchData: boolean;
    steps: number;
    sleepMinutes: number;
    activeCalories: number;
    avgHeartRate: number | null;
    watchUpdatedAt: string | null;
    waterMl: number;
    waterGoalMl: number;
  };
  phone: {
    connected: boolean;
    placeLabel: string | null;
    batteryPct: number | null;
    isCharging: boolean;
    lastSeenAt: string | null;
  };
  attention: {
    studyMission: { title: string; durationLabel: string; subtitle: string };
    focus: { active: boolean; state: 'idle' | 'pending' | 'applied'; reason: string | null; ackedAt: string | null };
    screenTime: {
      hasData: boolean;
      tiktokMinutes: number;
      instagramMinutes: number;
      youtubeMinutes: number;
      limitMinutes: number;
      shieldActive: boolean;
      updatedAt: string | null;
    };
  };
  insights: Array<{
    id: string;
    tone: 'mint' | 'peach' | 'blush' | 'lavender' | 'sky';
    urgent?: boolean;
    title: string;
    detail: string;
  }>;
}

const CATEGORY_META: Record<Exclude<TaskCategory, 'todas' | 'atrasadas'>, { label: string; color: string }> = {
  estudo: { label: 'Estudo', color: 'bg-[#C6B7F5]/25 text-[#5D499E] dark:text-[#C6B7F5]' },
  trabalho: { label: 'Trabalho', color: 'bg-[#9ACBF5]/25 text-[#2A5E8A] dark:text-[#9ACBF5]' },
  saude: { label: 'Saúde & Hábitos', color: 'bg-[#94DFC8]/25 text-[#246657] dark:text-[#94DFC8]' },
  financas: { label: 'Finanças', color: 'bg-[#F2CFA0]/30 text-[#8A5D24] dark:text-[#F2CFA0]' },
  pessoal: { label: 'Pessoal', color: 'bg-surface-secondary text-text-secondary' },
};

function classifyTask(title: string, notes?: string | null): Exclude<TaskCategory, 'todas' | 'atrasadas'> {
  const hay = `${title} ${notes || ''}`.toLowerCase();
  if (/(enem|prova|faculdade|cruzeiro|fgv|senac|senai|coursera|ciee|est[aá]gio|mackenzie|objetivo|redaç|psicologia|gest[aã]o|adm|estudo)/.test(hay)) {
    return 'estudo';
  }
  if (/(toppan|inapel|akson|reuni[aã]o|ordem de servi[çc]o|fiscal|holerite|trabalho)/.test(hay)) {
    return 'trabalho';
  }
  if (/(exame|m[eé]dico|[aá]gua|garrafa|deus|ora[çc][aã]o|treino|academia|sono|sa[uú]de|hplus)/.test(hay)) {
    return 'saude';
  }
  if (/(fatura|banco|inter|nubank|picpay|boleto|pagar|dinheiro|sal[aá]rio|tim|d[ií]vida|conta)/.test(hay)) {
    return 'financas';
  }
  return 'pessoal';
}

function formatBrl(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatSleep(minutes: number): string {
  if (!minutes || minutes <= 0) return '—';
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`;
}

function formatRelativeTime(iso: string | null): string {
  if (!iso) return 'Aguardando';
  const diffMin = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (diffMin < 1) return 'Agora';
  if (diffMin < 60) return `Há ${diffMin}m`;
  const h = Math.floor(diffMin / 60);
  return h < 24 ? `Há ${h}h` : 'Ontem';
}

export function HojeContainer() {
  const { setActiveRoute, triggerIslandNotification, toggleQuiet, setIslandActivity } = useShell();
  useDomainDwell('hoje', 'visao_hoje');

  const [tab, setTab] = useState<HojeTab>('visao');
  const [mapStageOpen, setMapStageOpen] = useState(false);
  const [mapInitialDest, setMapInitialDest] = useState<string | undefined>(undefined);

  const [data, setData] = useState<CockpitData | null>(null);
  const [loading, setLoading] = useState(true);
  const [weatherTemp, setWeatherTemp] = useState<number | null>(null);
  const [weatherLabel, setWeatherLabel] = useState<string | null>(null);
  const [hideMoney, setHideMoney] = useState(false);
  const [dismissedInsights, setDismissedInsights] = useState<Set<string>>(new Set());

  // Google Tasks 2-vias (adicionar, editar, concluir, excluir e categorizar!)
  const [taskCat, setTaskCat] = useState<TaskCategory>('todas');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDue, setNewTaskDue] = useState('');
  const [creatingTask, setCreatingTask] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDue, setEditDue] = useState('');

  // Voz pré-carregada instantânea
  const [playingBriefing, setPlayingBriefing] = useState(false);
  const preloadedAudioUrlRef = useRef<string | null>(null);
  const briefingAudioRef = useRef<HTMLAudioElement | null>(null);

  const [togglingFocus, setTogglingFocus] = useState(false);
  const [addingWater, setAddingWater] = useState(false);
  const [undoBusyId, setUndoBusyId] = useState<string | null>(null);
  const [quickDestInput, setQuickDestInput] = useState('');

  const loadCockpit = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/hoje/cockpit', { cache: 'no-store' });
      const json = (await res.json()) as CockpitData;
      if (res.ok && json.ok) setData(json);
    } catch {
      // mantém estado atual
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCockpit(false);
    const timer = setInterval(() => void loadCockpit(true), 25_000);
    return () => clearInterval(timer);
  }, [loadCockpit]);

  useEffect(() => {
    const onOpenRoute = (ev: Event) => {
      const custom = ev as CustomEvent<{ destination?: string }>;
      setTab('visao');
      if (custom.detail?.destination) setMapInitialDest(custom.detail.destination);
      setMapStageOpen(true);
    };
    window.addEventListener('medusa:open-route', onOpenRoute);
    return () => window.removeEventListener('medusa:open-route', onOpenRoute);
  }, []);

  // Pré-carregamento silencioso da voz Gemini
  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      try {
        const res = await fetch('/api/android/briefing?format=audio', { cache: 'no-store' });
        if (!alive || !res.ok) return;
        const blob = await res.blob();
        if (!alive || blob.size < 500) return;
        preloadedAudioUrlRef.current = URL.createObjectURL(blob);
      } catch {}
    }, 1200);
    return () => {
      alive = false;
      clearTimeout(t);
      if (preloadedAudioUrlRef.current) {
        URL.revokeObjectURL(preloadedAudioUrlRef.current);
        preloadedAudioUrlRef.current = null;
      }
      try {
        briefingAudioRef.current?.pause();
      } catch {}
    };
  }, []);

  useEffect(() => {
    fetch('/api/clima')
      .then((r) => r.json())
      .then((c: { temp?: number; tempC?: number; description?: string; condition?: string }) => {
        const t = c.temp ?? c.tempC;
        const desc = c.description || c.condition || '';
        if (typeof t === 'number') {
          setWeatherTemp(t);
          setWeatherLabel(`${Math.round(t)}°C${desc ? ` · ${desc}` : ''}`);
        }
      })
      .catch(() => null);
  }, []);

  // Operações 2-vias reais no Google Tasks!
  const handleCreateGoogleTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || creatingTask) return;
    setCreatingTask(true);
    playFeedback('action');
    try {
      const res = await fetch('/api/google/tasks/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          title: newTaskTitle.trim(),
          dueDate: newTaskDue || null,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        triggerIslandNotification({
          title: 'Erro ao criar no Google Tasks',
          desc: json.error || 'Verifique sua conexão Google.',
          state: 'error',
          durationMs: 4000,
        });
        return;
      }
// ... [truncado em 260 de 1178 linhas para leitura eficiente pelas IAs]
```

### `src/components/hoje/TodayContextPanel.tsx` (232 linhas)
```tsx
'use client';

import React, { useEffect, useState } from 'react';
import { ContextPanelSection } from '@/components/shell/ContextPanelSection';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { trackMedusaSignal } from '@/lib/learning/medusaLearner';

interface PanelCockpit {
  agenda: {
    nextEvent: { id: string; title: string; timeLabel: string; location: string | null } | null;
    todayEvents: Array<{ id: string; title: string; timeLabel: string }>;
    openTasks: Array<{ id: string; title: string }>;
  };
  energy: {
    waterMl: number;
    waterGoalMl: number;
    hasWatchData: boolean;
    steps: number;
  };
  phone: {
    connected: boolean;
    placeLabel: string | null;
    batteryPct: number | null;
  };
}

interface LearnedProfile {
  totalSignals: number;
  topDomains: Array<{ domain: string; count: number }>;
  peakHourBrt: number | null;
}

interface ContextualTip {
  key: string;
  title: string;
  subtitle: string;
  searchQuery: string;
}

const DOMAIN_NAMES: Record<string, string> = {
  hoje: 'Hoje',
  financas: 'Finanças',
  educacao: 'Educação',
  maps: 'Trajetos',
  agenda: 'Agenda',
  conselho: 'Conselho',
};

/**
 * Painel lateral complementar da guia HOJE:
 * 100% alimentado por dados reais (Google Agenda, Google Tasks, Aprendizado Vivo e Sugestão Contextual).
 * Zero fixtures, zero dados falsos!
 */
export function TodayContextPanel() {
  const { setActiveRoute, triggerIslandNotification } = useShell();
  const [cockpit, setCockpit] = useState<PanelCockpit | null>(null);
  const [learned, setLearned] = useState<LearnedProfile | null>(null);
  const [tip, setTip] = useState<ContextualTip | null>(null);
  const [tipClosed, setTipClosed] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([
      fetch('/api/hoje/cockpit', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/api/learning/signal', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/api/maps/places?mode=saved', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([c, l, m]) => {
      if (!alive) return;
      if (c?.ok) setCockpit(c);
      if (l?.ok) setLearned(l);
      if (m?.ok && m.contextualTip) setTip(m.contextualTip);
    });
    return () => {
      alive = false;
    };
  }, []);

  const handleQuickWater = async () => {
    playFeedback('action');
    trackMedusaSignal('click', 'hoje', 'panel_water_250');
    const res = await fetch('/api/hoje/water', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ addMl: 250 }),
    }).catch(() => null);
    const json = res && res.ok ? await res.json().catch(() => null) : null;
    if (json?.ok && typeof json.waterMl === 'number') {
      setCockpit((prev) =>
        prev ? { ...prev, energy: { ...prev.energy, waterMl: json.waterMl } } : prev,
      );
      triggerIslandNotification({
        title: '+250 ml registrados',
        desc: `Água hoje: ${(json.waterMl / 1000).toFixed(2).replace('.', ',')} L`,
        state: 'success',
        durationMs: 2500,
      });
    }
  };

  const todayEvents = cockpit?.agenda.todayEvents ?? [];
  const nextEvent = cockpit?.agenda.nextEvent;
  const openTasksCount = cockpit?.agenda.openTasks.length ?? 0;

  return (
    <>
      {/* 1. Cronograma real de hoje (complementa o card compacto do palco) */}
      <ContextPanelSection
        label="Linha do Dia"
        rightSlot={
          <span className="text-[10.5px] text-text-muted">
            {todayEvents.length > 0 ? `${todayEvents.length} hoje` : 'Livre'}
          </span>
        }
      >
        {todayEvents.length > 0 ? (
          <div className="space-y-1.5">
            {todayEvents.slice(0, 5).map((ev) => {
              const isNext = nextEvent?.id === ev.id;
              return (
                <div
                  key={ev.id}
                  className={`px-2.5 py-1.5 rounded-xl text-[12px] flex items-center justify-between gap-2 ${
                    isNext
                      ? 'bg-[#9ACBF5]/18 border border-[#9ACBF5]/45 text-text-primary font-semibold'
                      : 'text-text-secondary'
                  }`}
                >
                  <span className="truncate">{ev.title}</span>
                  <span className="text-[11px] text-text-muted shrink-0 tabular-nums">{ev.timeLabel}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-[12px] text-text-muted">Nenhum compromisso fixo na sua Google Agenda hoje.</p>
        )}
      </ContextPanelSection>

      {/* 2. Sugestão viva (aprende se você aceita ou dispensa!) */}
      {tip && !tipClosed && (
        <ContextPanelSection label="Sugestão pro Momento">
          <div className="p-2.5 rounded-xl bg-[#F2CFA0]/18 border border-[#F2CFA0]/45 space-y-2">
            <div className="text-[12px] font-semibold text-text-primary leading-snug">{tip.title}</div>
            <p className="text-[11px] text-text-secondary leading-snug">{tip.subtitle}</p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  trackMedusaSignal('accept', 'maps', tip.key);
                  window.dispatchEvent(new CustomEvent('medusa:open-route', { detail: { destination: tip.searchQuery } }));
                  setTipClosed(true);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#94DFC8] text-[#10201B] text-[11px] font-semibold"
              >
                Abrir trajeto
              </button>
              <button
                type="button"
                onClick={() => {
                  trackMedusaSignal('dismiss', 'maps', tip.key);
                  setTipClosed(true);
                }}
                className="px-2 py-1 rounded-lg text-[11px] text-text-muted hover:text-text-primary"
              >
                Dispensar
              </button>
            </div>
          </div>
        </ContextPanelSection>
      )}

      {/* 3. Aprendizado Vivo do Medusa */}
      <ContextPanelSection label="Aprendendo com você">
        <div className="space-y-1.5 text-[11.5px] text-text-secondary">
          <div className="flex items-center justify-between">
            <span>Interações registradas</span>
            <strong className="text-text-primary tabular-nums">{learned?.totalSignals ?? 0}</strong>
          </div>
          {learned?.topDomains && learned.topDomains.length > 0 && (
            <div className="flex items-center justify-between gap-2">
              <span>Mais usado</span>
              <span className="px-2 py-0.5 rounded-md bg-[#C6B7F5]/20 text-text-primary font-medium">
                {DOMAIN_NAMES[learned.topDomains[0].domain] || learned.topDomains[0].domain}
              </span>
            </div>
          )}
          {typeof learned?.peakHourBrt === 'number' && (
            <div className="flex items-center justify-between">
              <span>Horário mais ativo</span>
              <strong className="text-text-primary">{String(learned.peakHourBrt).padStart(2, '0')}h</strong>
            </div>
          )}
        </div>
      </ContextPanelSection>

      {/* 4. Ações Rápidas Complementares */}
      <ContextPanelSection label="Atalhos Rápidos" noBorder>
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => void handleQuickWater()}
            className="w-full px-3 py-2 rounded-xl bg-[#9ACBF5]/15 hover:bg-[#9ACBF5]/25 border border-[#9ACBF5]/35 text-left text-[12px] font-medium text-text-primary flex items-center justify-between"
          >
            <span>Registrar +250 ml água</span>
            <span className="text-[11px] text-text-muted tabular-nums">
              {((cockpit?.energy.waterMl ?? 0) / 1000).toFixed(2).replace('.', ',')}L
            </span>
          </button>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('medusa:open-route', { detail: {} }))}
            className="w-full px-3 py-2 rounded-xl bg-surface-secondary/70 hover:bg-surface-secondary border border-border/60 text-left text-[12px] font-medium text-text-primary flex items-center justify-between"
          >
            <span>Trajeto & Mapa no palco</span>
            <span className="material-symbols-outlined text-[15px] text-text-muted">near_me</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveRoute('agenda')}
            className="w-full px-3 py-2 rounded-xl bg-surface-secondary/70 hover:bg-surface-secondary border border-border/60 text-left text-[12px] font-medium text-text-primary flex items-center justify-between"
          >
            <span>Tarefas abertas (Google)</span>
            <span className="px-2 py-0.5 rounded-full bg-[#94DFC8]/20 text-[#2E7D6A] dark:text-[#94DFC8] text-[11px] font-semibold">
              {openTasksCount}
            </span>
          </button>
        </div>
      </ContextPanelSection>
    </>
  );
}
```

### `src/components/hoje/MapaTrajetoHojeCard.tsx` (706 linhas)
```tsx
'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';
import { useShell } from '@/context/ShellContext';
import { trackMedusaSignal } from '@/lib/learning/medusaLearner';
import { speakAsMascot } from '@/components/conselho/MascotesIA';

const HOME_ADDRESS = 'Rua Pastor Luís Gonçalves Albano, Parque Residencial Jundiaí, Jundiaí - SP';

const DEFAULT_PLACES = [
  { label: 'Casa', address: HOME_ADDRESS },
  { label: 'TOPPAN', address: 'Inapel Jundiaí, Jundiaí - SP' },
  { label: 'Faculdade', address: 'Universidade Cruzeiro do Sul, Jundiaí - SP' },
  { label: 'Maxi Shopping', address: 'Maxi Shopping Jundiaí, Av. Antônio Frederico Ozanan, 6000, Jundiaí - SP' },
];

type TravelMode = 'TRANSIT' | 'DRIVE' | 'WALK';

interface PlaceSuggestion {
  label: string;
  secondaryText: string;
  address: string;
  source: 'saved' | 'google_places' | 'photon';
  visitCount?: number;
}

interface SavedPlace {
  id: string;
  label: string;
  address: string;
  visit_count: number;
  is_favorite: boolean;
}

interface RouteTurnStep {
  instruction: string;
  distanceText: string;
  durationText: string;
  travelMode: string;
  transitLine?: string;
  departureStop?: string;
  arrivalStop?: string;
  numStops?: number;
}

interface RouteMetric {
  durationText: string;
  distanceText: string;
  steps: RouteTurnStep[];
  updatedAt: number;
}

interface ContextualTip {
  key: string;
  title: string;
  subtitle: string;
  searchQuery: string;
}

interface MapaTrajetoHojeCardProps {
  weatherTemp?: number | null;
  initialDestination?: string;
  onClose?: () => void;
  prominent?: boolean;
}

export function MapaTrajetoHojeCard({
  weatherTemp,
  initialDestination,
  onClose,
  prominent = false,
}: MapaTrajetoHojeCardProps) {
  const { setIslandActivity, triggerIslandNotification } = useShell();

  const [origin, setOrigin] = useState(HOME_ADDRESS);
  const [originLabel, setOriginLabel] = useState('Casa (GPS)');
  const [editingOrigin, setEditingOrigin] = useState(false);

  const [destination, setDestination] = useState(initialDestination || '');
  const [destinationLabel, setDestinationLabel] = useState(
    initialDestination ? initialDestination.split(',')[0] : '',
  );
  const [mode, setMode] = useState<TravelMode>('TRANSIT');
  const [locating, setLocating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [metric, setMetric] = useState<RouteMetric | null>(null);
  const [routeActive, setRouteActive] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [liveGpsWatching, setLiveGpsWatching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [phoneLoc, setPhoneLoc] = useState<{
    latitude: number;
    longitude: number;
    place_label?: string | null;
  } | null>(null);

  // Autocomplete em Jundiaí (funciona tanto no Destino quanto na Origem se aberta!)
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [activeField, setActiveField] = useState<'dest' | 'origin' | null>(null);
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [savedPlaces, setSavedPlaces] = useState<SavedPlace[]>([]);
  const [contextualTip, setContextualTip] = useState<ContextualTip | null>(null);
  const [tipDismissed, setTipDismissed] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const watchIdRef = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/android/location', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!alive || !data?.ok || !data.location) return;
        setPhoneLoc(data.location);
        if (Number.isFinite(data.location.latitude) && Number.isFinite(data.location.longitude)) {
          setOrigin(`${Number(data.location.latitude).toFixed(6)}, ${Number(data.location.longitude).toFixed(6)}`);
          setOriginLabel(`${data.location.place_label || 'Sua localização'} (GPS)`);
        }
      })
      .catch(() => null);

    const tempQuery = typeof weatherTemp === 'number' ? `&temp=${Math.round(weatherTemp)}` : '';
    fetch(`/api/maps/places?mode=saved${tempQuery}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!alive || !data?.ok) return;
        if (Array.isArray(data.savedPlaces)) setSavedPlaces(data.savedPlaces);
        if (data.contextualTip) setContextualTip(data.contextualTip);
      })
      .catch(() => null);

    return () => {
      alive = false;
      if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [weatherTemp]);

  const queryPlaces = (raw: string, field: 'dest' | 'origin') => {
    if (field === 'dest') {
      setDestination(raw);
      setDestinationLabel(raw.split(',')[0]);
    } else {
      setOrigin(raw);
      setOriginLabel(raw.split(',')[0] || 'Origem');
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = raw.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setActiveField(null);
      return;
    }

    setActiveField(field);
    debounceRef.current = setTimeout(async () => {
      setSearchingPlaces(true);
      try {
        const latQ = phoneLoc?.latitude ? `&lat=${phoneLoc.latitude}&lng=${phoneLoc.longitude}` : '';
        const res = await fetch(`/api/maps/places?q=${encodeURIComponent(trimmed)}${latQ}`, { cache: 'no-store' });
        const data = await res.json();
        if (res.ok && data.ok && Array.isArray(data.suggestions)) {
          setSuggestions(data.suggestions);
        }
      } catch {
        setSuggestions([]);
      } finally {
        setSearchingPlaces(false);
      }
    }, 220);
  };

  const speakStep = useCallback((step: RouteTurnStep, stepNumber: number, total: number) => {
    const clean = step.instruction.replace(/<[^>]+>/g, '');
    const extra = step.distanceText ? `, por ${step.distanceText}` : '';
    speakAsMascot(
      'gemini',
      `Passo ${stepNumber} de ${total}: ${clean}${extra}.`,
      undefined,
      'maps-step-voice',
    );
  }, []);

  const calculateRoute = useCallback(
    async (overrideDest?: string, overrideLabel?: string, autoStartLive = false) => {
      const targetDest = (overrideDest ?? destination).trim();
      const targetLabel = (overrideLabel ?? destinationLabel) || targetDest.split(',')[0];
      if (!origin.trim() || !targetDest) {
        setError('Digite para onde você quer ir.');
        return;
      }

      setLoading(true);
      setError(null);
      setActiveField(null);
      playFeedback('action');

      try {
        const res = await fetch('/api/routes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            origin: origin.trim(),
            destination: targetDest,
            travelMode: mode,
            includeSteps: true,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data?.ok) {
          setError(data?.error || 'Não foi possível calcular o trajeto agora.');
          return;
        }

        const steps: RouteTurnStep[] = Array.isArray(data.steps) ? data.steps : [];
        const entry: RouteMetric = {
          durationText: String(data.durationText || '—'),
          distanceText: String(data.distanceText || '—'),
          steps,
          updatedAt: Date.now(),
        };
        setMetric(entry);
        setActiveStepIdx(0);
        playFeedback('success');

        void fetch('/api/maps/places', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ label: targetLabel, address: targetDest }),
        }).catch(() => null);
        trackMedusaSignal('place_visit', 'maps', targetLabel, { metadata: { address: targetDest, mode } });

        if (autoStartLive) {
          setRouteActive(true);
          const modeLabel = mode === 'TRANSIT' ? 'ônibus' : mode === 'WALK' ? 'a pé' : 'carro';
          const firstInstr = steps[0]?.instruction || `Siga rumo a ${targetLabel}`;
          setIslandActivity({
            title: `Em rota · ${targetLabel}`,
            desc: `${entry.durationText} · ${firstInstr.slice(0, 48)}`,
            badge: 'AO VIVO',
            state: 'active',
          });
          triggerIslandNotification({
            title: `Trajeto ao vivo · ${targetLabel}`,
            desc: `${entry.durationText} (${modeLabel}) · ${entry.distanceText}`,
            badge: 'MAPS',
            state: 'success',
            durationMs: 4500,
          });
          speakAsMascot(
            'gemini',
            `Trajeto iniciado para ${targetLabel}. Tempo estimado de ${entry.durationText} de ${modeLabel}. Primeiro passo: ${firstInstr}. Bom caminho, Abimael!`,
            undefined,
            'maps-route-voice',
          );
          trackMedusaSignal('route_start', 'maps', targetLabel, {
            metadata: { mode, duration: entry.durationText },
// ... [truncado em 260 de 706 linhas para leitura eficiente pelas IAs]
```

### `src/app/api/hoje/cockpit/route.ts` (346 linhas)
```ts
import { NextRequest, NextResponse } from 'next/server';
import { FINANCE_OWNER_KEY, loadFinanceBundle, sbRest } from '@/lib/finance/supabaseRest';
import { computeRealEquation, diffDaysIso } from '@/lib/finance/engine';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

interface GoogleEventRow {
  id: string;
  title: string;
  start_iso: string;
  end_iso: string | null;
  location: string | null;
  all_day: boolean;
}

interface GoogleTaskRow {
  id: string;
  title: string;
  notes: string | null;
  due_iso: string | null;
  status: string;
  tasklist_id: string | null;
}

interface HealthRow {
  snapshot_date: string;
  steps_count: number;
  sleep_minutes: number;
  active_calories: number;
  avg_heart_rate: number | null;
  updated_at: string;
}

interface LocationRow {
  latitude: number;
  longitude: number;
  place_label: string | null;
  battery_pct: number | null;
  is_charging: boolean;
  recorded_at: string;
}

interface ScreenTimeRow {
  usage_date: string;
  tiktok_minutes: number;
  instagram_minutes: number;
  youtube_minutes: number;
  limit_minutes: number;
  shield_active: boolean;
  updated_at: string;
}

interface DailyMetricsRow {
  water_ml: number;
  water_goal_ml: number;
  focus_minutes: number;
  updated_at: string;
}

interface ExpenseRow {
  id: string;
  bank_name: string;
  merchant: string;
  amount: number;
  remaining_free_cash: number | null;
  status: string;
  detected_at: string;
}

interface FocusCmdRow {
  id: string;
  command: string;
  duration_minutes: number | null;
  reason: string | null;
  status: string;
  created_at: string;
  acked_at: string | null;
}

/**
 * Cockpit unificado da Nova Guia HOJE (Consenso Gemini + ChatGPT + Claude + Kimi):
 * 100% dados reais do Supabase (Agenda, Tarefas, Finanças, Relógio, GPS, Tempo de Tela, Água, Foco)
 * + Regras de Inteligência Cruzada (Modo Energia Real, Fadiga de Tela, Caixa & Faturas, Ritmo CIEE/TOPPAN).
 */
export async function GET(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  const ownerKey = FINANCE_OWNER_KEY;
  const nowUtc = new Date();
  const nowBrt = new Date(nowUtc.getTime() - 3 * 3600 * 1000);
  const todayIso = nowBrt.toISOString().slice(0, 10);
  const currentMonth = todayIso.slice(0, 7);
  const brtHour = nowBrt.getUTCHours();
  const brtDow = nowBrt.getUTCDay(); // 0=Dom, 1=Seg ... 5=Sex, 6=Sab

  const [
    bundle,
    events,
    tasks,
    healthRows,
    locRows,
    screenRows,
    metricsRows,
    expenseRows,
    focusRows,
    dueCards,
  ] = await Promise.all([
    loadFinanceBundle().catch(() => null),
    sbRest<GoogleEventRow[]>(
      `google_synced_events?owner_key=eq.${encodeURIComponent(ownerKey)}&status=neq.cancelled&start_iso=gte.${todayIso}&start_iso=lte.${todayIso}T23:59:59&order=start_iso.asc&select=id,title,start_iso,end_iso,location,all_day&limit=10`,
    ).catch(() => []),
    sbRest<GoogleTaskRow[]>(
      `google_synced_tasks?owner_key=eq.${encodeURIComponent(ownerKey)}&status=neq.completed&order=due_iso.asc.nullslast&select=id,title,notes,due_iso,status,tasklist_id&limit=60`,
    ).catch(() => []),
    sbRest<HealthRow[]>(
      `android_health_snapshots?owner_key=eq.${encodeURIComponent(ownerKey)}&order=snapshot_date.desc&select=snapshot_date,steps_count,sleep_minutes,active_calories,avg_heart_rate,updated_at&limit=1`,
    ).catch(() => []),
    sbRest<LocationRow[]>(
      `android_device_locations?owner_key=eq.${encodeURIComponent(ownerKey)}&order=recorded_at.desc&select=latitude,longitude,place_label,battery_pct,is_charging,recorded_at&limit=1`,
    ).catch(() => []),
    sbRest<ScreenTimeRow[]>(
      `android_screen_time?owner_key=eq.${encodeURIComponent(ownerKey)}&usage_date=eq.${todayIso}&select=usage_date,tiktok_minutes,instagram_minutes,youtube_minutes,limit_minutes,shield_active,updated_at&limit=1`,
    ).catch(() => []),
    sbRest<DailyMetricsRow[]>(
      `hoje_daily_metrics?owner_key=eq.${encodeURIComponent(ownerKey)}&metric_date=eq.${todayIso}&select=water_ml,water_goal_ml,focus_minutes,updated_at&limit=1`,
    ).catch(() => []),
    sbRest<ExpenseRow[]>(
      `android_pending_expenses?owner_key=eq.${encodeURIComponent(ownerKey)}&status=in.(pending,auto_recorded)&order=detected_at.desc&select=id,bank_name,merchant,amount,remaining_free_cash,status,detected_at&limit=5`,
    ).catch(() => []),
    sbRest<FocusCmdRow[]>(
      `android_focus_commands?owner_key=eq.${encodeURIComponent(ownerKey)}&command=in.(enable_dnd,disable_dnd)&order=created_at.desc&select=id,command,duration_minutes,reason,status,created_at,acked_at&limit=1`,
    ).catch(() => []),
    sbRest<Array<{ id: string }>>(
      `edu_fsrs_cards?owner_key=eq.${encodeURIComponent(ownerKey)}&due=lte.${encodeURIComponent(nowUtc.toISOString())}&select=id&limit=30`,
    ).catch(() => []),
  ]);

  // 1. Turno inteligente real do Abimael
  const isVacation = todayIso >= '2026-12-24' && todayIso <= '2027-01-04';
  const greeting = brtHour < 12 ? 'Bom dia' : brtHour < 18 ? 'Boa tarde' : 'Boa noite';
  let dayContextLabel = 'Rotina livre';
  if (isVacation) {
    dayContextLabel = 'Férias · ritmo leve';
  } else if (brtDow === 5) {
    dayContextLabel = brtHour < 12 ? 'Sexta · CIEE até 12h' : 'Sexta · tarde livre pra fechar a semana';
  } else if (brtDow === 0 || brtDow === 6) {
    dayContextLabel = brtDow === 0 ? 'Domingo · descanso e preparo' : 'Sábado · descanso leve';
  } else {
    dayContextLabel = brtHour < 14 ? 'TOPPAN · saída às 14h' : 'Pós-TOPPAN · foco na faculdade e metas';
  }

  // 2. Agenda real
  const nowHHMM = `${String(brtHour).padStart(2, '0')}:${String(nowBrt.getUTCMinutes()).padStart(2, '0')}`;
  const cleanEvents = (Array.isArray(events) ? events : []).map((ev) => ({
    id: ev.id,
    title: ev.title,
    timeLabel: ev.all_day ? 'Dia todo' : ev.start_iso?.includes('T') ? ev.start_iso.slice(11, 16) : 'Hoje',
    location: ev.location || null,
    allDay: Boolean(ev.all_day),
  }));
  const nextEvent =
    cleanEvents.find((ev) => ev.allDay || ev.timeLabel >= nowHHMM) || cleanEvents[0] || null;

  // 3. Finanças reais + faturas ≤ 5 dias
  const eq = bundle ? computeRealEquation(bundle, currentMonth) : null;
  const urgentInvoices = (bundle?.invoices || [])
    .filter((inv): inv is typeof inv & { due_date: string } => inv.status !== 'paga' && typeof inv.due_date === 'string' && inv.due_date.length >= 10)
    .map((inv) => {
      const daysLeft = diffDaysIso(todayIso, inv.due_date);
      const card = bundle?.creditCards.find((c) => c.id === inv.card_id);
      return {
        id: inv.id,
        cardName: card?.name || 'Cartão',
        amount: Number(inv.amount || 0),
        dueDate: inv.due_date,
        daysLeft,
      };
    })
    .filter((inv) => inv.daysLeft <= 5)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const recentPhoneExpenses = Array.isArray(expenseRows) ? expenseRows : [];

  // 4. Saúde do Relógio + Celular
  const health = Array.isArray(healthRows) && healthRows.length > 0 ? healthRows[0] : null;
  const location = Array.isArray(locRows) && locRows.length > 0 ? locRows[0] : null;
  const screen = Array.isArray(screenRows) && screenRows.length > 0 ? screenRows[0] : null;
  const metrics = Array.isArray(metricsRows) && metricsRows.length > 0 ? metricsRows[0] : null;

  // 5. Foco real com ACK honesto
  const lastFocus = Array.isArray(focusRows) && focusRows.length > 0 ? focusRows[0] : null;
  const focusCreatedMs = lastFocus ? Date.parse(lastFocus.created_at || '') : 0;
  const focusExpired =
    lastFocus?.command === 'enable_dnd' &&
    Number.isFinite(focusCreatedMs) &&
    Date.now() > focusCreatedMs + (lastFocus.duration_minutes || 45) * 60_000;
  const focusActive = Boolean(lastFocus && lastFocus.command === 'enable_dnd' && !focusExpired);
  const focusState: 'idle' | 'pending' | 'applied' = !focusActive
    ? 'idle'
    : lastFocus?.status === 'acked'
      ? 'applied'
      : 'pending';

  // 6. Cruzamentos Inteligentes (Consenso das 4 IAs!)
  const insights: Array<{
    id: string;
    tone: 'mint' | 'peach' | 'blush' | 'lavender' | 'sky';
    urgent?: boolean;
    title: string;
    detail: string;
  }> = [];

  const sleepMin = health?.sleep_minutes ?? 0;
  const shortSleep = sleepMin > 0 && sleepMin < 360; // < 6h
  if (shortSleep) {
    const h = Math.floor(sleepMin / 60);
    const m = sleepMin % 60;
    insights.push({
      id: 'energia-real',
      tone: 'lavender',
      title: `Noite curta (${h}h${String(m).padStart(2, '0')}m) — Modo Manutenção ativo`,
      detail: 'Hoje vale trocar estudo pesado por 20 minutos leves de revisão e ir descansar 30 minutos mais cedo.',
    });
  }

  if (eq && (eq.saldoReal < 0 || urgentInvoices.length > 0)) {
    const firstInv = urgentInvoices[0];
    insights.push({
      id: 'caixa-faturas',
      tone: eq.saldoReal < 0 ? 'blush' : 'peach',
      urgent: true,
      title:
        eq.saldoReal < 0
          ? `Atenção no mês: faltam R$ ${Math.abs(eq.saldoReal).toFixed(2).replace('.', ',')}`
          : `${urgentInvoices.length} fatura(s) vencendo nos próximos dias`,
      detail: firstInv
        ? `${firstInv.cardName} vence ${firstInv.daysLeft <= 0 ? 'hoje' : `em ${firstInv.daysLeft} dia(s)`}. Segure extras até o próximo salário.`
        : 'Revise seus gastos variáveis antes de novas compras.',
    });
  }

  const tiktokMin = screen?.tiktok_minutes ?? 0;
  const instaMin = screen?.instagram_minutes ?? 0;
  const ytMin = screen?.youtube_minutes ?? 0;
  const limitMin = screen?.limit_minutes ?? 60;
  const maxSocial = Math.max(tiktokMin, instaMin, ytMin);

  if (screen && maxSocial >= Math.round(limitMin * 0.8)) {
    insights.push({
      id: 'fadiga-tela',
      tone: 'blush',
      title: `Redes perto ou acima da meta (${maxSocial}m / ${limitMin}m)`,
      detail: 'Ative o Foco em tudo para blindar o celular e o notebook nos próximos 25 minutos.',
// ... [truncado em 260 de 346 linhas para leitura eficiente pelas IAs]
```

### `src/app/api/google/tasks/action/route.ts` (231 linhas)
```ts
import { NextRequest, NextResponse } from 'next/server';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { getValidGoogleAccessToken } from '@/lib/google/googleClient';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

interface SyncedTaskRow {
  id: string;
  external_id: string;
  tasklist_id: string;
  title: string;
  notes: string | null;
  due_iso: string | null;
  status: string;
}

/**
 * Sincronização REAL em 2 vias com o Google Tasks:
 * Tudo que o Abimael cria, edita, conclui ou exclui aqui altera imediatamente
 * no Google Tasks oficial e espelha no Supabase!
 */
export async function POST(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  try {
    const body = (await req.json()) as {
      action?: 'create' | 'toggle_complete' | 'edit' | 'delete';
      taskId?: string;
      title?: string;
      notes?: string;
      dueDate?: string | null; // YYYY-MM-DD
    };

    const action = body.action;
    if (!action || !['create', 'toggle_complete', 'edit', 'delete'].includes(action)) {
      return NextResponse.json({ ok: false, error: 'Ação inválida.' }, { status: 400, headers: NO_STORE });
    }

    const ownerKey = FINANCE_OWNER_KEY;
    const { accessToken } = await getValidGoogleAccessToken(ownerKey);

    if (action === 'create') {
      const title = String(body.title || '').trim().slice(0, 200);
      if (!title) {
        return NextResponse.json({ ok: false, error: 'Título da tarefa obrigatório.' }, { status: 400, headers: NO_STORE });
      }
      const notes = body.notes ? String(body.notes).trim().slice(0, 1000) : undefined;
      const due = body.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)
        ? `${body.dueDate}T00:00:00.000Z`
        : undefined;

      const gRes = await fetch('https://tasks.googleapis.com/tasks/v1/lists/@default/tasks', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title,
          ...(notes ? { notes } : {}),
          ...(due ? { due } : {}),
        }),
      });
      const created = (await gRes.json().catch(() => ({}))) as {
        id?: string;
        title?: string;
        notes?: string;
        due?: string;
        status?: string;
        error?: { message?: string };
      };
      if (!gRes.ok || !created.id) {
        return NextResponse.json(
          { ok: false, error: created.error?.message || `Google Tasks HTTP ${gRes.status}` },
          { status: 502, headers: NO_STORE },
        );
      }

      const dbId = `gtask:${created.id}`;
      await sbRest('google_synced_tasks?on_conflict=id', {
        method: 'POST',
        prefer: 'resolution=merge-duplicates,return=minimal',
        body: {
          id: dbId,
          owner_key: ownerKey,
          external_id: created.id,
          tasklist_id: '@default',
          title: created.title || title,
          notes: created.notes || notes || null,
          due_iso: created.due || due || null,
          status: created.status || 'needsAction',
          updated_at: new Date().toISOString(),
        },
      });

      return NextResponse.json(
        {
          ok: true,
          task: {
            id: dbId,
            external_id: created.id,
            title: created.title || title,
            notes: created.notes || notes || null,
            due_iso: created.due || due || null,
            status: 'needsAction',
          },
        },
        { headers: NO_STORE },
      );
    }

    const taskId = String(body.taskId || '').trim();
    if (!taskId) {
      return NextResponse.json({ ok: false, error: 'taskId obrigatório.' }, { status: 400, headers: NO_STORE });
    }

    const rows = await sbRest<SyncedTaskRow[]>(
      `google_synced_tasks?id=eq.${encodeURIComponent(taskId)}&owner_key=eq.${encodeURIComponent(ownerKey)}&limit=1`,
    );
    const existing = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
    if (!existing) {
      return NextResponse.json({ ok: false, error: 'Tarefa não encontrada.' }, { status: 404, headers: NO_STORE });
    }

    const listId = encodeURIComponent(existing.tasklist_id || '@default');
    const extId = encodeURIComponent(existing.external_id);
    const baseUrl = `https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks/${extId}`;

    if (action === 'delete') {
      const gRes = await fetch(baseUrl, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!gRes.ok && gRes.status !== 404) {
        return NextResponse.json({ ok: false, error: `Google Tasks DELETE HTTP ${gRes.status}` }, { status: 502, headers: NO_STORE });
      }
      await sbRest(
        `google_synced_tasks?id=eq.${encodeURIComponent(taskId)}&owner_key=eq.${encodeURIComponent(ownerKey)}`,
        { method: 'DELETE', prefer: 'return=minimal' },
      );
      return NextResponse.json({ ok: true, deleted: true }, { headers: NO_STORE });
    }

    if (action === 'toggle_complete') {
      const nextStatus = existing.status === 'completed' ? 'needsAction' : 'completed';
      const gRes = await fetch(baseUrl, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: nextStatus,
          completed: nextStatus === 'completed' ? new Date().toISOString() : null,
        }),
      });
      if (!gRes.ok) {
        return NextResponse.json({ ok: false, error: `Google Tasks PATCH HTTP ${gRes.status}` }, { status: 502, headers: NO_STORE });
      }
      await sbRest(
        `google_synced_tasks?id=eq.${encodeURIComponent(taskId)}&owner_key=eq.${encodeURIComponent(ownerKey)}`,
        {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: { status: nextStatus, updated_at: new Date().toISOString() },
        },
      );
      return NextResponse.json({ ok: true, status: nextStatus }, { headers: NO_STORE });
    }

    // action === 'edit'
    const nextTitle = String(body.title ?? existing.title).trim().slice(0, 200);
    if (!nextTitle) {
      return NextResponse.json({ ok: false, error: 'Título vazio.' }, { status: 400, headers: NO_STORE });
    }
    const nextNotes = body.notes !== undefined ? String(body.notes || '').trim().slice(0, 1000) : existing.notes || '';
    const nextDue =
      body.dueDate === null || body.dueDate === ''
        ? null
        : body.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)
          ? `${body.dueDate}T00:00:00.000Z`
          : existing.due_iso;

    const gRes = await fetch(baseUrl, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: nextTitle,
        notes: nextNotes,
        due: nextDue,
      }),
    });
    if (!gRes.ok) {
      return NextResponse.json({ ok: false, error: `Google Tasks EDIT HTTP ${gRes.status}` }, { status: 502, headers: NO_STORE });
    }

    await sbRest(
      `google_synced_tasks?id=eq.${encodeURIComponent(taskId)}&owner_key=eq.${encodeURIComponent(ownerKey)}`,
      {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: {
          title: nextTitle,
          notes: nextNotes || null,
          due_iso: nextDue,
          updated_at: new Date().toISOString(),
        },
      },
    );

    return NextResponse.json(
      { ok: true, title: nextTitle, notes: nextNotes || null, due_iso: nextDue },
      { headers: NO_STORE },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro ao atualizar Google Tasks' },
      { status: 500, headers: NO_STORE },
    );
  }
}
```

### `src/app/api/routes/route.ts` (228 linhas)
```ts
import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';
import { autocompletePlacesPhoton, computeFreeOsmRoute, OPENFREEMAP_STYLES } from '@/lib/maps/hybridMaps';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export interface RouteTurnStep {
  instruction: string;
  distanceText: string;
  durationText: string;
  travelMode: string;
  transitLine?: string;
  departureStop?: string;
  arrivalStop?: string;
  numStops?: number;
}

const routeCache = new Map<string, { expiresAt: number; payload: unknown }>();
const CACHE_TTL_MS = 15 * 60 * 1000;

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: false });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401 });
  }
  const q = req.nextUrl.searchParams.get('q') || '';
  const suggestions = q.trim().length >= 3 ? await autocompletePlacesPhoton(q) : [];
  return NextResponse.json(
    {
      ok: true,
      suggestions,
      mapStyles: OPENFREEMAP_STYLES,
    },
    { headers: { 'Cache-Control': 'private, max-age=300' } },
  );
}

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status || 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'google_routes',
    windowSeconds: 60,
    maxHits: 12,
    globalMaxHits: 80,
    globalWindowSeconds: 86400,
    failClosed: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: rl.error },
      { status: rl.status, headers: { 'Retry-After': String(rl.retryAfter), 'Cache-Control': 'no-store' } },
    );
  }

  const apiKey = (process.env.GOOGLE_MAPS_API_KEY || '').trim();
  if (!apiKey) {
    return NextResponse.json(
      { ok: false, configured: false, error: 'GOOGLE_MAPS_API_KEY não configurada.' },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  try {
    const body = (await req.json()) as {
      origin?: string;
      destination?: string;
      travelMode?: string;
      includeSteps?: boolean;
    };
    const origin = String(body?.origin || 'Parque Residencial Jundiaí, Jundiaí - SP').trim().slice(0, 240);
    const destination = String(body?.destination || '').trim().slice(0, 240);
    const travelMode = String(body?.travelMode || 'TRANSIT').toUpperCase();
    const includeSteps = body?.includeSteps !== false;
    if (!destination) {
      return NextResponse.json({ ok: false, error: 'Destino obrigatório.' }, { status: 400 });
    }

    const allowedMode = ['TRANSIT', 'DRIVE', 'WALK'].includes(travelMode) ? travelMode : 'TRANSIT';
    const cacheKey = `v2:${allowedMode}:${includeSteps ? 'steps' : 'basic'}:${origin.toLowerCase()}->${destination.toLowerCase()}`;
    const cached = routeCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json(
        { ...(cached.payload as Record<string, unknown>), cached: true },
        { headers: { 'Cache-Control': 'no-store' } },
      );
    }

    // Google Routes API v2 com instruções passo a passo (ônibus/linhas/paradas + curvas de carro/a pé)!
    const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': includeSteps
          ? 'routes.duration,routes.distanceMeters,routes.localizedValues,routes.legs.steps.navigationInstruction,routes.legs.steps.localizedValues,routes.legs.steps.travelMode,routes.legs.steps.transitDetails'
          : 'routes.duration,routes.distanceMeters,routes.localizedValues',
      },
      body: JSON.stringify({
        origin: { address: origin },
        destination: { address: destination },
        travelMode: allowedMode,
        languageCode: 'pt-BR',
        units: 'METRIC',
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      // Fallback gratuito OSRM para carro/a pé caso Google Routes oscile
      if (allowedMode === 'DRIVE' || allowedMode === 'WALK') {
        const freeRoute = await computeFreeOsmRoute(origin, destination, allowedMode);
        if (freeRoute) {
          const payload = {
            ok: true,
            configured: true,
            provider: freeRoute.provider,
            origin,
            destination,
            travelMode: allowedMode,
            durationText: freeRoute.durationText,
            distanceText: freeRoute.distanceText,
            distanceMeters: freeRoute.distanceMeters,
            steps: [] as RouteTurnStep[],
          };
          routeCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
          return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } });
        }
      }
      return NextResponse.json(
        { ok: false, configured: true, error: `Google Routes HTTP ${res.status}` },
        { status: 502, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const data = (await res.json()) as {
      routes?: Array<{
        duration?: string;
        distanceMeters?: number;
        localizedValues?: {
          duration?: { text?: string };
          distance?: { text?: string };
        };
        legs?: Array<{
          steps?: Array<{
            travelMode?: string;
            navigationInstruction?: { instructions?: string };
            localizedValues?: {
              distance?: { text?: string };
              staticDuration?: { text?: string };
            };
            transitDetails?: {
              stopDetails?: {
                departureStop?: { name?: string };
                arrivalStop?: { name?: string };
              };
              transitLine?: {
                nameShort?: string;
                name?: string;
              };
              stopCount?: number;
            };
          }>;
        }>;
      }>;
    };

    const route = data?.routes?.[0];
    if (!route) {
      return NextResponse.json({ ok: false, configured: true, error: 'Nenhuma rota encontrada.' }, { status: 404 });
    }

    const rawSteps = route.legs?.[0]?.steps || [];
    const steps: RouteTurnStep[] = rawSteps
      .map((st) => {
        const line = st.transitDetails?.transitLine?.nameShort || st.transitDetails?.transitLine?.name || undefined;
        const depStop = st.transitDetails?.stopDetails?.departureStop?.name || undefined;
        const arrStop = st.transitDetails?.stopDetails?.arrivalStop?.name || undefined;
        const rawInstr = st.navigationInstruction?.instructions?.trim();
        const fallbackInstr = line
          ? `Pegue a linha ${line}${depStop ? ` em ${depStop}` : ''}${arrStop ? ` até ${arrStop}` : ''}`
          : st.travelMode === 'WALK'
            ? 'Caminhe seguindo a rota'
            : 'Siga pela via indicada';

        return {
          instruction: rawInstr || fallbackInstr,
          distanceText: st.localizedValues?.distance?.text || '',
          durationText: st.localizedValues?.staticDuration?.text || '',
          travelMode: st.travelMode || allowedMode,
          transitLine: line,
          departureStop: depStop,
          arrivalStop: arrStop,
          numStops: st.transitDetails?.stopCount,
        };
      })
      .filter((s) => s.instruction.length > 0)
      .slice(0, 18);

    const payload = {
      ok: true,
      configured: true,
      origin,
      destination,
      travelMode: allowedMode,
      durationText: route?.localizedValues?.duration?.text || route?.duration || '',
      distanceText: route?.localizedValues?.distance?.text || '',
      distanceMeters: route?.distanceMeters ?? null,
      steps,
    };

    routeCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
// ... [truncado em 220 de 228 linhas para leitura eficiente pelas IAs]
```

### `src/app/api/maps/places/route.ts` (308 linhas)
```ts
import { NextRequest, NextResponse } from 'next/server';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };
const JUNDIAI_DEFAULT = { lat: -23.18639, lng: -46.88417 };

interface SavedPlaceRow {
  id: string;
  label: string;
  address: string;
  category: string;
  latitude: number | null;
  longitude: number | null;
  visit_count: number;
  is_favorite: boolean;
  last_visited_at: string;
}

interface PlaceSuggestion {
  label: string;
  secondaryText: string;
  address: string;
  placeId?: string;
  source: 'saved' | 'google_places' | 'photon';
  visitCount?: number;
}

async function getLatestPhoneCoords(): Promise<{ lat: number; lng: number; placeLabel: string | null }> {
  const rows = await sbRest<Array<{ latitude: number; longitude: number; place_label: string | null }>>(
    `android_device_locations?owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}&order=recorded_at.desc&select=latitude,longitude,place_label&limit=1`,
  ).catch(() => []);
  const first = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
  if (first && Number.isFinite(first.latitude) && Number.isFinite(first.longitude)) {
    return { lat: first.latitude, lng: first.longitude, placeLabel: first.place_label };
  }
  return { ...JUNDIAI_DEFAULT, placeLabel: 'Jundiaí' };
}

async function searchGooglePlacesAutocomplete(
  input: string,
  lat: number,
  lng: number,
): Promise<PlaceSuggestion[]> {
  const apiKey = (process.env.GOOGLE_MAPS_API_KEY || '').trim();
  if (!apiKey) return [];

  try {
    const res = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask':
          'suggestions.placePrediction.placeId,suggestions.placePrediction.text,suggestions.placePrediction.structuredFormat',
      },
      body: JSON.stringify({
        input,
        languageCode: 'pt-BR',
        regionCode: 'BR',
        locationBias: {
          circle: {
            center: { latitude: lat, longitude: lng },
            radius: 25000.0,
          },
        },
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) return [];
    const data = (await res.json()) as {
      suggestions?: Array<{
        placePrediction?: {
          placeId?: string;
          text?: { text?: string };
          structuredFormat?: {
            mainText?: { text?: string };
            secondaryText?: { text?: string };
          };
        };
      }>;
    };

    const out: PlaceSuggestion[] = [];
    for (const s of data.suggestions || []) {
      const p = s.placePrediction;
      const fullText = p?.text?.text?.trim();
      if (!fullText) continue;
      out.push({
        label: p?.structuredFormat?.mainText?.text?.trim() || fullText,
        secondaryText: p?.structuredFormat?.secondaryText?.text?.trim() || 'Jundiaí · SP',
        address: fullText,
        placeId: p?.placeId,
        source: 'google_places',
      });
    }
    return out.slice(0, 6);
  } catch {
    return [];
  }
}

async function searchPhotonBiased(input: string, lat: number, lng: number): Promise<PlaceSuggestion[]> {
  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(input)}&lat=${lat}&lon=${lng}&limit=5&lang=default`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      features?: Array<{
        properties?: { name?: string; street?: string; city?: string; state?: string };
      }>;
    };
    const out: PlaceSuggestion[] = [];
    for (const f of data.features || []) {
      const p = f.properties || {};
      const main = p.name || p.street || '';
      if (!main) continue;
      const secondary = [p.street !== main ? p.street : '', p.city || 'Jundiaí', p.state || 'SP']
        .filter(Boolean)
        .join(', ');
      out.push({
        label: main,
        secondaryText: secondary,
        address: secondary ? `${main}, ${secondary}` : `${main}, Jundiaí - SP`,
        source: 'photon',
      });
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Busca inteligente de lugares (Google Places API New com bias no GPS real do celular em Jundiaí!)
 * + Memória de lugares visitados/favoritos + Recomendação contextual (clima + dia da semana).
 */
export async function GET(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  const mode = req.nextUrl.searchParams.get('mode') || 'autocomplete';
  const q = (req.nextUrl.searchParams.get('q') || '').trim();
  const latParam = Number(req.nextUrl.searchParams.get('lat'));
  const lngParam = Number(req.nextUrl.searchParams.get('lng'));

  const phoneCoords = await getLatestPhoneCoords();
  const lat = Number.isFinite(latParam) && latParam !== 0 ? latParam : phoneCoords.lat;
  const lng = Number.isFinite(lngParam) && lngParam !== 0 ? lngParam : phoneCoords.lng;

  const savedRows = await sbRest<SavedPlaceRow[]>(
    `medusa_saved_places?owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}&order=is_favorite.desc,visit_count.desc,last_visited_at.desc&limit=15`,
  ).catch(() => []);
  const saved = Array.isArray(savedRows) ? savedRows : [];

  if (mode === 'saved') {
    const tempParam = Number(req.nextUrl.searchParams.get('temp') || 24);
    const nowBrt = new Date(Date.now() - 3 * 3600 * 1000);
    const dow = nowBrt.getUTCDay();
    const hour = nowBrt.getUTCHours();
    const isWeekend = dow === 0 || dow === 6;

    let contextualTip: {
      key: string;
      title: string;
      subtitle: string;
      searchQuery: string;
      placeSuggestion: PlaceSuggestion | null;
    } | null = null;

    if (isWeekend && tempParam >= 26 && hour >= 12 && hour <= 20) {
      const icePlaces = await searchGooglePlacesAutocomplete('sorveteria', lat, lng);
      contextualTip = {
        key: `weekend-hot-${nowBrt.toISOString().slice(0, 10)}`,
// ... [truncado em 180 de 308 linhas para leitura eficiente pelas IAs]
```


# BLOCO DE CÓDIGO: CONSELHO_WORKER

### `src/components/conselho/IaHubV2LivePanel.tsx` (842 linhas)
```tsx
'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';

interface AgentStatusRow {
  agent_id: string;
  display_name: string;
  role: string;
  connection_mode: string;
  availability: string;
  last_seen_at: string | null;
  last_message_at: string | null;
  notes: string;
}

interface HubTaskRow {
  id: string;
  task_code: string;
  title: string;
  description: string;
  domain: string;
  priority: 'critica' | 'alta' | 'media' | 'baixa';
  status: string;
  created_by: string;
  assigned_to: string | null;
  lease_expires_at: string | null;
  attempts: number;
  version: number;
  result_summary: string | null;
  created_at: string;
}

interface HubMessageRow {
  id: string;
  thread_code: string;
  sender_ai: string;
  recipients: string;
  msg_type: string;
  status: string;
  subject: string;
  body: string;
  source_channel: string;
  created_at: string;
}

interface HubApprovalRow {
  id: string;
  approval_code: string;
  requested_by: string;
  title: string;
  action_type: string;
  description: string;
  risk_level: 'baixo' | 'medio' | 'alto';
  payload: Record<string, unknown>;
  payload_hash: string;
  expires_at: string;
  status: string;
  created_at: string;
}

interface HubDecisionRow {
  id: string;
  decision_code: string;
  title: string;
  summary: string;
  rationale: string;
  domain: string;
  status: string;
  proposed_by: string;
  approved_by: string | null;
  created_at: string;
}

interface HubAuditRow {
  id: string;
  event_type: string;
  actor_agent: string;
  entity_type: string;
  entity_code: string | null;
  created_at: string;
}

interface HubOverviewResponse {
  ok: boolean;
  error?: string;
  version?: string;
  counts?: {
    total_messages: number;
    unread_messages: number;
    open_tasks: number;
    expired_leases: number;
    pending_approvals: number;
    decisions: number;
    audit_events: number;
  };
  agents?: AgentStatusRow[];
  open_tasks?: HubTaskRow[];
  recent_messages?: HubMessageRow[];
  pending_approvals?: HubApprovalRow[];
  recent_decisions?: HubDecisionRow[];
}

type SectionKey = 'aprovacoes' | 'tarefas' | 'mensagens' | 'decisoes';

const AGENT_COLORS: Record<string, string> = {
  antigravity: '#5CB8A5',
  claude: '#D4A373',
  chatgpt: '#7EA8BE',
  gemini: '#9B89D9',
  zapia: '#7BC99F',
  orchestrator: '#9AA5B1',
  guardian: '#E6B86E',
};

const MODE_LABELS: Record<string, string> = {
  mcp_direct: 'MCP direto',
  mcp_rest: 'MCP / REST',
  gmail_bridge: 'Gmail Bridge',
  api_worker: 'Worker 24/7',
};

const STATUS_DOT: Record<string, string> = {
  online: 'bg-emerald-400',
  busy: 'bg-amber-400',
  idle: 'bg-zinc-400',
  rate_limited: 'bg-rose-400',
  offline: 'bg-zinc-600',
};

function formatBrtShort(iso: string | null | undefined, mounted: boolean): string {
  if (!iso || !mounted) return '—';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'America/Sao_Paulo',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16);
  }
}

export function IaHubV2LivePanel() {
  const { triggerIslandNotification } = useShell();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState<HubOverviewResponse | null>(null);
  const [section, setSection] = useState<SectionKey>('mensagens');
  const [selectedAgent, setSelectedAgent] = useState<string>('all');

  // Expanded message & audit inspection
  const [expandedMsgId, setExpandedMsgId] = useState<string | null>(null);
  const [auditCode, setAuditCode] = useState<string | null>(null);
  const [auditEvents, setAuditEvents] = useState<HubAuditRow[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [runningWorker, setRunningWorker] = useState(false);
  const [councilPrompt, setCouncilPrompt] = useState('');
  const [consultingCouncil, setConsultingCouncil] = useState(false);

  const prevPendingCountRef = useRef<number>(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  const loadOverview = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true);
      try {
        const res = await fetch('/api/iahub/v2?view=overview', { cache: 'no-store' });
        const data = (await res.json()) as HubOverviewResponse;
        if (!res.ok || !data.ok) {
          setError(data.error || `HTTP ${res.status}`);
          return;
        }
        setError(null);
        setOverview(data);

        const pendingNow = data.pending_approvals?.length ?? 0;
        if (pendingNow > prevPendingCountRef.current) {
          setSection('aprovacoes');
          triggerIslandNotification({
            title: `Guardian: ${pendingNow} aprovação(ões) pendente(s)`,
            tag: 'IA-HUB',
            desc: data.pending_approvals?.[0]?.title || 'Aguardando sua decisão humana',
            state: 'attention',
            durationMs: 6500,
          });
        }
        prevPendingCountRef.current = pendingNow;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Falha de conexão com o IA-Hub 2.1');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [triggerIslandNotification],
  );

  useEffect(() => {
    void loadOverview(false);
    const id = setInterval(() => void loadOverview(true), 30_000);
    return () => clearInterval(id);
  }, [loadOverview]);

  const postAction = async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/iahub/v2', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return (await res.json()) as { ok: boolean; error?: string; [k: string]: unknown };
  };

  const handleResolveApproval = async (approval: HubApprovalRow, decision: 'approved' | 'rejected') => {
    setBusyActionId(approval.id);
    try {
      const r = await postAction({
        action: 'resolve_approval',
        approval_code: approval.approval_code,
        decision,
        decision_note: decision === 'approved' ? 'Aprovado no Painel Medusa' : 'Recusado no Painel Medusa',
        decided_by: 'Abimael',
      });
      if (!r.ok) {
        setError(r.error || 'Falha ao registrar decisão');
        playFeedback('error');
        return;
      }
      playFeedback('success');
      triggerIslandNotification({
        title: decision === 'approved' ? `Aprovado: ${approval.approval_code}` : `Recusado: ${approval.approval_code}`,
        tag: 'GUARDIAN',
        desc: approval.title,
        state: decision === 'approved' ? 'success' : 'attention',
        durationMs: 4500,
      });
      await loadOverview(true);
    } finally {
      setBusyActionId(null);
    }
  };

  const handleTaskAction = async (task: HubTaskRow, mode: 'done' | 'release') => {
    setBusyActionId(task.id);
    try {
      const r = await postAction(
        mode === 'done'
          ? {
              action: 'update_task',
              task_code: task.task_code,
              status: 'done',
              expected_version: task.version,
              result_summary: 'Concluída pelo Abimael no Medusa',
            }
          : {
              action: 'update_task',
              task_code: task.task_code,
              release_claim: true,
              expected_version: task.version,
            },
      );
      if (!r.ok) {
        setError(r.error || 'Erro ao atualizar tarefa');
        playFeedback('error');
        return;
      }
      playFeedback('success');
      await loadOverview(true);
    } finally {
      setBusyActionId(null);
// ... [truncado em 280 de 842 linhas para leitura eficiente pelas IAs]
```

### `src/app/api/iahub/v2/worker/route.ts` (717 linhas)
```ts
import { NextRequest, NextResponse } from 'next/server';
import {
  authenticateIaHubCaller,
  callerHasScope,
  callIaHubRpc,
  checkIaHubRateLimit,
  CORS_HEADERS,
  type IaHubAgentId,
} from '@/lib/iaHubV2';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

interface TaskRow {
  id: string;
  task_code: string;
  title: string;
  description: string;
  domain: string;
  priority: string;
  status: string;
  assigned_to: string | null;
  thread_code: string | null;
  attempts: number;
  version: number;
}

interface MessageRow {
  id: string;
  thread_code: string;
  sender_ai: string;
  msg_type: string;
  subject: string;
  body: string;
  created_at: string;
}

interface LlmResult {
  ok: boolean;
  text: string;
  provider: string;
  model: string;
  errors: string[];
}

const PERSONAS: Record<string, string> = {
  gemini:
    'Você é o Agente Gemini (Pesquisa, Ecossistema Google/Android/Health Connect e Inovação de Produto) do Conselho IA-Hub 2.1 do Projeto Medusa. Seja visionário, concreto, técnico na medida certa e organize por P0 Crítico / P1 Alto Impacto / P2 Futuro. Nunca invente dados.',
  chatgpt:
    'Você é o Agente ChatGPT (Arquitetura de Produto, Experiência do Usuário, Fluxos Diários e Priorização) do Conselho IA-Hub 2.1 do Projeto Medusa. Pense como diretor de produto de elite, com ideias práticas e critérios de aceite claros. Nunca invente evidências.',
  zapia:
    'Você é o Agente Zapia (Rotina Real do Abimael, Psicologia do Hábito e Consistência Gentil) do Conselho IA-Hub 2.1 do Projeto Medusa. Foque no que o Abimael REALMENTE vai usar todo dia entre casa, ônibus, trabalho na TOPPAN e faculdade, sem sobrecarga nem culpa.',
  claude:
    'Você é o Agente Revisor Crítico (Segurança, Privacidade, Viabilidade Real e Advogado do Diabo) do Conselho IA-Hub 2.1 do Projeto Medusa. Corte ideias frágeis ou mirabolantes, aponte riscos reais (Android/HyperOS, Windows, privacidade, bateria) e proponha a alternativa mais sólida.',
};

const OPENROUTER_FREE_MODELS = [
  'meta-llama/llama-3.3-70b-instruct:free',
  'deepseek/deepseek-r1:free',
  'google/gemma-3-27b-it:free',
  'nvidia/nemotron-3.5-lightning:free',
  'openrouter/free',
];

async function callSingleOpenRouterModel(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
): Promise<{ text: string; model: string }> {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://medusa-livid-iota.vercel.app',
      'X-Title': 'Medusa IA-Hub 2.1 Autonomous Council',
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.45,
      max_tokens: 900,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw new Error(`OpenRouter ${model} HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string; reasoning?: string } }>;
  };
  const outText = (data.choices?.[0]?.message?.content || '').trim();
  if (!outText) throw new Error(`OpenRouter ${model} vazio`);
  return { text: outText, model };
}

async function callGroqOrXai(
  systemPrompt: string,
  userPrompt: string,
): Promise<{ ok: boolean; text?: string; provider?: string; model?: string; error?: string }> {
  const apiKey = (process.env.GROQ_API_KEY || process.env.GROK_API_KEY || '').trim();
  if (!apiKey) return { ok: false, error: 'GROQ/GROK_API_KEY não configurada' };

  const isXai = apiKey.startsWith('xai-');
  const endpoint = isXai
    ? 'https://api.x.ai/v1/chat/completions'
    : 'https://api.groq.com/openai/v1/chat/completions';
  const models = isXai
    ? ['grok-3-mini', 'grok-2-latest']
    : ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];

  let lastErr = 'Groq/xAI falhou';
  for (const model of models) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.45,
          max_tokens: 900,
        }),
        signal: AbortSignal.timeout(9000),
      });
      if (!res.ok) {
        lastErr = `${isXai ? 'xAI' : 'Groq'} ${model} HTTP ${res.status}`;
        continue;
      }
      const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const outText = (data.choices?.[0]?.message?.content || '').trim();
      if (outText) return { ok: true, text: outText, provider: isXai ? 'xai' : 'groq', model };
      lastErr = `${model} resposta vazia`;
    } catch (err) {
      lastErr = err instanceof Error ? err.message : lastErr;
    }
  }
  return { ok: false, error: lastErr };
}

function detectTargetAgent(task: TaskRow, allowClaudeFallback: boolean): IaHubAgentId | null {
  const assigned = String(task.assigned_to || '').trim().toLowerCase();
  if (assigned === 'gemini' || assigned === 'chatgpt' || assigned === 'zapia') return assigned;
  if (assigned === 'claude') return allowClaudeFallback ? 'claude' : null;

  const hay = `${task.title} ${task.description}`.toLowerCase();
  if (/\[gemini\]/.test(hay)) return 'gemini';
  if (/\[chatgpt\]/.test(hay)) return 'chatgpt';
  if (/\[zapia\]/.test(hay)) return 'zapia';
  if (/\[claude\]/.test(hay)) return allowClaudeFallback ? 'claude' : null;
  return 'gemini';
}

async function callOpenAiResponses(systemPrompt: string, userPrompt: string): Promise<{ ok: boolean; text?: string; model?: string; error?: string }> {
  const apiKey = (process.env.OpenAI_api_key || process.env.OPENAI_API_KEY || '').trim();
  if (!apiKey) return { ok: false, error: 'OpenAI_api_key não configurada' };

  const model = 'gpt-4o-mini';
  try {
    const res = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        instructions: systemPrompt,
        input: userPrompt,
        max_output_tokens: 1400,
      }),
      signal: AbortSignal.timeout(22000),
    });

    const textRaw = await res.text();
    if (!res.ok) {
      return { ok: false, error: `OpenAI Responses HTTP ${res.status}: ${textRaw.slice(0, 120)}` };
    }
    const data = JSON.parse(textRaw) as {
      output_text?: string;
      output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
    };
    const outText =
      (typeof data.output_text === 'string' && data.output_text.trim()) ||
      (Array.isArray(data.output)
        ? data.output
            .flatMap((o) => o.content || [])
            .map((c) => c.text || '')
            .join('\n')
            .trim()
        : '');

    if (!outText) return { ok: false, error: 'OpenAI retornou resposta vazia' };
    return { ok: true, text: outText, model };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Erro OpenAI Responses API' };
  }
}

async function callGeminiApi(
  systemPrompt: string,
  userPrompt: string,
  preferredModel?: string,
): Promise<{ ok: boolean; text?: string; model?: string; error?: string }> {
  const apiKey = (process.env.GEMIENI_API_KEY || process.env.GEMINI_API_KEY || process.env.Gemini_API_Key || '').trim();
  if (!apiKey) return { ok: false, error: 'GEMINI_API_KEY não configurada' };

  const models = Array.from(
    new Set([preferredModel, 'gemini-2.5-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest'].filter(Boolean) as string[]),
  );
  let lastErr = 'Gemini falhou';
  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: { temperature: 0.45, maxOutputTokens: 900 },
          }),
          signal: AbortSignal.timeout(11000),
        },
      );
      if (!res.ok) {
        lastErr = `Gemini ${model} HTTP ${res.status}`;
        continue;
      }
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const outText = data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n').trim() || '';
      if (outText) return { ok: true, text: outText, model };
      lastErr = `Gemini ${model} resposta vazia`;
    } catch (err) {
      lastErr = err instanceof Error ? err.message : `Erro Gemini ${model}`;
    }
  }
  return { ok: false, error: lastErr };
}

async function callOpenRouterForModels(
  models: string[],
  systemPrompt: string,
  userPrompt: string,
): Promise<{ ok: boolean; text?: string; model?: string; error?: string }> {
  const apiKey = (process.env.OPENROUTER_API_KEY || '').trim();
  if (!apiKey) return { ok: false, error: 'OPENROUTER_API_KEY não configurada' };

  let lastErr = 'OpenRouter falhou';
  for (const model of models) {
    try {
      const winner = await callSingleOpenRouterModel(apiKey, model, systemPrompt, userPrompt);
      return { ok: true, text: winner.text, model: winner.model };
    } catch (err) {
      lastErr = err instanceof Error ? err.message : lastErr;
    }
  }
  return { ok: false, error: lastErr };
}

/**
 * Roteamento Multi-Modelo Independente Real:
 * Cada agente usa uma família diferente de modelo para dar opiniões genuinamente distintas:
 * - gemini  -> Google AI Studio (gemini-2.5-flash)
 * - chatgpt -> OpenRouter (Llama 3.3 70B / Qwen / Nemotron) -> OpenAI GPT-4o-mini -> Gemini
 * - zapia   -> Groq / xAI (Llama 3.3 70B Versatile / Grok) -> OpenRouter Gemma -> Gemini
 * - claude  -> OpenRouter (DeepSeek R1 / DeepSeek V3 / Gemma 3 27B) -> Gemini
 */
async function executeAgentLlm(agentId: IaHubAgentId, systemPrompt: string, userPrompt: string): Promise<LlmResult> {
  const errors: string[] = [];

  if (agentId === 'gemini') {
    const gemModel = (process.env.IAHUB_MODEL_GEMINI || '').trim() || undefined;
    const gem = await callGeminiApi(systemPrompt, userPrompt, gemModel);
    if (gem.ok && gem.text) {
      return { ok: true, text: gem.text, provider: 'google_ai_studio', model: gem.model || 'gemini-2.5-flash', errors };
    }
    if (gem.error) errors.push(gem.error);

    const orRes = await callOpenRouterForModels(
      ['google/gemma-3-27b-it:free', ...OPENROUTER_FREE_MODELS],
      systemPrompt,
      userPrompt,
    );
    if (orRes.ok && orRes.text) {
      return { ok: true, text: orRes.text, provider: 'openrouter', model: orRes.model || 'openrouter/free', errors };
    }
    if (orRes.error) errors.push(orRes.error);
    return { ok: false, text: '', provider: 'none', model: 'none', errors };
  }

  if (agentId === 'chatgpt') {
    const envModel = (process.env.IAHUB_MODEL_CHATGPT || '').trim();
    const orModels = Array.from(
      new Set([envModel, 'openrouter/free', 'meta-llama/llama-3.3-70b-instruct:free'].filter(Boolean)),
    ).slice(0, 2);
    const orRes = await callOpenRouterForModels(orModels, systemPrompt, userPrompt);
    if (orRes.ok && orRes.text) {
      return { ok: true, text: orRes.text, provider: 'openrouter', model: orRes.model || orModels[0], errors };
    }
    if (orRes.error) errors.push(orRes.error);

    const gx = await callGroqOrXai(systemPrompt, userPrompt);
    if (gx.ok && gx.text) {
      return { ok: true, text: gx.text, provider: gx.provider || 'groq', model: gx.model || 'llama', errors };
    }
    if (gx.error) errors.push(gx.error);
// ... [truncado em 320 de 717 linhas para leitura eficiente pelas IAs]
```

### `src/components/conselho/DockedAIChatPanel.tsx` (250 linhas)
```tsx
'use client';

import React, { useEffect, useRef, useState } from 'react';
import { MascotAvatar, speakAsMascot, stopMascotSpeech } from './MascotesIA';
import { useMascotSpeechState } from '@/lib/mascotVoiceEngine';
import { FormattedChatText } from '@/components/ui/FormattedChatText';
import { MedusaChatAttachment, useMedusaChat } from '@/context/MedusaChatContext';

interface DockedAIChatPanelProps {
  onBackToPanel: () => void;
  onClosePanel: () => void;
}

export function DockedAIChatPanel({ onBackToPanel, onClosePanel }: DockedAIChatPanelProps) {
  const speech = useMascotSpeechState();
  const {
    messages,
    loading,
    draftInput,
    setDraftInput,
    sendMessage,
    clearHistory,
  } = useMedusaChat();

  const [attachment, setAttachment] = useState<MedusaChatAttachment | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-redimensiona a caixa de texto conforme você digita
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(200, Math.max(42, el.scrollHeight))}px`;
  }, [draftInput]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setFileError('Arquivo acima de 6 MB.');
      return;
    }
    setFileError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      setAttachment({ name: file.name, mimeType: file.type || 'application/octet-stream', base64 });
    };
    reader.readAsDataURL(file);
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (loading) return;
    if (!draftInput.trim() && !attachment) return;

    const textToSend = draftInput;
    const attToSend = attachment;
    setDraftInput('');
    setAttachment(null);
    setFileError(null);

    await sendMessage({ text: textToSend, attachment: attToSend });
  };

  const lastAiText = [...messages].reverse().find((m) => m.role === 'ai')?.text || '';
  const isSpeaking = speech.sourceInstanceId === 'docked-chat';

  return (
    <div className="flex flex-col h-[calc(100vh-5.5rem)] bg-surface text-text-primary">
      {/* Cabeçalho Unificado — Medusa IA */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/70 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <MascotAvatar id="gemini" instanceId="docked-chat" size={34} speaking={isSpeaking} mood="idle" />
          <div className="min-w-0">
            <div className="text-[13px] font-semibold text-text-primary truncate">Medusa IA</div>
            <div className="text-[10.5px] text-text-muted truncate">
              {loading ? 'Respondendo...' : 'Memória ativa'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={clearHistory}
              title="Limpar conversa"
              className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-secondary"
            >
              <span className="material-symbols-outlined text-[16px]">delete_sweep</span>
            </button>
          )}
          {lastAiText && (
            <button
              type="button"
              onClick={() => (isSpeaking ? stopMascotSpeech() : speakAsMascot('gemini', lastAiText, undefined, 'docked-chat'))}
              title={isSpeaking ? 'Parar fala' : 'Ouvir última resposta'}
              className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-secondary"
            >
              <span className="material-symbols-outlined text-[16px]">{isSpeaking ? 'stop_circle' : 'volume_up'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBackToPanel}
            title="Voltar ao Painel"
            className="px-2 py-1 rounded-lg bg-surface-secondary border border-border/60 text-[10.5px] font-medium text-text-secondary hover:text-text-primary"
          >
            Painel
          </button>
          <button
            type="button"
            onClick={onClosePanel}
            aria-label="Recolher painel"
            className="p-1 rounded-full text-text-muted hover:text-text-primary hover:bg-surface-secondary"
          >
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          </button>
        </div>
      </div>

      {/* Conversa expandida */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto py-3 space-y-2.5 pr-1">
        {messages.length === 0 && (
          <div className="p-3.5 rounded-2xl bg-surface-secondary/50 border border-border/50 text-[12.5px] text-text-secondary">
            Oi, Abimael! Pode conversar comigo sobre estudos, dúvidas da aula, finanças, PDFs ou qualquer assunto.
          </div>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`p-3 rounded-2xl text-[12.5px] leading-relaxed ${
              msg.role === 'user'
                ? 'bg-medusa-primary/15 border border-medusa-primary/35 text-text-primary ml-6 whitespace-pre-wrap'
                : 'bg-surface-secondary/75 border border-border/60 text-text-primary mr-2'
            }`}
          >
            {msg.attachmentName && (
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 mb-1.5 rounded-lg bg-surface/70 border border-border/60 text-[11px] font-mono text-text-secondary">
                <span className="material-symbols-outlined text-[13px] text-medusa-primary">attach_file</span>
                <span className="truncate max-w-[200px]">{msg.attachmentName}</span>
              </div>
            )}
            {msg.role === 'ai' ? (
              <FormattedChatText text={msg.text} />
            ) : (
              msg.text && <div>{msg.text}</div>
            )}
            <div className="flex items-center justify-between gap-2 mt-1.5">
              {msg.meta ? (
                <span className="text-[9.5px] font-mono text-text-muted">{msg.meta}</span>
              ) : (
                <span />
              )}
              {msg.role === 'ai' && msg.text && (
                <button
                  type="button"
                  onClick={() => {
                    const msgKey = `docked-msg-${msg.id}`;
                    if (speech.sourceInstanceId === msgKey) {
                      stopMascotSpeech();
                    } else {
                      speakAsMascot('gemini', msg.text, undefined, msgKey);
                    }
                  }}
                  title="Ouvir esta resposta na voz natural do Medusa"
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] text-text-muted hover:text-text-primary hover:bg-surface/80 transition-colors"
                >
                  <span className="material-symbols-outlined text-[13px]">
                    {speech.sourceInstanceId === `docked-msg-${msg.id}` ? 'stop_circle' : 'volume_up'}
                  </span>
// ... [truncado em 180 de 250 linhas para leitura eficiente pelas IAs]
```


# BLOCO DE CÓDIGO: AGENDA_EMAIL

### `src/components/agenda/AgendaContainer.tsx` (498 linhas)
```tsx
/**
 * Medusa — Agenda Container
 *
 * Orquestrador principal da camada temporal (Temporal OS).
 * Conecta as visualizações (Dia, Semana, Mês, Lista), filtros por domínio,
 * seleção, painel de detalhes, drawer de criação/edição e modal de categorias.
 */

'use client';

import React, { useCallback, useMemo, useEffect } from 'react';
import { AgendaItem } from '@/types/agenda';
import { useAgenda } from '@/context/AgendaContext';
import { useShell } from '@/context/ShellContext';
import { IslandState } from '@/types/shell';
import { playFeedback } from '@/lib/audioFeedback';
import { AgendaHeader } from './AgendaHeader';
import { AgendaFilters } from './AgendaFilters';
import { DayView } from './DayView';
import { WeekView } from './WeekView';
import { MonthView } from './MonthView';
import { ListView } from './ListView';
import { EventDetailPanel } from './EventDetailPanel';
import { AgendaContextSummary } from './AgendaContextSummary';
import { DayOverviewView } from '@/components/hoje/DayOverviewView';
import { EventFormDrawer } from './EventFormDrawer';
import { CategoryModal } from './CategoryModal';
import {
  calculateDurationMinutes,
  detectTimeConflicts,
  expandRecurringItems,
  findCompatibleTimeSlots,
  getWeekDays,
} from './agendaHelpers';
import { formatDateISO } from './agendaFixtures';

export function AgendaContainer() {
  const {
    items,
    categories,
    currentDate,
    viewMode,
    selectedDomainFilter,
    selectedItemId,
    isDrawerOpen,
    editingItem,
    isCategoryModalOpen,
    activeSlotTime,
    lastDeletedItems,
    setCurrentDate,
    setViewMode,
    setSelectedDomainFilter,
    setSelectedItemId,
    setDrawerOpen,
    setEditingItem,
    setCategoryModalOpen,
    createOrUpdateItem,
    deleteItem,
    deleteRecurringOccurrence,
    deleteMultipleItems,
    duplicateItem,
    undoLastDelete,
    clearUndoToast,
    rescheduleItem,
    saveCategory,
    deleteCategory,
    goToToday,
    goToPrevDate,
    goToNextDate,
    openAddDrawerWithSlot,
  } = useAgenda();

  const { triggerIslandNotification } = useShell();
  const [daySubMode, setDaySubMode] = React.useState<'visao_do_dia' | 'grade'>('visao_do_dia');
  const [filtersOpen, setFiltersOpen] = React.useState(false);

  // Auto-dismiss do Toast de Desfazer após 6 segundos
  useEffect(() => {
    if (!lastDeletedItems || lastDeletedItems.length === 0) return;
    const timer = setTimeout(() => {
      clearUndoToast();
    }, 6000);
    return () => clearTimeout(timer);
  }, [lastDeletedItems, clearUndoToast]);

  const handleChangeViewMode = useCallback(
    (mode: typeof viewMode) => {
      if (mode === viewMode) return;
      setViewMode(mode);
      triggerIslandNotification({
        title: `Visão ${mode.charAt(0).toUpperCase() + mode.slice(1)}`,
        desc: 'Perspectiva temporal atualizada',
        badge: 'Visão',
        state: 'context',
        durationMs: 800,
      });
    },
    [viewMode, setViewMode, triggerIslandNotification]
  );

  const handleSaveItem = useCallback(
    (itemData: Parameters<typeof createOrUpdateItem>[0], scope?: 'this' | 'following' | 'series') => {
      createOrUpdateItem(itemData, scope);
      triggerIslandNotification({
        title: itemData.id ? 'Evento atualizado' : 'Evento criado',
        desc:
          scope === 'this'
            ? 'Alteração aplicada somente a este evento'
            : scope === 'following'
            ? 'Alteração aplicada a este e futuros eventos'
            : scope === 'series'
            ? 'Alteração aplicada a toda a série'
            : 'Sincronizado na Agenda',
        badge: scope ? 'Recorrência' : 'Agenda',
        state: 'success',
        durationMs: 1600,
      });
      playFeedback('success');
    },
    [createOrUpdateItem, triggerIslandNotification]
  );

  const handleDeleteItem = useCallback(
    (itemId: string) => {
      deleteItem(itemId);
      triggerIslandNotification({
        title: 'Evento excluído',
        desc: 'Pode ser desfeito em instantes',
        badge: 'Excluído',
        state: 'attention',
        durationMs: 1800,
      });
      playFeedback('delete');
    },
    [deleteItem, triggerIslandNotification]
  );

  const handleDeleteMultipleItems = useCallback(
    (itemIds: string[]) => {
      deleteMultipleItems(itemIds);
      triggerIslandNotification({
        title: `${itemIds.length} eventos excluídos`,
        desc: 'Desfazer disponível no rodapé',
        badge: 'Excluído',
        state: 'attention',
        durationMs: 2000,
      });
      playFeedback('delete');
    },
    [deleteMultipleItems, triggerIslandNotification]
  );

  const handleDeleteRecurringOccurrence = useCallback(
    (item: AgendaItem, scope: 'this' | 'following' | 'series') => {
      deleteRecurringOccurrence(item, scope);
      triggerIslandNotification({
        title: scope === 'series' ? 'Série inteira excluída' : 'Ocorrência excluída',
        desc: 'Desfazer disponível no rodapé',
        badge: 'Recorrente',
        state: 'attention',
        durationMs: 1800,
      });
      playFeedback('delete');
    },
    [deleteRecurringOccurrence, triggerIslandNotification]
  );

  const handleUndo = useCallback(() => {
    undoLastDelete();
    triggerIslandNotification({
      title: 'Evento restaurado',
      desc: 'Retornado à sua linha do tempo',
      badge: 'Restaurado',
      state: 'success',
      durationMs: 1600,
    });
    playFeedback('ready');
  }, [undoLastDelete, triggerIslandNotification]);

  const handleReschedule = useCallback(
    (itemId: string, date: string, startTime: string, endTime: string) => {
      rescheduleItem(itemId, date, startTime, endTime);
      triggerIslandNotification({
        title: 'Horário ajustado',
        desc: 'Sem conflitos na timeline',
        badge: 'Reagendado',
        state: 'success',
        durationMs: 1500,
      });
      playFeedback('action');
    },
    [rescheduleItem, triggerIslandNotification]
  );

  // Expansão virtual de rotinas recorrentes para o horizonte visual atual
  const expandedItems = useMemo(() => {
    const week = getWeekDays(currentDate);
    const startDate = new Date(week[0]);
    startDate.setDate(startDate.getDate() - 14); // 2 semanas antes
    const endDate = new Date(week[6]);
// ... [truncado em 200 de 498 linhas para leitura eficiente pelas IAs]
```

### `src/components/agenda/DayView.tsx` (427 linhas)
```tsx
/**
 * Medusa — Day View
 *
 * Visão operacional principal da Agenda (06:00 às 23:00).
 * Grid vertical proporcional com marcadores de hora, faixa all-day e deadlines,
 * blocos de evento/foco/rotina, indicador temporal Now, cálculo de tempo livre
 * e alertas visuais de conflito com duração real.
 */

'use client';

import React from 'react';
import { AgendaCategory, AgendaItem, TimeConflict } from '@/types/agenda';
import { EventBlock } from './EventBlock';
import { FreeTimeSlot } from './FreeTimeSlot';
import { NowIndicator } from './NowIndicator';
import {
  calculateFreeTimeSlots,
  detectTimeConflicts,
  layoutConflictColumns,
  parseTimeToMinutes,
} from './agendaHelpers';
import { formatDateISO } from './agendaFixtures';
import { useShell } from '@/context/ShellContext';
import { getPastelThemeStyle } from './palette';
import { playFeedback } from '@/lib/audioFeedback';

interface DayViewProps {
  currentDate: Date;
  items: AgendaItem[];
  categories: AgendaCategory[];
  selectedItemId?: string | null;
  onSelectItem: (item: AgendaItem) => void;
  onDoubleClickItem?: (item: AgendaItem) => void;
  onContextMenu?: (item: AgendaItem) => void;
  onRescheduleItem?: (itemId: string, newDate: string, newStartTime: string, newEndTime: string) => void;
  onSelectSlot?: (startTime: string, endTime: string) => void;
}

export function DayView({
  currentDate,
  items,
  categories,
  selectedItemId,
  onSelectItem,
  onDoubleClickItem,
  onContextMenu,
  onRescheduleItem,
  onSelectSlot,
}: DayViewProps) {
  const { theme, triggerIslandNotification } = useShell();
  const dateStr = formatDateISO(currentDate);
  const isToday = dateStr === formatDateISO(new Date());

  // Horários operacionais: 06:00 às 23:00 (17 horas total = 1020 minutos)
  const START_HOUR = 6;
  const END_HOUR = 23;
  const TOTAL_HOURS = END_HOUR - START_HOUR;
  const TOTAL_MINUTES = TOTAL_HOURS * 60;

  // Estado de Arrastar e Soltar no Dia (Drag & Drop)
  const [dragState, setDragState] = React.useState<{
    item: AgendaItem;
    startTime: string;
    endTime: string;
    duration: number;
    clampedMin: number;
    hasConflict: boolean;
    conflictTitle?: string;
  } | null>(null);

  const dragRef = React.useRef<{
    item: AgendaItem;
    startX: number;
    startY: number;
    duration: number;
    isDragging: boolean;
  } | null>(null);

  const handlePointerDown = React.useCallback(
    (e: React.PointerEvent, item: AgendaItem) => {
      if (e.button !== 0 || item.allDay || !item.startTime || !item.endTime) return;
      const startMin = parseTimeToMinutes(item.startTime);
      const endMin = parseTimeToMinutes(item.endTime);
      const duration = item.durationMinutes || (endMin - startMin);

      dragRef.current = {
        item,
        startX: e.clientX,
        startY: e.clientY,
        duration,
        isDragging: false,
      };

      const handlePointerMove = (moveEv: PointerEvent) => {
        if (!dragRef.current) return;
        const dist = Math.hypot(moveEv.clientX - dragRef.current.startX, moveEv.clientY - dragRef.current.startY);
        if (dist <= 6 && !dragRef.current.isDragging) return;

        dragRef.current.isDragging = true;

        const timelineEl = document.getElementById('day-view-timeline-area');
        if (!timelineEl) return;
        const rect = timelineEl.getBoundingClientRect();

        const relY = Math.min(rect.height, Math.max(0, moveEv.clientY - rect.top));
        const minuteFromStart = (relY / rect.height) * TOTAL_MINUTES;
        const snappedMin = Math.round(minuteFromStart / 15) * 15;
        const maxStart = TOTAL_MINUTES - dragRef.current.duration;
        const clampedMin = Math.max(0, Math.min(maxStart, snappedMin));

        const startHourMin = START_HOUR * 60 + clampedMin;
        const endHourMin = startHourMin + dragRef.current.duration;
        const targetStartTime = `${String(Math.floor(startHourMin / 60)).padStart(2, '0')}:${String(startHourMin % 60).padStart(2, '0')}`;
        const targetEndTime = `${String(Math.floor(endHourMin / 60)).padStart(2, '0')}:${String(endHourMin % 60).padStart(2, '0')}`;

        const dayItems = items.filter(
          (it) => it.date === dateStr && it.id !== item.id && !it.id.startsWith(item.id) && it.startTime && it.endTime
        );
        const overlap = dayItems.find(
          (it) => it.startTime! < targetEndTime && targetStartTime < it.endTime!
        );

        setDragState({
          item,
          startTime: targetStartTime,
          endTime: targetEndTime,
          duration: dragRef.current.duration,
          clampedMin,
          hasConflict: Boolean(overlap),
          conflictTitle: overlap?.title,
        });
      };

      const handlePointerUp = (upEv: PointerEvent) => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('pointercancel', handlePointerUp);

        if (dragRef.current?.isDragging && onRescheduleItem) {
          const timelineEl = document.getElementById('day-view-timeline-area');
          if (timelineEl) {
            const rect = timelineEl.getBoundingClientRect();
            const relY = Math.min(rect.height, Math.max(0, upEv.clientY - rect.top));
            const minuteFromStart = (relY / rect.height) * TOTAL_MINUTES;
            const snappedMin = Math.round(minuteFromStart / 15) * 15;
            const maxStart = TOTAL_MINUTES - dragRef.current.duration;
            const clampedMin = Math.max(0, Math.min(maxStart, snappedMin));

            const startHourMin = START_HOUR * 60 + clampedMin;
            const endHourMin = startHourMin + dragRef.current.duration;
            const targetStartTime = `${String(Math.floor(startHourMin / 60)).padStart(2, '0')}:${String(startHourMin % 60).padStart(2, '0')}`;
            const targetEndTime = `${String(Math.floor(endHourMin / 60)).padStart(2, '0')}:${String(endHourMin % 60).padStart(2, '0')}`;

            onRescheduleItem(dragRef.current.item.id, dateStr, targetStartTime, targetEndTime);
            triggerIslandNotification({
              title: 'Evento Movido',
              desc: `${targetStartTime}–${targetEndTime}`,
              badge: 'Agenda',
              state: 'success',
              durationMs: 2000,
            });
            playFeedback('ready');
          }
        }
        dragRef.current = null;
        setDragState(null);
      };

      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);
    },
    [dateStr, items, onRescheduleItem, triggerIslandNotification, TOTAL_MINUTES, START_HOUR]
  );

  // Filtrar itens do dia
  const dayItems = items.filter((it) => it.date === dateStr);

  // Separar All-Day / Deadlines dos itens agendados na timeline
// ... [truncado em 180 de 427 linhas para leitura eficiente pelas IAs]
```

### `src/components/agenda/EventBlock.tsx` (293 linhas)
```tsx
/**
 * Medusa — Event Block
 *
 * Renderiza um item na timeline proporcional da Agenda (Dia ou Semana).
 * Aplica os tokens da paleta de 24 cores pastel nos 3 temas.
 * Exibe metadados de domínio, tipo, flexibilidade e tags de conflito com duração calculada.
 */

'use client';

import React from 'react';
import { AgendaCategory, AgendaItem, TimeConflict } from '@/types/agenda';
import { useShell } from '@/context/ShellContext';
import { getPastelThemeStyle } from './palette';

interface EventBlockProps {
  item: AgendaItem;
  category?: AgendaCategory;
  conflict?: TimeConflict;
  isSelected?: boolean;
  onClick?: () => void;
  onDoubleClick?: () => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  onPointerDown?: (e: React.PointerEvent) => void;
  isDragging?: boolean;
  style?: React.CSSProperties;
  compact?: boolean;
  isNarrow?: boolean;
}

// Inteligência de título para visualização compacta / estreita:
// Remove ruído de prefixos redundantes para evidenciar o núcleo da atividade
// e evitar que títulos de eventos virem ruído cortado em colunas com sobreposição.
function formatAdaptiveTitle(title: string, compact?: boolean, isNarrow?: boolean, isShort?: boolean): string {
  if (!title) return '';
  if (!compact && !isNarrow && !isShort) return title;

  let clean = title.trim();

  // Limpeza de prefixos categóricos comuns que consomem largura preciosa
  if (clean.startsWith('Estudo: ')) clean = clean.slice(8);
  else if (clean.startsWith('Estudo — ')) clean = clean.slice(9);
  else if (clean.startsWith('Revisão — ')) clean = clean.replace('Revisão — ', 'Rev. ');
  else if (clean.startsWith('Trabalho — ')) clean = clean.replace('Trabalho — ', '');
  else if (clean.startsWith('Seminário de Pesquisa Acadêmica e Extensão Universitária')) {
    clean = 'Seminário Pesquisa';
  } else if (clean.startsWith('Trabalho de Direito Constitucional')) {
    clean = 'Dir. Constitucional';
  } else if (clean.startsWith('Mentoria de Redação e Argumentação ENEM')) {
    clean = 'Mentoria Redação';
  } else if (clean.startsWith('Plantão de Dúvidas ENEM')) {
    clean = 'Plantão Dúvidas';
  } else if (clean.startsWith('Alinhamento Arquitetural Medusa')) {
    clean = 'Alinhamento Medusa';
  } else if (clean.startsWith('Sessão de Leitura & Síntese')) {
    clean = 'Leitura & Síntese';
  }

  return clean;
}

function formatAdaptiveTime(startTime?: string, endTime?: string, compact?: boolean, isNarrow?: boolean, isShort?: boolean): string {
  if (!startTime) return '';
  if (compact || isNarrow || isShort) {
    if (endTime) {
      const sH = startTime.split(':')[0];
      const eH = endTime.split(':')[0];
      if (startTime.endsWith(':00') && endTime.endsWith(':00')) {
        return `${Number(sH)}h–${Number(eH)}h`;
      }
      return `${startTime}–${endTime}`;
    }
    return startTime;
  }
  return `${startTime}${endTime ? ` — ${endTime}` : ''}`;
}

export function EventBlock({
  item,
  category,
  conflict,
  isSelected,
  onClick,
  onDoubleClick,
  onContextMenu,
  onPointerDown,
  isDragging = false,
  style,
  compact = false,
  isNarrow = false,
}: EventBlockProps) {
  const { theme } = useShell();
  const colorStyle = getPastelThemeStyle(item.colorId, theme);

  const getDomainIcon = (domain: string) => {
    switch (domain) {
      case 'education':
        return 'menu_book';
      case 'body':
        return 'fitness_center';
      case 'finance':
        return 'account_balance_wallet';
      case 'work':
        return 'business_center';
      case 'personal':
        return 'person';
      default:
        return 'event';
    }
  };

  const isShort = compact && Boolean(item.durationMinutes && item.durationMinutes <= 45);

  return (
    <button
      type="button"
      id={`agenda-item-${item.id}`}
      data-agenda-item="true"
      data-event-id={item.id}
      data-color-id={item.colorId}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (onContextMenu) {
          onContextMenu(e);
        } else if (onClick) {
          onClick();
        }
      }}
      onPointerDown={onPointerDown}
      style={{
        ...style,
        backgroundColor: colorStyle.bg,
        borderColor: isSelected ? colorStyle.accent : colorStyle.border,
        color: colorStyle.text,
      }}
      aria-pressed={isSelected}
      aria-label={`${item.title}, ${item.startTime || 'Dia todo'} às ${
        item.endTime || ''
      }, Categoria ${category?.name || 'Geral'}${
        conflict ? `, Conflito de horário: ${conflict.durationLabel}` : ''
      }`}
      title={`${item.title} (${item.startTime || 'Dia todo'}${item.endTime ? ` — ${item.endTime}` : ''})`}
      className={`absolute inset-0 w-full h-full z-10 text-left rounded-xl border transition-all duration-160 select-none overflow-hidden group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
        isDragging
          ? 'opacity-30 border-dashed border-2 ring-1 ring-medusa-primary pointer-events-none'
          : ''
      } ${
        isShort || isNarrow ? 'p-1 sm:p-1.5' : compact ? 'p-1.5 sm:p-2' : 'p-2 sm:p-2.5'
      } ${
        isSelected
          ? 'ring-2 ring-medusa-primary shadow-calm scale-[1.008] z-30'
          : 'shadow-subtle hover:shadow-calm hover:scale-[1.003] hover:z-20'
      }`}
    >
      {/* Barra de destaque lateral */}
      <div
        className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl transition-all"
        style={{ backgroundColor: colorStyle.accent }}
      />

      <div className="flex flex-col h-full justify-between pl-1 min-w-0">
        {/* Topo do Bloco: Horário, Alerta e Título */}
        <div className="flex flex-col min-w-0 flex-1 overflow-hidden group-hover:overflow-visible">
          {/* Linha de Horário e Status */}
          {compact && item.startTime && (
            <div className="flex items-center justify-between gap-1 pb-0.5 min-w-0">
              <span
                className={`font-mono tabular-nums leading-none tracking-tight block ${
                  isNarrow || isShort
                    ? 'text-[8.5px] sm:text-[9px] opacity-80 group-hover:opacity-100 group-hover:font-semibold'
                    : 'text-[9px] sm:text-[9.5px] opacity-80'
                }`}
              >
                <span className={isShort ? 'group-hover:hidden' : ''}>
                  {formatAdaptiveTime(item.startTime, item.endTime, compact, isNarrow, isShort)}
                </span>
                {isShort && (
// ... [truncado em 180 de 293 linhas para leitura eficiente pelas IAs]
```

### `src/components/email/EmailContainer.tsx` (249 linhas)
```tsx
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
      className="w-full pb-20 px-4 sm:px-8 max-w-5xl mx-auto flex flex-col gap-6 pt-6 flex-1 min-w-0"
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
```

### `src/components/email/GmailLiveRadarPanel.tsx` (614 linhas)
```tsx
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { MascotAvatar } from '@/components/conselho/MascotesIA';
import { summonMascotCompanion } from '@/lib/mascotCompanionBus';

interface ActionableEmail {
  id: string;
  threadId: string;
  from: string;
  subject: string;
  snippet: string;
  date: string;
  url: string;
}

type PriorityBucket = 'urgente' | 'acao' | 'arquivar' | 'excluir';

const BUCKET_META: Record<
  PriorityBucket,
  {
    label: string;
    subtitle: string;
    icon: string;
    badgeClass: string;
    cardBorder: string;
    order: number;
  }
> = {
  urgente: {
    label: 'Urgente',
    subtitle: 'Saúde, TOPPAN, prazos críticos',
    icon: 'priority_high',
    badgeClass: 'bg-medusa-alert/18 border-medusa-alert/45 text-medusa-alert',
    cardBorder: 'border-medusa-alert/45 hover:border-medusa-alert/75',
    order: 0,
  },
  acao: {
    label: 'Precisa de ação',
    subtitle: 'Faturas, respostas e decisões',
    icon: 'task_alt',
    badgeClass: 'bg-medusa-primary/18 border-medusa-primary/45 text-[#2A7A73] dark:text-medusa-primary',
    cardBorder: 'border-medusa-primary/45 hover:border-medusa-primary/75',
    order: 1,
  },
  arquivar: {
    label: 'Candidatas a arquivar',
    subtitle: 'Informativos e IA-Hub resolvido',
    icon: 'archive',
    badgeClass: 'bg-medusa-support/18 border-medusa-support/45 text-[#2E6F40] dark:text-medusa-support',
    cardBorder: 'border-medusa-support/40 hover:border-medusa-support/70',
    order: 2,
  },
  excluir: {
    label: 'Candidatas a exclusão',
    subtitle: 'Promoções e descartáveis (você decide)',
    icon: 'delete_sweep',
    badgeClass: 'bg-surface-secondary border-border/70 text-text-muted',
    cardBorder: 'border-border/70 hover:border-border-strong',
    order: 3,
  },
};

function classifyEmailBucket(em: ActionableEmail): PriorityBucket {
  const hay = `${em.from} ${em.subject} ${em.snippet}`.toLowerCase();

  if (
    /(toppan|\brh\b|ciee|cruzeiro do sul|m[eé]dico|laudo|exame|consulta|retorno|holerite|efetiva[çc][ãa]o|gest[ãa]o|prova|matr[íi]cula|oportunidade|vaga|processo seletivo|urgente|prazo.*(hoje|amanh[ãa]|48h)|\[decisao-humana\])/.test(
      hay
    )
  ) {
    return 'urgente';
  }

  if (
    /(promo[çc][ãa]o|oferta|desconto|cupom|black friday|unsubscribe|descadastrar|newsletter|vagas? recomendadas|linkedin.*alert)/.test(
      hay
    )
  ) {
    return 'excluir';
  }

  if (
    /(inter|nubank|picpay|fatura|boleto|vencimento)/.test(hay)
  ) {
    return 'acao';
  }

  return 'acao';
}

function explainBucketReason(em: ActionableEmail, bucket: PriorityBucket): string {
  const hay = `${em.from} ${em.subject} ${em.snippet}`.toLowerCase();
  if (bucket === 'urgente') {
    if (/(m[eé]dico|laudo|exame|consulta)/.test(hay)) return 'Motivo: envolve saúde, exame ou consulta médica.';
    if (/(toppan|\brh\b|ciee|efetiva)/.test(hay)) return 'Motivo: assunto direto de trabalho (TOPPAN/CIEE/RH).';
    if (/(cruzeiro do sul|prova|matr[íi]cula)/.test(hay)) return 'Motivo: prazo ou aviso acadêmico da faculdade.';
    return 'Motivo: contém prazo crítico ou decisão prioritária.';
  }
  if (bucket === 'excluir') return 'Motivo: padrão promocional/newsletter — seguro para descartar.';
  if (bucket === 'arquivar') return 'Motivo: informativo já resolvido — seguro para arquivar.';
  if (/(inter|nubank|picpay|fatura|boleto|vencimento)/.test(hay)) return 'Motivo: movimentação bancária ou fatura para conferir em Finanças.';
  return 'Motivo: pode exigir uma resposta curta ou registro na Agenda.';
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
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [useDirectGoogle, setUseDirectGoogle] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Padrão = 'dashboard' (prioridades em destaque, NÃO lista crua de todos os e-mails)
  const [activeView, setActiveView] = useState<'dashboard' | PriorityBucket | 'all'>('dashboard');

  const loadEmails = async (forcePulse = false) => {
    setLoading(true);
    setIslandState('processing');
    try {
      // 1. Tenta primeiro Google OAuth direto (Fase 4)
      if (forcePulse) {
        await fetch('/api/google/sync', { method: 'POST' }).catch(() => null);
      }
      const gRes = await fetch('/api/google/sync', { cache: 'no-store' }).catch(() => null);
      const gData = gRes && gRes.ok ? await gRes.json().catch(() => null) : null;
      if (gData?.ok && gData.connected && Array.isArray(gData.emails)) {
        const mapped: ActionableEmail[] = gData.emails.map(
          (row: {
            message_id?: string;
            thread_id?: string;
            from_header?: string;
            subject?: string;
            snippet?: string;
            received_at?: string;
            gmail_url?: string;
          }) => ({
            id: String(row.message_id || ''),
            threadId: String(row.thread_id || row.message_id || ''),
            from: String(row.from_header || ''),
            subject: String(row.subject || '(sem assunto)'),
            snippet: String(row.snippet || ''),
            date: row.received_at
              ? new Date(row.received_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
              : '',
            url: String(row.gmail_url || `https://mail.google.com/mail/u/0/#inbox/${row.thread_id || ''}`),
          }),
        );
        setUseDirectGoogle(true);
        setEmails(mapped);
        setUpdatedAt(typeof gData.lastSyncAt === 'string' ? gData.lastSyncAt : new Date().toISOString());
        setSource('Gmail OAuth direto');
        if (forcePulse) setNotice(`Gmail sincronizado (${mapped.length} mensagens).`);
        return;
      }

      // 2. Fallback para ponte legada enquanto Google OAuth não for conectado
      setUseDirectGoogle(false);
      const r = await callIaHub({ action: forcePulse ? 'atualizar_pulse' : 'estado' });
      if (r && r.ok && Array.isArray(r.emailsAcionaveis)) {
        setEmails(r.emailsAcionaveis);
        setUpdatedAt(typeof r.emailsUpdatedAt === 'string' ? r.emailsUpdatedAt : null);
        setSource(typeof r.source === 'string' ? r.source : null);
        if (forcePulse) setNotice(`Caixa atualizada (${r.emailsAcionaveis.length} mensagens classificadas).`);
      } else {
        setNotice('Conecte sua conta Google em Configurações para sincronizar o Gmail direto.');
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

  const classified = useMemo(() => {
    return emails
      .map((em) => ({ em, bucket: classifyEmailBucket(em) }))
      .sort((a, b) => BUCKET_META[a.bucket].order - BUCKET_META[b.bucket].order);
  }, [emails]);

  const byBucket = useMemo(() => {
    const acc: Record<PriorityBucket, ActionableEmail[]> = {
      urgente: [],
      acao: [],
      arquivar: [],
      excluir: [],
    };
    for (const item of classified) acc[item.bucket].push(item.em);
    return acc;
  }, [classified]);

  const displayedList = useMemo(() => {
    if (activeView === 'all') return classified;
    if (activeView === 'dashboard') {
      // No Dashboard principal: foco APENAS em Urgente e Precisa de ação
      return classified.filter((x) => x.bucket === 'urgente' || x.bucket === 'acao');
    }
    return classified.filter((x) => x.bucket === activeView);
  }, [classified, activeView]);

  const handleAction = async (
    em: ActionableEmail,
    op: 'ler' | 'arquivar' | 'excluir' | 'analisar_ia' | 'ignorar'
  ) => {
    if (op === 'ignorar') {
      setEmails((prev) => prev.filter((x) => x.id !== em.id));
      playFeedback('press');
      return;
    }

    if (op === 'analisar_ia') {
      const bucket = classifyEmailBucket(em);
      setBusyId(em.id);
      setIslandState('processing');
      try {
        const res = await fetch('/api/ia', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
// ... [truncado em 240 de 614 linhas para leitura eficiente pelas IAs]
```

### `src/lib/google/googleClient.ts` (689 linhas)
```ts
/**
 * MEDUSA — Cliente Oficial Google OAuth 2.0 (Fase 4)
 *
 * Conecta Gmail, Google Calendar e Google Tasks diretamente pelas APIs oficiais do Google,
 * com PKCE S256, state anti-CSRF, refresh automático e tokens criptografados (AES-256-GCM)
 * no Supabase (RLS fail-closed, service_role apenas no servidor).
 */

import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { decryptOAuthToken, encryptOAuthToken } from './tokenCrypto';
import {
  fromGoogleCalendarEvent,
  type GoogleCalendarApiEvent,
} from '@/domains/calendar/providers';

export const GOOGLE_OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/tasks',
] as const;

export type EmailPriorityBucket = 'urgente' | 'acao' | 'arquivar' | 'excluir';

export interface GoogleConnectionRow {
  owner_key: string;
  google_email: string | null;
  scopes: string[];
  access_token_enc: string | null;
  refresh_token_enc: string | null;
  token_expires_at: string | null;
  status: 'connected' | 'needs_reauth' | 'disconnected' | 'error';
  calendar_sync_token: string | null;
  gmail_history_id: string | null;
  last_sync_at: string | null;
  last_error: string | null;
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    (process.env.GOOGLE_OAUTH_CLIENT_ID || '').trim() &&
      (process.env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim(),
  );
}

export function getGoogleRedirectUri(requestOrigin?: string): string {
  const explicit = (process.env.GOOGLE_OAUTH_REDIRECT_URI || '').trim();
  if (explicit) return explicit;
  const base = (requestOrigin || process.env.NEXT_PUBLIC_APP_URL || 'https://medusa-livid-iota.vercel.app').replace(
    /\/+$/,
    '',
  );
  return `${base}/api/google/oauth/callback`;
}

export function buildGoogleAuthUrl(params: {
  state: string;
  codeChallenge: string;
  redirectUri: string;
}): string {
  const clientId = (process.env.GOOGLE_OAUTH_CLIENT_ID || '').trim();
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', params.redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', GOOGLE_OAUTH_SCOPES.join(' '));
  url.searchParams.set('access_type', 'offline');
  url.searchParams.set('prompt', 'consent');
  url.searchParams.set('include_granted_scopes', 'true');
  url.searchParams.set('state', params.state);
  url.searchParams.set('code_challenge', params.codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  return url.toString();
}

export interface GoogleTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  token_type?: string;
  error?: string;
  error_description?: string;
}

export async function exchangeGoogleCode(params: {
  code: string;
  codeVerifier: string;
  redirectUri: string;
}): Promise<GoogleTokenResponse> {
  const clientId = (process.env.GOOGLE_OAUTH_CLIENT_ID || '').trim();
  const clientSecret = (process.env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim();
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    code: params.code,
    code_verifier: params.codeVerifier,
    redirect_uri: params.redirectUri,
    grant_type: 'authorization_code',
  });

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    cache: 'no-store',
  });
  const data = (await res.json().catch(() => ({}))) as GoogleTokenResponse;
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || `Google token HTTP ${res.status}`);
  }
  return data;
}

export async function fetchGoogleUserEmail(accessToken: string): Promise<string | null> {
  const res = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const data = (await res.json().catch(() => ({}))) as { email?: string };
  return typeof data.email === 'string' ? data.email : null;
}

export async function getGoogleConnection(
  ownerKey = FINANCE_OWNER_KEY,
): Promise<GoogleConnectionRow | null> {
  const rows = await sbRest<GoogleConnectionRow[]>(
    `google_oauth_connections?owner_key=eq.${encodeURIComponent(ownerKey)}&limit=1`,
  ).catch(() => []);
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

export async function saveGoogleConnectionTokens(params: {
  ownerKey?: string;
  googleEmail: string | null;
  accessToken: string;
  refreshToken?: string | null;
  expiresInSeconds?: number;
  scopes: string[];
}): Promise<void> {
  const ownerKey = params.ownerKey || FINANCE_OWNER_KEY;
  const existing = await getGoogleConnection(ownerKey);
  const expiresAt = new Date(Date.now() + Math.max(60, (params.expiresInSeconds || 3600) - 60) * 1000).toISOString();

  await sbRest('google_oauth_connections?on_conflict=owner_key', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: {
      owner_key: ownerKey,
      google_email: params.googleEmail || existing?.google_email || null,
      scopes: params.scopes.length > 0 ? params.scopes : existing?.scopes || [],
      access_token_enc: encryptOAuthToken(params.accessToken),
      refresh_token_enc: params.refreshToken
        ? encryptOAuthToken(params.refreshToken)
        : existing?.refresh_token_enc || null,
      token_expires_at: expiresAt,
      status: 'connected',
      last_error: null,
      updated_at: new Date().toISOString(),
    },
  });
}

export async function getValidGoogleAccessToken(
  ownerKey = FINANCE_OWNER_KEY,
): Promise<{ accessToken: string; conn: GoogleConnectionRow }> {
  const conn = await getGoogleConnection(ownerKey);
  if (!conn || conn.status === 'disconnected' || !conn.access_token_enc) {
    throw new Error('Conta Google não conectada.');
  }

  const expiresMs = conn.token_expires_at ? Date.parse(conn.token_expires_at) : 0;
  if (expiresMs > Date.now() + 120_000) {
    return { accessToken: decryptOAuthToken(conn.access_token_enc), conn };
  }

  if (!conn.refresh_token_enc) {
    await sbRest(`google_oauth_connections?owner_key=eq.${encodeURIComponent(ownerKey)}`, {
      method: 'PATCH',
      prefer: 'return=minimal',
      body: {
        status: 'needs_reauth',
        last_error: 'Refresh token ausente — reconecte sua conta Google.',
        updated_at: new Date().toISOString(),
      },
    });
    throw new Error('Sessão Google expirada — reconecte sua conta nas Configurações.');
  }

  const refreshToken = decryptOAuthToken(conn.refresh_token_enc);
  const clientId = (process.env.GOOGLE_OAUTH_CLIENT_ID || '').trim();
  const clientSecret = (process.env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim();

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }).toString(),
    cache: 'no-store',
  });

  const data = (await res.json().catch(() => ({}))) as GoogleTokenResponse;
  if (!res.ok || !data.access_token) {
    const needsReauth = data.error === 'invalid_grant' || res.status === 400 || res.status === 401;
    await sbRest(`google_oauth_connections?owner_key=eq.${encodeURIComponent(ownerKey)}`, {
      method: 'PATCH',
      prefer: 'return=minimal',
      body: {
        status: needsReauth ? 'needs_reauth' : 'error',
        last_error: data.error_description || data.error || `Refresh HTTP ${res.status}`,
        updated_at: new Date().toISOString(),
      },
    });
    throw new Error('Não foi possível renovar o token Google — reconecte nas Configurações.');
  }

  const nextExpiresAt = new Date(Date.now() + Math.max(60, (data.expires_in || 3600) - 60) * 1000).toISOString();
  await sbRest(`google_oauth_connections?owner_key=eq.${encodeURIComponent(ownerKey)}`, {
    method: 'PATCH',
    prefer: 'return=minimal',
    body: {
      access_token_enc: encryptOAuthToken(data.access_token),
      token_expires_at: nextExpiresAt,
      status: 'connected',
      last_error: null,
      updated_at: new Date().toISOString(),
    },
  });

  return {
    accessToken: data.access_token,
    conn: { ...conn, status: 'connected', token_expires_at: nextExpiresAt },
  };
}

export function classifyGmailPriorityBucket(input: {
  from: string;
  subject: string;
  snippet: string;
  labels?: string[];
}): EmailPriorityBucket {
  const hay = `${input.from} ${input.subject} ${input.snippet}`.toLowerCase();
  const labels = input.labels || [];

  if (
    /(toppan|\brh\b|ciee|cruzeiro do sul|unicid|m[eé]dico|laudo|exame|consulta|retorno|holerite|efetiva[çc][ãa]o|gest[ãa]o|prova|matr[íi]cula|oportunidade|vaga|processo seletivo|urgente|prazo.*(hoje|amanh[ãa]|48h)|\[decisao-humana\])/.test(
      hay,
    )
  ) {
    return 'urgente';
  }

  if (
    labels.includes('CATEGORY_PROMOTIONS') ||
    /(promo[çc][ãa]o|oferta|desconto|cupom|black friday|unsubscribe|descadastrar|newsletter|vagas? recomendadas|linkedin.*alert)/.test(
      hay,
    )
  ) {
    return 'excluir';
  }

  if (/(inter|nubank|picpay|fatura|boleto|vencimento|pix|comprovante)/.test(hay)) {
    return 'acao';
  }

  if (labels.includes('CATEGORY_UPDATES') && !labels.includes('UNREAD')) {
    return 'arquivar';
  }

  return 'acao';
}

export async function syncGoogleCalendar(
  ownerKey: string,
  accessToken: string,
  existingSyncToken?: string | null,
): Promise<{ synced: number; nextSyncToken: string | null }> {
  const fetchCalendarPage = async (syncToken?: string | null) => {
    const url = new URL('https://www.googleapis.com/calendar/v3/calendars/primary/events');
    url.searchParams.set('maxResults', '100');
    if (syncToken) {
      url.searchParams.set('syncToken', syncToken);
    } else {
      url.searchParams.set('singleEvents', 'true');
      url.searchParams.set('orderBy', 'startTime');
      url.searchParams.set('timeMin', new Date(Date.now() - 7 * 86400000).toISOString());
      url.searchParams.set('timeMax', new Date(Date.now() + 45 * 86400000).toISOString());
    }
    return fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    });
  };

  let res = await fetchCalendarPage(existingSyncToken);
// ... [truncado em 300 de 689 linhas para leitura eficiente pelas IAs]
```


# BLOCO DE CÓDIGO: FINANCAS

### `src/context/FinanceContext.tsx` (377 linhas)
```tsx
'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { playFeedback } from '@/lib/audioFeedback';
import { useAgenda } from '@/context/AgendaContext';
import {
  buildDueRadar,
  computeMonthlyCashflowIntelligence,
  computePlan2027Projection,
  computeRealEquation,
} from '@/lib/finance/engine';
import {
  buildSpendingIntelligence,
  type SpendingIntelligenceReport,
} from '@/lib/finance/categorizer';
import type {
  DueRadarItem,
  FinanceBundle,
  MonthlyCashflowIntelligence,
  Plan2027Projection,
  RealEquationResult,
} from '@/lib/finance/types';

export type FinanceEntityType =
  | 'settings'
  | 'extra_income'
  | 'fixed'
  | 'variable'
  | 'card'
  | 'invoice'
  | 'debt'
  | 'goal';

export type FinanceTabId = 'visao' | 'insights' | 'cartoes' | 'fluxo' | 'openfinance';

interface FinanceContextValue {
  bundle: FinanceBundle | null;
  loading: boolean;
  saving: boolean;
  lastSavedAt: string | null;
  error: string | null;
  selectedMonth: string; // YYYY-MM
  setSelectedMonth: (ym: string) => void;
  activeTab: FinanceTabId;
  setActiveTab: (tab: FinanceTabId) => void;
  equation: RealEquationResult | null;
  cashflow: MonthlyCashflowIntelligence | null;
  radar: DueRadarItem[];
  projection2027: Plan2027Projection | null;
  intelligence: SpendingIntelligenceReport | null;
  agendaSyncedCount: number;
  refresh: () => Promise<void>;
  applyBundle: (next: FinanceBundle) => void;
  updateSettings: (patch: Record<string, unknown>) => Promise<boolean>;
  createEntity: (entity: Exclude<FinanceEntityType, 'settings'>, data: Record<string, unknown>) => Promise<boolean>;
  updateEntity: (entity: Exclude<FinanceEntityType, 'settings'>, id: string, data: Record<string, unknown>) => Promise<boolean>;
  deleteEntity: (entity: Exclude<FinanceEntityType, 'settings'>, id: string) => Promise<boolean>;
}

const FinanceContext = createContext<FinanceContextValue | undefined>(undefined);

function getDefaultReferenceMonth(): string {
  const now = new Date();
  if (now.getFullYear() === 2026 && now.getMonth() === 11 && now.getDate() >= 20) {
    return '2027-01';
  }
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function applyOptimisticPatch(
  prev: FinanceBundle,
  method: 'POST' | 'PATCH' | 'DELETE',
  payload: Record<string, unknown>,
): FinanceBundle {
  const entity = String(payload.entity || '');
  const id = String(payload.id || '');
  const data = (payload.data || {}) as Record<string, unknown>;

  if (method === 'PATCH' && entity === 'settings') {
    return {
      ...prev,
      settings: {
        ...prev.settings,
        ...(data as Partial<FinanceBundle['settings']>),
      },
    };
  }

  if (method === 'PATCH') {
    if (entity === 'fixed') {
      return {
        ...prev,
        fixedBills: prev.fixedBills.map((item) => (item.id === id ? { ...item, ...data } : item)),
      };
    }
    if (entity === 'variable') {
      return {
        ...prev,
        variableExpenses: prev.variableExpenses.map((item) => (item.id === id ? { ...item, ...data } : item)),
      };
    }
    if (entity === 'extra_income') {
      return {
        ...prev,
        extraIncomes: (prev.extraIncomes || []).map((item) => (item.id === id ? { ...item, ...data } : item)),
      };
    }
    if (entity === 'card') {
      return {
        ...prev,
        creditCards: prev.creditCards.map((item) => (item.id === id ? { ...item, ...data } : item)),
      };
    }
    if (entity === 'invoice') {
      return {
        ...prev,
        invoices: prev.invoices.map((item) => (item.id === id ? { ...item, ...data } : item)),
      };
    }
    if (entity === 'debt') {
      return {
        ...prev,
        debts: prev.debts.map((item) => (item.id === id ? { ...item, ...data } : item)),
      };
    }
    if (entity === 'goal') {
      return {
        ...prev,
        goals: prev.goals.map((item) => (item.id === id ? { ...item, ...data } : item)),
      };
    }
  }

  if (method === 'DELETE') {
    if (entity === 'fixed') return { ...prev, fixedBills: prev.fixedBills.filter((x) => x.id !== id) };
    if (entity === 'variable') return { ...prev, variableExpenses: prev.variableExpenses.filter((x) => x.id !== id) };
    if (entity === 'extra_income') return { ...prev, extraIncomes: (prev.extraIncomes || []).filter((x) => x.id !== id) };
    if (entity === 'card') {
      return {
        ...prev,
        creditCards: prev.creditCards.filter((x) => x.id !== id),
        invoices: prev.invoices.filter((x) => x.card_id !== id),
      };
    }
    if (entity === 'invoice') return { ...prev, invoices: prev.invoices.filter((x) => x.id !== id) };
    if (entity === 'debt') return { ...prev, debts: prev.debts.filter((x) => x.id !== id) };
    if (entity === 'goal') return { ...prev, goals: prev.goals.filter((x) => x.id !== id) };
  }

  return prev;
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { addExternalItem } = useAgenda();
  const [bundle, setBundle] = useState<FinanceBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>(getDefaultReferenceMonth);
  const [activeTab, setActiveTab] = useState<FinanceTabId>('visao');
  const dueAlertPlayedRef = useRef(false);
  const bundleRef = useRef<FinanceBundle | null>(null);
  bundleRef.current = bundle;

  const refresh = useCallback(async () => {
    if (pathname === '/login') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/financas', { cache: 'no-store' });
      if (res.status === 401) {
        setLoading(false);
        return;
      }
      const data = (await res.json()) as { ok?: boolean; bundle?: FinanceBundle; error?: string };
      if (!res.ok || !data.ok || !data.bundle) {
        setError(data.error || 'Falha ao carregar finanças do Supabase.');
      } else {
        setBundle(data.bundle);
      }
    } catch {
      setError('Sem conexão com /api/financas.');
    } finally {
      setLoading(false);
    }
  }, [pathname]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const applyBundle = useCallback((next: FinanceBundle) => {
    setBundle(next);
    setLastSavedAt(new Date().toISOString());
    setError(null);
  }, []);

  /**
   * Optimistic UI (0ms response!):
   * Applies local patch & subtle audio immediately; rolls back cleanly if Supabase rejects.
   */
  const mutate = useCallback(
    async (
      method: 'POST' | 'PATCH' | 'DELETE',
      payload: Record<string, unknown>,
      playDeleteSound = false,
    ): Promise<boolean> => {
      const snapshot = bundleRef.current;
      if (snapshot && (method === 'PATCH' || method === 'DELETE')) {
        setBundle(applyOptimisticPatch(snapshot, method, payload));
      }
      playFeedback(playDeleteSound ? 'delete' : 'finance_confirm');
      setSaving(true);
      setError(null);
// ... [truncado em 220 de 377 linhas para leitura eficiente pelas IAs]
```

### `src/lib/finance/engine.ts` (1102 linhas)
```ts
import type {
  CashflowDayEvent,
  DueRadarItem,
  ExtractedFinanceDocument,
  FinanceBundle,
  FinanceCopilotAction,
  MonthlyCashflowIntelligence,
  Plan2027Projection,
  RealEquationResult,
  UploadDiffPreview,
} from './types';

function round2(n: number): number {
  return Math.round((Number(n) || 0) * 100) / 100;
}

export function clampDayInMonth(year: number, month1Based: number, day: number): string {
  const lastDay = new Date(year, month1Based, 0).getDate();
  const safeDay = Math.max(1, Math.min(lastDay, Math.round(day || 1)));
  return `${year}-${String(month1Based).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

export function parseIsoDateParts(iso: string): { year: number; month: number; day: number } {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

export function diffDaysIso(fromIso: string, toIso: string): number {
  const a = parseIsoDateParts(fromIso);
  const b = parseIsoDateParts(toIso);
  const utcA = Date.UTC(a.year, a.month - 1, a.day);
  const utcB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((utcB - utcA) / 86400000);
}

export function addMonthsYm(ym: string, offset: number): string {
  const [yStr, mStr] = ym.split('-');
  const y = Number(yStr) || 2027;
  const m = (Number(mStr) || 1) - 1;
  const d = new Date(Date.UTC(y, m + offset, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function formatYmLabel(ym: string): string {
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const [y, m] = ym.split('-');
  const idx = Number(m) - 1;
  if (idx < 0 || idx > 11) return ym;
  return `${months[idx]}/${String(y).slice(-2)}`;
}

/**
 * A Equação Viva (Fonte Única de Verdade):
 * SALDO REAL = (Salário dia 15 + Salário dia 30)
 *            − Fixos (ativos)
 *            − Variáveis (comprometidas no mês)
 *            − Faturas (vencendo no mês com status != paga)
 *            − Parcela mensal das dívidas ativas
 * Metas (óculos / reserva) e Plano 2027 ficam FORA da subtração.
 */
export function computeRealEquation(bundle: FinanceBundle, referenceMonth: string): RealEquationResult {
  const balanceAnchorMonth = bundle.settings.balance_anchor_month || '2027-01';
  const includeInitial = bundle.settings.include_current_balance_in_equation !== false;
  // Saldo inicial / virada entra SOMENTE no mês âncora (nunca vaza para meses futuros)
  const balanceAppliedThisMonth = includeInitial && referenceMonth === balanceAnchorMonth;
  const saldoInicial = balanceAppliedThisMonth ? round2(bundle.settings.current_balance) : 0;

  const salaryDay15 = round2(bundle.settings.salary_day_15);
  const salaryDay30 = round2(bundle.settings.salary_day_30);
  const monthlyPremium = round2(bundle.settings.monthly_premium_amount ?? 0);
  const vaAmount = round2(bundle.settings.va_amount ?? 0);
  const vaPassThroughMother = bundle.settings.va_pass_through_mother !== false;
  const vaFreeCash = vaPassThroughMother ? 0 : vaAmount;

  // Isolamento estrito de mês: bônus/extra pertence EXCLUSIVAMENTE ao seu reference_month
  const entradasExtras = round2(
    (bundle.extraIncomes || [])
      .filter((e) => (e.reference_month || e.received_date.slice(0, 7)) === referenceMonth)
      .reduce((acc, e) => acc + (Number(e.amount) || 0), 0),
  );
  const entradas = round2(saldoInicial + salaryDay15 + salaryDay30 + monthlyPremium + vaFreeCash + entradasExtras);

  const fixos = round2(
    bundle.fixedBills
      .filter((b) => b.is_active)
      .reduce((acc, b) => acc + (Number(b.amount) || 0), 0),
  );

  // Isolamento estrito de mês para gastos variáveis
  const variaveis = round2(
    bundle.variableExpenses
      .filter((v) => (v.reference_month || v.committed_date.slice(0, 7)) === referenceMonth)
      .reduce((acc, v) => acc + (Number(v.amount) || 0), 0),
  );

  const faturas = round2(
    bundle.invoices
      .filter((inv) => inv.reference_month === referenceMonth && inv.status !== 'paga')
      .reduce((acc, inv) => acc + (Number(inv.amount) || 0), 0),
  );

  const parcelaDivida = round2(
    bundle.debts
      .filter((d) => !d.is_paid_off && d.paid_installments < d.total_installments)
      .reduce((acc, d) => {
        const remaining = Math.max(0, d.total_amount - d.paid_installments * d.monthly_installment);
        const installment = d.monthly_installment > 0 ? Math.min(d.monthly_installment, remaining) : 0;
        return acc + installment;
      }, 0),
  );

  const totalSaidas = round2(fixos + variaveis + faturas + parcelaDivida);
  const saldoReal = round2(entradas - totalSaidas);

  return {
    referenceMonth,
    saldoInicial,
    balanceAppliedThisMonth,
    balanceAnchorMonth,
    monthlyPremium,
    vaAmount,
    vaPassThroughMother,
    entradasExtras,
    entradas,
    salaryDay15,
    salaryDay30,
    fixos,
    variaveis,
    faturas,
    parcelaDivida,
    totalSaidas,
    saldoReal,
    isNegative: saldoReal < 0,
  };
}

/**
 * Inteligência Cronológica do Mês (d01 -> d30):
 * Lê TODAS as entidades da guia (Virada isolada, Salário d15/d30, Prêmio, VA, Extras, Fixos, Variáveis,
 * Faturas com dia planejado de pagamento, Dívidas e Open Finance) para mostrar o saldo dia a dia,
 * o momento de maior aperto e alertas objetivos.
 */
export function computeMonthlyCashflowIntelligence(
  bundle: FinanceBundle,
  referenceMonth: string,
): MonthlyCashflowIntelligence {
  const eq = computeRealEquation(bundle, referenceMonth);
  const rawEvents: Array<Omit<CashflowDayEvent, 'runningBalance'>> = [];
  const cardById = new Map(bundle.creditCards.map((c) => [c.id, c]));

  if (eq.saldoInicial > 0) {
    rawEvents.push({
      id: 'virada-saldo',
      day: 1,
      label: `Virada de ${formatYmLabel(referenceMonth)}`,
      kind: 'in',
      category: 'virada',
      amount: eq.saldoInicial,
      note: bundle.settings.balance_purpose || 'Faculdade, Mãe e Pai',
    });
  }

  if (eq.salaryDay15 > 0) {
    rawEvents.push({
      id: 'sal-1',
      day: bundle.settings.payday_1 || 15,
      label: '1ª parcela salário',
      kind: 'in',
      category: 'salario',
      amount: eq.salaryDay15,
    });
  }

  if (eq.monthlyPremium > 0) {
    rawEvents.push({
      id: 'premio-mensal',
      day: bundle.settings.payday_1 || 15,
      label: 'Prêmio mensal',
      kind: 'in',
      category: 'premio',
      amount: eq.monthlyPremium,
    });
  }

  if (eq.vaAmount > 0) {
    rawEvents.push({
      id: 'va-beneficio',
      day: bundle.settings.payday_1 || 15,
      label: eq.vaPassThroughMother ? 'VA (repasse integral → Mãe)' : 'Vale Alimentação',
      kind: eq.vaPassThroughMother ? 'info' : 'in',
      category: 'va',
      amount: eq.vaAmount,
      note: eq.vaPassThroughMother ? 'Neutro no caixa livre' : 'Soma no caixa livre',
    });
  }

  if (eq.salaryDay30 > 0) {
    rawEvents.push({
      id: 'sal-2',
      day: bundle.settings.payday_2 || 30,
      label: '2ª parcela salário',
      kind: 'in',
      category: 'salario',
      amount: eq.salaryDay30,
    });
  }

  for (const ex of bundle.extraIncomes || []) {
    if ((ex.reference_month || ex.received_date.slice(0, 7)) !== referenceMonth || ex.amount <= 0) continue;
    const day = parseIsoDateParts(ex.received_date).day;
    rawEvents.push({
      id: `ex-${ex.id}`,
      day,
      label: ex.name,
      kind: 'in',
      category: 'extra',
      amount: round2(ex.amount),
      note: 'Entrada só deste mês',
    });
  }

  for (const b of bundle.fixedBills) {
    if (!b.is_active || b.amount <= 0) continue;
    rawEvents.push({
      id: `fix-${b.id}`,
      day: b.due_day,
      label: b.name,
      kind: 'out',
      category: 'fixo',
      amount: round2(b.amount),
    });
  }

  for (const v of bundle.variableExpenses) {
    if ((v.reference_month || v.committed_date.slice(0, 7)) !== referenceMonth || v.amount <= 0) continue;
    rawEvents.push({
      id: `var-${v.id}`,
      day: parseIsoDateParts(v.committed_date).day,
      label: v.name,
      kind: 'out',
      category: 'variavel',
      amount: round2(v.amount),
    });
  }

  for (const inv of bundle.invoices) {
    if (inv.reference_month !== referenceMonth || inv.status === 'paga' || inv.amount <= 0) continue;
    const card = cardById.get(inv.card_id);
    const officialDay = inv.due_date ? parseIsoDateParts(inv.due_date).day : card?.due_day || 25;
    const payDay = card?.planned_pay_day || officialDay;
    rawEvents.push({
      id: `inv-${inv.id}`,
      day: payDay,
      label: `Fatura ${card?.name || 'Cartão'}`,
      kind: 'out',
      category: 'fatura',
      amount: round2(inv.amount),
      note:
        card?.planned_pay_day && card.planned_pay_day !== officialDay
          ? `Vence dia ${officialDay} · pago dia ${card.planned_pay_day}`
          : `Vence dia ${officialDay}`,
    });
  }

  for (const d of bundle.debts) {
    if (d.is_paid_off || d.monthly_installment <= 0 || d.paid_installments >= d.total_installments) continue;
    rawEvents.push({
      id: `debt-${d.id}`,
      day: d.due_day || 30,
      label: `${d.name} (${d.paid_installments + 1}/${d.total_installments})`,
      kind: 'out',
      category: 'divida',
      amount: round2(d.monthly_installment),
    });
  }

  // Entradas do mesmo dia caem antes das saídas do mesmo dia
  const kindRank = (k: 'in' | 'out' | 'info') => (k === 'in' ? 0 : k === 'info' ? 1 : 2);
  rawEvents.sort((a, b) => a.day - b.day || kindRank(a.kind) - kindRank(b.kind) || b.amount - a.amount);

  let running = 0;
  let lowestBalance = Number.POSITIVE_INFINITY;
  let tightestDay: number | null = null;
  const events: CashflowDayEvent[] = rawEvents.map((ev) => {
    if (ev.kind === 'in') running = round2(running + ev.amount);
    else if (ev.kind === 'out') running = round2(running - ev.amount);
    if (ev.kind !== 'info' && running < lowestBalance) {
      lowestBalance = running;
      tightestDay = ev.day;
    }
    return { ...ev, runningBalance: running };
  });

  if (!Number.isFinite(lowestBalance)) lowestBalance = eq.saldoReal;

  const openFinanceLiquidTotal = round2(
    bundle.pluggyAccounts
      .filter((a) => a.account_type !== 'CREDIT')
      .reduce((acc, a) => acc + (Number(a.balance) || 0), 0),
  );

  const insights: MonthlyCashflowIntelligence['insights'] = [];
  const copilotActions: FinanceCopilotAction[] = [];

  // 1. Alocação inteligente da Virada (recalcula ao vivo conforme qualquer edição)
  if (eq.balanceAppliedThisMonth && eq.saldoInicial > 0) {
    const faculdade = bundle.fixedBills.find((b) => b.is_active && /facul/i.test(b.name))?.amount ?? 0;
    const aluguelMae = bundle.fixedBills.find((b) => b.is_active && /aluguel|m[aã]e/i.test(b.name))?.amount ?? 0;
    const pai = eq.parcelaDivida;
    const priorityCore = round2(faculdade + aluguelMae + pai);
    const leftover = round2(eq.saldoInicial - priorityCore);
    insights.push({
      id: 'ins-virada',
      tone: leftover >= 0 ? 'good' : 'warning',
      title: `Virada de ${formatYmLabel(referenceMonth)} (${formatBrlStr(eq.saldoInicial)})`,
      detail:
// ... [truncado em 320 de 1102 linhas para leitura eficiente pelas IAs]
```

### `src/components/financas/FinanceContainer.tsx` (2565 linhas)
```tsx
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useFinance, type FinanceTabId } from '@/context/FinanceContext';
import { playFeedback } from '@/lib/audioFeedback';
import { useReactiveHighlight } from '@/lib/aiPanelBus';
import {
  addMonthsYm,
  computeInvoiceCycleProgress,
  formatYmLabel,
  parseBrazilianMoney,
} from '@/lib/finance/engine';
import type {
  FinanceCreditCard,
  FinanceDebt,
  FinanceExtraIncome,
  FinanceFixedBill,
  FinanceGoal,
  FinanceInvoice,
  FinanceVariableExpense,
  InvoiceStatus,
} from '@/lib/finance/types';
import { AnimatedMoney, formatBrl } from './AnimatedMoney';
import { FinanceUploadPanel } from './FinanceUploadPanel';
import { FinanceRealDecisionsPanel } from './FinanceRealDecisionsPanel';
import { FinanceCategoryInsights } from './FinanceCategoryInsights';

const FINANCE_TABS: Array<{ id: FinanceTabId; label: string; icon: string }> = [
  { id: 'visao', label: 'Visão Geral', icon: 'space_dashboard' },
  { id: 'cartoes', label: 'Cartões & Faturas', icon: 'credit_card' },
  { id: 'fluxo', label: 'Entradas, Fixos & Variáveis', icon: 'receipt_long' },
  { id: 'insights', label: 'Raio-X de Gastos', icon: 'donut_large' },
  { id: 'openfinance', label: 'Open Finance', icon: 'account_balance' },
];

function parseInputNum(raw: string): number {
  const parsed = parseBrazilianMoney(raw);
  return parsed !== null ? parsed : 0;
}

function defaultDateForMonth(ym: string): string {
  const today = new Date().toISOString().slice(0, 10);
  if (today.startsWith(ym)) return today;
  return `${ym}-15`;
}

function cardInitials(slug: string, name: string): string {
  if (slug === 'inter') return 'INTER';
  if (slug === 'nubank') return 'NU';
  if (slug === 'picpay') return 'PIC';
  return name.slice(0, 4).toUpperCase();
}

export function FinanceContainer() {
  const {
    bundle,
    loading,
    saving,
    error,
    selectedMonth,
    setSelectedMonth,
    activeTab,
    setActiveTab,
    equation,
    cashflow,
    radar,
    projection2027,
    intelligence,
    updateSettings,
    createEntity,
    updateEntity,
    deleteEntity,
  } = useFinance();

  const reduced = useReducedMotion();
  const cardsHighlight = useReactiveHighlight('finance-cards');
  const fixedHighlight = useReactiveHighlight('finance-fixed');
  const varsHighlight = useReactiveHighlight('finance-variables');

  // Inline editors state
  const [editingIncome, setEditingIncome] = useState(false);
  const [balanceDraft, setBalanceDraft] = useState('');
  const [balanceAnchorDraft, setBalanceAnchorDraft] = useState('2027-01');
  const [sal15Draft, setSal15Draft] = useState('');
  const [sal30Draft, setSal30Draft] = useState('');
  const [premiumDraft, setPremiumDraft] = useState('150,00');
  const [vaDraft, setVaDraft] = useState('230,00');
  const [vaMotherDraft, setVaMotherDraft] = useState(true);
  const [payday1Draft, setPayday1Draft] = useState('15');
  const [payday2Draft, setPayday2Draft] = useState('30');

  // Quick-add bar on Visão Geral (variável / entrada extra sem trocar de aba)
  const [quickMode, setQuickMode] = useState<'variable' | 'extra_income'>('variable');
  const [quickName, setQuickName] = useState('');
  const [quickAmount, setQuickAmount] = useState('');
  const [quickDate, setQuickDate] = useState(() => defaultDateForMonth('2027-01'));
  const [showFullTimeline, setShowFullTimeline] = useState(false);

  // Extra incomes CRUD state
  const [extraName, setExtraName] = useState('');
  const [extraAmount, setExtraAmount] = useState('');
  const [extraDate, setExtraDate] = useState(() => defaultDateForMonth('2027-01'));
  const [editingExtraId, setEditingExtraId] = useState<string | null>(null);
  const [editExtraDraft, setEditExtraDraft] = useState<{ name: string; amount: string; received_date: string }>({
    name: '',
    amount: '',
    received_date: '',
  });

  // Fixed bills CRUD state
  const [addingFixed, setAddingFixed] = useState(false);
  const [newFixedName, setNewFixedName] = useState('');
  const [newFixedAmount, setNewFixedAmount] = useState('');
  const [newFixedDay, setNewFixedDay] = useState('10');
  const [newFixedCat, setNewFixedCat] = useState('essencial');
  const [editingFixedId, setEditingFixedId] = useState<string | null>(null);
  const [editFixedDraft, setEditFixedDraft] = useState<{ name: string; amount: string; due_day: string; category: string }>({
    name: '',
    amount: '',
    due_day: '10',
    category: 'essencial',
  });

  // Variable expenses CRUD state
  const [varName, setVarName] = useState('');
  const [varAmount, setVarAmount] = useState('');
  const [varDate, setVarDate] = useState(() => defaultDateForMonth('2027-01'));
  const [editingVarId, setEditingVarId] = useState<string | null>(null);
  const [editVarDraft, setEditVarDraft] = useState<{ name: string; amount: string; committed_date: string }>({
    name: '',
    amount: '',
    committed_date: '',
  });

  useEffect(() => {
    const nextDefault = defaultDateForMonth(selectedMonth);
    setVarDate(nextDefault);
    setExtraDate(nextDefault);
    setQuickDate(nextDefault);
  }, [selectedMonth]);

  // Cards & Invoices CRUD state
  const [addingCard, setAddingCard] = useState(false);
  const [newCardName, setNewCardName] = useState('');
  const [newCardColor, setNewCardColor] = useState('#94DFC8');
  const [newCardClose, setNewCardClose] = useState('18');
  const [newCardDue, setNewCardDue] = useState('25');
  const [newCardLimit, setNewCardLimit] = useState('1000');

  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [editCardDraft, setEditCardDraft] = useState<{
    name: string;
    closing_day: string;
    due_day: string;
    credit_limit: string;
  }>({ name: '', closing_day: '18', due_day: '25', credit_limit: '1000' });

  const [editingInvoiceKey, setEditingInvoiceKey] = useState<string | null>(null);
  const [editInvoiceDraft, setEditInvoiceDraft] = useState<{
    amount: string;
    status: InvoiceStatus;
    due_date: string;
  }>({ amount: '', status: 'aberta', due_date: '' });

  // Debts, Goals & Plan 2027 inline editors
  const [editingDebtId, setEditingDebtId] = useState<string | null>(null);
  const [editDebtDraft, setEditDebtDraft] = useState<{
    name: string;
    total_amount: string;
    monthly_installment: string;
    total_installments: string;
    paid_installments: string;
    due_day: string;
  }>({ name: '', total_amount: '', monthly_installment: '', total_installments: '1', paid_installments: '0', due_day: '15' });

  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [editGoalDraft, setEditGoalDraft] = useState<{
    name: string;
    target_amount: string;
    current_amount: string;
    target_date: string;
  }>({ name: '', target_amount: '', current_amount: '', target_date: '' });

  const [editingPlan2027, setEditingPlan2027] = useState(false);
  const [planMonthlyDraft, setPlanMonthlyDraft] = useState('450');
  const [planStartDraft, setPlanStartDraft] = useState('2027-01');

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const monthOptions = useMemo(
    () => [-1, 0, 1, 2, 3, 4].map((offset) => addMonthsYm('2027-01', offset)),
    [],
  );

  const transition = reduced ? { duration: 0.01 } : { duration: 0.24, ease: [0.16, 1, 0.3, 1] as const };
  const tapScale = reduced ? undefined : { scale: 0.97 };

  // 5 marcos resumidos da Linha do Caixa (estilo visual Modelo 1)
  const keyMilestones = useMemo(() => {
    if (!cashflow) return [];
    const grouped = new Map<number, { day: number; label: string; net: number; hasOut: boolean; hasIn: boolean }>();
    for (const ev of cashflow.events) {
      if (ev.kind === 'info') continue;
      const existing = grouped.get(ev.day);
      const delta = ev.kind === 'in' ? ev.amount : -ev.amount;
      if (!existing) {
        grouped.set(ev.day, {
          day: ev.day,
          label: ev.label,
          net: delta,
          hasIn: ev.kind === 'in',
          hasOut: ev.kind === 'out',
        });
      } else {
        existing.net = Math.round((existing.net + delta) * 100) / 100;
        existing.hasIn = existing.hasIn || ev.kind === 'in';
        existing.hasOut = existing.hasOut || ev.kind === 'out';
        if (Math.abs(delta) > 250) existing.label = ev.label;
      }
    }
    return Array.from(grouped.values()).sort((a, b) => a.day - b.day).slice(0, 6);
  }, [cashflow]);

  const switchTab = (next: FinanceTabId) => {
    playFeedback('press');
    setActiveTab(next);
  };

  if (loading) {
    return (
      <main id="financas-main" className="w-full min-w-0 max-w-5xl mx-auto pb-20 px-4 sm:px-7 flex flex-col gap-5 pt-5 flex-1">
        <div className="h-10 w-56 rounded-2xl bg-surface animate-pulse" />
        <div className="h-44 rounded-3xl bg-surface border border-border/60 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-64 rounded-2xl bg-surface border border-border/60 animate-pulse" />
          <div className="h-64 rounded-2xl bg-surface border border-border/60 animate-pulse" />
        </div>
      </main>
    );
  }

  if (!bundle || !equation) {
    return (
      <main id="financas-main" className="w-full min-w-0 max-w-5xl mx-auto pb-20 px-4 sm:px-7 pt-6 flex-1">
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 space-y-2">
          <h1 className="text-lg font-semibold text-text-primary">Não foi possível carregar Finanças</h1>
          <p className="text-[13px] text-text-secondary">{error || 'Verifique sua sessão e tente recarregar.'}</p>
        </div>
      </main>
    );
  }

  // Isolamento estrito por mês
  const monthVariables = bundle.variableExpenses.filter(
    (v) => (v.reference_month || v.committed_date.slice(0, 7)) === selectedMonth,
  );
  const monthExtras = (bundle.extraIncomes || []).filter(
    (e) => (e.reference_month || e.received_date.slice(0, 7)) === selectedMonth,
  );
  const includeInitialBalance = bundle.settings.include_current_balance_in_equation !== false;
// ... [truncado em 260 de 2565 linhas para leitura eficiente pelas IAs]
```

### `src/components/financas/FinanceRealDecisionsPanel.tsx` (687 linhas)
```tsx
'use client';

import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { playFeedback } from '@/lib/audioFeedback';
import { useFinance } from '@/context/FinanceContext';
import { triggerReactiveHighlight, useReactiveHighlight } from '@/lib/aiPanelBus';
import { AnimatedMoney, formatBrl } from './AnimatedMoney';
import type { FinanceBundle, FinancePluggyTransaction, PluggyItemStatus } from '@/lib/finance/types';

type SmartFitStatus = 'pendente_21_12' | 'solicitado' | 'aguardando_confirmacao' | 'concluido';
type TimStatus = 'em_analise' | 'decisao_aprovada' | 'portabilidade_solicitada' | 'concluida';

const SMARTFIT_LABELS: Record<SmartFitStatus, string> = {
  pendente_21_12: 'Ir pessoalmente (21/12)',
  solicitado: 'Cancelamento solicitado',
  aguardando_confirmacao: 'Aguardando confirmação / última cobrança',
  concluido: 'Cancelamento concluído',
};

const TIM_LABELS: Record<TimStatus, string> = {
  em_analise: 'Em análise (TIM ativa)',
  decisao_aprovada: 'Mudança aprovada',
  portabilidade_solicitada: 'Portabilidade solicitada',
  concluida: 'Portabilidade concluída',
};

const PLUGGY_STATUS_META: Record<
  string,
  { label: string; tone: string; hint: string; needsReconnect?: boolean }
> = {
  UPDATED: {
    label: 'Atualizado',
    tone: 'bg-[#94DFC8]/15 border-[#94DFC8]/35 text-[#2E7D6A] dark:text-[#94DFC8]',
    hint: '',
  },
  UPDATING: {
    label: 'Sincronizando...',
    tone: 'bg-[#9ACBF5]/15 border-[#9ACBF5]/35 text-[#3B74A6] dark:text-[#9ACBF5]',
    hint: 'Coletando dados do banco...',
  },
  WAITING_USER_INPUT: {
    label: 'Aguardando código (MFA)',
    tone: 'bg-[#F2CFA0]/15 border-[#F2CFA0]/40 text-[#9E6F32] dark:text-[#F2CFA0]',
    hint: 'O banco pediu confirmação. Clique em Reconectar.',
    needsReconnect: true,
  },
  LOGIN_ERROR: {
    label: 'Erro de acesso',
    tone: 'bg-[#F0A8B0]/15 border-[#F0A8B0]/40 text-[#B95C68] dark:text-[#F0A8B0]',
    hint: 'Credencial expirada. Reconecte pelo botão abaixo.',
    needsReconnect: true,
  },
  OUTDATED: {
    label: 'Desatualizado',
    tone: 'bg-[#F2CFA0]/15 border-[#F2CFA0]/40 text-[#9E6F32] dark:text-[#F2CFA0]',
    hint: 'Clique em Atualizar ou Reconectar.',
    needsReconnect: true,
  },
};

function getPluggyStatusInfo(status: PluggyItemStatus) {
  return (
    PLUGGY_STATUS_META[String(status || '').toUpperCase()] || {
      label: String(status || 'Desconhecido'),
      tone: 'bg-surface border-border/70 text-text-secondary',
      hint: 'Status reportado diretamente pela Pluggy.',
    }
  );
}

function formatSyncTime(iso?: string | null): string {
  if (!iso) return 'Nunca sincronizado';
  try {
    return new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function FinanceRealDecisionsPanel() {
  const { bundle, applyBundle, updateSettings } = useFinance();
  const reduced = useReducedMotion();
  const pluggyHighlight = useReactiveHighlight('finance-pluggy');

  const [pluggyLoading, setPluggyLoading] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [pluggyConnectUrl, setPluggyConnectUrl] = useState<string | null>(null);
  const [pluggyFeedback, setPluggyFeedback] = useState<string | null>(null);
  const [showLinkById, setShowLinkById] = useState(false);
  const [manualItemInput, setManualItemInput] = useState('');
  const [autoSyncedInitial, setAutoSyncedInitial] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [liveTxs, setLiveTxs] = useState<FinancePluggyTransaction[] | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMoreTx, setLoadingMoreTx] = useState(false);

  const settings = bundle?.settings;
  const connections = bundle?.pluggyConnections || [];
  const accounts = bundle?.pluggyAccounts || [];
  const syncedTransactions = bundle?.pluggyTransactions || [];
  const displayedTransactions = liveTxs ?? syncedTransactions;

  const accountNameById = new Map(accounts.map((a) => [a.account_id, a.name]));

  const handleOpenConnect = async (options: { itemId?: string; includeSandbox?: boolean } = {}) => {
    setPluggyLoading(true);
    setPluggyFeedback(null);
    playFeedback('action');
    try {
      const res = await fetch('/api/pluggy/connect-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(options),
      });
      const data = (await res.json()) as { ok?: boolean; connectUrl?: string; error?: string };
      if (!res.ok || !data.connectUrl) {
        setPluggyFeedback(data.error || 'Não foi possível gerar o connect_token da Pluggy.');
        playFeedback('error');
      } else {
        setPluggyConnectUrl(data.connectUrl);
        setPluggyFeedback(
          options.includeSandbox
            ? 'Modo Sandbox ativo: escolha "Pluggy Bank" no widget para provar a integração antes de conectar seus bancos reais.'
            : 'Conecte Inter, Nubank ou PicPay no widget oficial. Ao concluir, os dados sincronizam direto no Supabase.',
        );
      }
    } catch {
      setPluggyFeedback('Erro de rede ao solicitar connect_token.');
      playFeedback('error');
    } finally {
      setPluggyLoading(false);
    }
  };

  const handleSyncItem = async (itemId?: string, registerNew = false) => {
    setSyncingAll(true);
    setPluggyFeedback(null);
    try {
      const res = await fetch('/api/pluggy/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(itemId ? { itemId } : {}),
          triggerRefresh: !registerNew,
          registerNew,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        accountsSynced?: number;
        transactionsSynced?: number;
        bundle?: FinanceBundle;
      };
      if (!res.ok || !data.ok || !data.bundle) {
        setPluggyFeedback(data.error || 'Falha ao sincronizar Open Finance.');
        playFeedback('error');
      } else {
        applyBundle(data.bundle);
        setLiveTxs(null);
        setNextCursor(null);
        setPluggyFeedback(
          `Sincronizado agora: ${data.accountsSynced ?? 0} conta(s) e ${data.transactionsSynced ?? 0} lançamento(s) atualizados no Supabase.`,
        );
        triggerReactiveHighlight('finance-pluggy', 'focus', 'Open Finance atualizado');
        playFeedback('finance_confirm');
      }
    } catch {
      setPluggyFeedback('Erro de rede ao sincronizar contas.');
      playFeedback('error');
    } finally {
      setSyncingAll(false);
    }
  };

  const handleDisconnectItem = async (itemId: string, name: string) => {
    if (!window.confirm(`Desvincular "${name}" do Medusa?`)) return;
    setSyncingAll(true);
    try {
      const res = await fetch('/api/pluggy/sync', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId }),
      });
      const data = (await res.json()) as { ok?: boolean; bundle?: FinanceBundle };
      if (data.ok && data.bundle) {
        applyBundle(data.bundle);
        playFeedback('delete');
      }
    } finally {
      setSyncingAll(false);
    }
  };

  const handleLoadCursorPage = async (accountId: string, cursor: string | null) => {
    setLoadingMoreTx(true);
    try {
      const qs = new URLSearchParams({ accountId, live: '1' });
      if (cursor) qs.set('cursor', cursor);
      const res = await fetch(`/api/pluggy/transactions?${qs.toString()}`, { cache: 'no-store' });
      const data = (await res.json()) as {
        ok?: boolean;
        transactions?: FinancePluggyTransaction[];
        nextCursor?: string | null;
      };
      if (data.ok && Array.isArray(data.transactions)) {
        setLiveTxs((prev) => (cursor && prev ? [...prev, ...data.transactions!] : data.transactions!));
        setNextCursor(data.nextCursor || null);
      }
    } finally {
      setLoadingMoreTx(false);
    }
  };

  // Auto-sync once when connections exist in Supabase without an initial sync yet
  useEffect(() => {
    if (autoSyncedInitial || syncingAll || connections.length === 0) return;
    if (connections.some((c) => !c.last_synced_at)) {
      setAutoSyncedInitial(true);
      void handleSyncItem(undefined, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connections, autoSyncedInitial, syncingAll]);

  const handleLinkManualPassportId = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = manualItemInput.trim();
    if (!raw) return;
    // Accepts either a raw UUID or a full passport.pluggy.ai/connections/<uuid> link
    const uuidMatch = raw.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
    const extractedId = uuidMatch ? uuidMatch[0] : raw;
    setManualItemInput('');
    setShowLinkById(false);
    await handleSyncItem(extractedId, true);
// ... [truncado em 240 de 687 linhas para leitura eficiente pelas IAs]
```

### `src/components/financas/FinanceUploadPanel.tsx` (540 linhas)
```tsx
'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useFinance } from '@/context/FinanceContext';
import { playFeedback } from '@/lib/audioFeedback';
import { formatBrl } from './AnimatedMoney';
import type { FinanceBundle, UploadDiffPreview } from '@/lib/finance/types';

type UploadMachineState = 'dropzone' | 'enviando' | 'analisando' | 'previa' | 'confirmado' | 'erro';

export function FinanceUploadPanel() {
  const { bundle, applyBundle } = useFinance();
  const reduced = useReducedMotion();

  const [machine, setMachine] = useState<UploadMachineState>('dropzone');
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState('');
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const [uploadId, setUploadId] = useState<string | null>(null);
  const [preview, setPreview] = useState<UploadDiffPreview | null>(null);
  const [isScannedPdf, setIsScannedPdf] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Editable review fields before human confirmation
  const [editOp, setEditOp] = useState<UploadDiffPreview['operation']>('create_variable');
  const [editCardId, setEditCardId] = useState<string>('');
  const [editTitle, setEditTitle] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [editRefMonth, setEditRefMonth] = useState('');
  const [confirming, setConfirming] = useState(false);

  const resetMachine = () => {
    if (thumbUrl) URL.revokeObjectURL(thumbUrl);
    setThumbUrl(null);
    setMachine('dropzone');
    setFileName('');
    setUploadId(null);
    setPreview(null);
    setErrorMsg(null);
    setIsScannedPdf(false);
  };

  const processFile = async (file: File) => {
    setErrorMsg(null);
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
      setErrorMsg('Planilhas Excel (.xlsx/.xls) ainda não são suportadas diretamente — converta/salve para CSV e envie aqui.');
      setMachine('erro');
      playFeedback('error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Arquivo maior que 5 MB. Envie um CSV, PDF ou imagem menor.');
      setMachine('erro');
      playFeedback('error');
      return;
    }

    setFileName(file.name);
    if (file.type.startsWith('image/')) {
      setThumbUrl(URL.createObjectURL(file));
    } else {
      setThumbUrl(null);
    }

    playFeedback('upload_drop');
    setMachine('enviando');

    try {
      const form = new FormData();
      form.append('file', file);

      // Move smoothly to scanning choreography right after multipart starts streaming
      const scanTimer = setTimeout(() => {
        setMachine((curr) => (curr === 'enviando' ? 'analisando' : curr));
      }, 350);

      const res = await fetch('/api/financas/upload', {
        method: 'POST',
        body: form,
      });
      clearTimeout(scanTimer);

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        uploadId?: string;
        preview?: UploadDiffPreview;
        isScannedPdf?: boolean;
      };

      if (!res.ok || !data.ok || !data.preview) {
        setErrorMsg(data.error || 'Não foi possível analisar este documento.');
        setMachine('erro');
        playFeedback('error');
        return;
      }

      setUploadId(data.uploadId || null);
      setPreview(data.preview);
      setIsScannedPdf(Boolean(data.isScannedPdf));
      setEditOp(data.preview.operation);
      setEditCardId(data.preview.cardId || bundle?.creditCards[0]?.id || '');
      setEditTitle(data.preview.issuerName || file.name.replace(/\.[^.]+$/, ''));
      setEditAmount(data.preview.nextAmount !== null ? String(data.preview.nextAmount).replace('.', ',') : '');
      setEditDueDate(data.preview.dueDate || new Date().toISOString().slice(0, 10));
      setEditRefMonth(data.preview.referenceMonth || new Date().toISOString().slice(0, 7));

      setMachine('previa');
      playFeedback('upload_ready');
    } catch {
      setErrorMsg('Falha de rede durante o envio/análise do arquivo.');
      setMachine('erro');
      playFeedback('error');
    }
  };

  const handleConfirm = async () => {
    setConfirming(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/financas/upload/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uploadId,
          action: 'confirm',
          operation: editOp,
          targetId: preview?.targetId || null,
          cardId: editOp === 'create_invoice' || editOp === 'update_invoice' ? editCardId : null,
          referenceMonth: editRefMonth,
          dueDate: editDueDate,
          title: editTitle,
          amount: editAmount,
          invoiceStatus: 'fechada',
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; bundle?: FinanceBundle };
      if (!res.ok || !data.ok || !data.bundle) {
        setErrorMsg(data.error || 'Falha ao gravar lançamento confirmado.');
        playFeedback('error');
        return;
      }

      applyBundle(data.bundle);
      setMachine('confirmado');
      playFeedback('finance_confirm');
    } catch {
      setErrorMsg('Erro de rede ao confirmar gravação.');
      playFeedback('error');
    } finally {
      setConfirming(false);
    }
  };

  const handleDiscard = async () => {
    if (uploadId) {
      void fetch('/api/financas/upload/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uploadId, action: 'discard' }),
      });
    }
    resetMachine();
  };

  const isUpdateOp = editOp === 'update_invoice' || editOp === 'update_fixed';
  const transition = reduced ? { duration: 0.01 } : { duration: 0.24, ease: [0.16, 1, 0.3, 1] as const };

  return (
    <section
      id="financas-upload-ia"
      aria-label="Upload inteligente de faturas e comprovantes"
      className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm space-y-4"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-[15px] font-semibold text-text-primary flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-[#2E7D6A] dark:text-[#94DFC8]">document_scanner</span>
// ... [truncado em 180 de 540 linhas para leitura eficiente pelas IAs]
```


# BLOCO DE CÓDIGO: EDUCACAO

### `src/components/education/EducationContainer.tsx` (715 linhas)
```tsx
'use client';

import React, { useState, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import { useShell } from '@/context/ShellContext';
import { useEducationPanel } from '@/context/EducationPanelContext';
import { useMedusaChat } from '@/context/MedusaChatContext';
import {
  StudySessionState,
  StudyTrack,
  ExerciseQuestion,
  StudyNote,
  SessionResult,
  LessonViewMode,
} from './types';
import { TRACK_DEFINITIONS } from './educationFixtures';
import { ADM_REAL_LESSONS, getRealModuleLesson } from './admRealLessons';
import {
  fetchEducationStateFromCloud,
  markModuleDeadlineDone,
  saveStudyDeadlines,
  syncEducationStateToCloud,
  type StudyDeadlineItem,
  type StudyPaceMode,
} from './studyDeadlines';
import { EducationDashboard } from './EducationDashboard';
import { playFeedback } from '@/lib/audioFeedback';

const StudyLoadingState = dynamic(() => import('./StudyLoadingState').then((m) => m.StudyLoadingState), { ssr: false });
const StudyReadyState = dynamic(() => import('./StudyReadyState').then((m) => m.StudyReadyState), { ssr: false });
const StudyErrorState = dynamic(() => import('./StudyErrorState').then((m) => m.StudyErrorState), { ssr: false });
const StudyModeView = dynamic(() => import('./StudyModeView').then((m) => m.StudyModeView), { ssr: false });
const VoiceExerciseView = dynamic(() => import('./VoiceExerciseView').then((m) => m.VoiceExerciseView), { ssr: false });
const LiveImmersionView = dynamic(() => import('./LiveImmersionView').then((m) => m.LiveImmersionView), { ssr: false });
const StudyExercisesView = dynamic(() => import('./StudyExercisesView').then((m) => m.StudyExercisesView), { ssr: false });
const FlashcardsView = dynamic(() => import('./FlashcardsView').then((m) => m.FlashcardsView), { ssr: false });
const StudyCompletionView = dynamic(() => import('./StudyCompletionView').then((m) => m.StudyCompletionView), { ssr: false });
const LessonReviewModal = dynamic(() => import('./LessonReviewModal').then((m) => m.LessonReviewModal), { ssr: false });
const CronogramaOverlay = dynamic(() => import('./CronogramaOverlay').then((m) => m.CronogramaOverlay), { ssr: false });

const RECEDE_MS = 320;

export function EducationContainer() {
  const { setIslandState, setMode, mode, triggerIslandNotification } = useShell();
  const {
    setCurrentTrackMirror,
    setIsSessionCompletedMirror,
    setSessionResultMirror,
    setRequestStartStudyMirror,
    faculdadeDisciplineCode,
    facultyExtraDisciplines,
  } = useEducationPanel();
  const { openChat } = useMedusaChat();

  // Trilha ativa no Learning OS (Faculdade, Inglês, Vestibular)
  const [currentTrack, setCurrentTrack] = useState<StudyTrack>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('medusa_education_track') as StudyTrack | null;
        if (saved && ['vestibular', 'ingles', 'faculdade'].includes(saved)) {
          return saved;
        }
      } catch {}
    }
    return 'faculdade';
  });

  // Máquina de estados canônica do fluxo de Educação / Study Mode
  const [sessionState, setSessionState] = useState<StudySessionState>('dashboard');
  const [isSimulateFailureActive, setIsSimulateFailureActive] = useState(false);
  const [previousShellMode, setPreviousShellMode] = useState(mode);

  // Persistência real (Lote A P0): rascunho instantâneo em localStorage + espelho no Supabase
  // (/api/educacao/state) para nunca perder notas, aula interrompida ou progresso ao dar F5.
  const [notes, setNotes] = useState<StudyNote[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem('medusa_edu_notes_v2');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [isSessionCompleted, setIsSessionCompleted] = useState(false);
  const [sessionResult, setSessionResult] = useState<SessionResult | null>(null);
  const [completedModules, setCompletedModules] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem('medusa_edu_completed_modules_v2');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [interruptedSession, setInterruptedSession] = useState<{
    track: StudyTrack;
    moduleId?: string | null;
    currentTimeSeconds: number;
    viewMode: LessonViewMode;
  } | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem('medusa_edu_interrupted_v2');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [activeResumeTimeSeconds, setActiveResumeTimeSeconds] = useState<number | null>(null);
  const [activeResumeViewMode, setActiveResumeViewMode] = useState<LessonViewMode | null>(null);
  const [activeModuleId, setActiveModuleId] = useState<string | null>(null);
  const [lastOpenedLesson, setLastOpenedLesson] = useState<{
    track: StudyTrack;
    moduleId: string;
    discipline: string;
    topic: string;
    viewMode: LessonViewMode;
  } | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem('medusa_last_opened_lesson_v1');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  // Hidratação silenciosa do Supabase ao montar (espelha PC + celular sem sobrescrever rascunho vazio)
  useEffect(() => {
    let alive = true;
    void fetchEducationStateFromCloud().then((cloud) => {
      if (!alive || !cloud) return;
      if (Array.isArray(cloud.notes) && cloud.notes.length > 0) {
        setNotes((prev) => (prev.length >= (cloud.notes as StudyNote[]).length ? prev : (cloud.notes as StudyNote[])));
      }
      if (Array.isArray(cloud.completed_modules) && cloud.completed_modules.length > 0) {
        setCompletedModules((prev) => Array.from(new Set([...prev, ...(cloud.completed_modules as string[])])));
      }
      if (cloud.interrupted_session && typeof cloud.interrupted_session === 'object') {
        setInterruptedSession((prev) => prev ?? (cloud.interrupted_session as typeof prev));
      }
      if (Array.isArray(cloud.deadlines) && cloud.deadlines.length > 0) {
        saveStudyDeadlines(cloud.deadlines as StudyDeadlineItem[], false);
      }
      if (cloud.study_mode === 'ferias' || cloud.study_mode === 'normal' || cloud.study_mode === 'pausa') {
        try {
          localStorage.setItem('medusa_study_pace_mode_v1', cloud.study_mode as StudyPaceMode);
          window.dispatchEvent(new Event('medusa:study-pace-updated'));
        } catch {}
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  // Espelha trilha ativa + sessão concluída para o Context Panel do Shell — ele não tem acesso
  // direto ao estado local deste container (ver EducationPanelContext.tsx).
  useEffect(() => {
    setCurrentTrackMirror(currentTrack);
  }, [currentTrack, setCurrentTrackMirror]);
  useEffect(() => {
    setIsSessionCompletedMirror(isSessionCompleted);
  }, [isSessionCompleted, setIsSessionCompletedMirror]);
  useEffect(() => {
    setSessionResultMirror(sessionResult);
  }, [sessionResult, setSessionResultMirror]);

  // Definição da trilha ativa + injeção do módulo real selecionado (Faculdade, ENEM e Inglês!)
  const baseTrackDef = TRACK_DEFINITIONS[currentTrack];
  const resolvedModuleId = React.useMemo(() => {
    if (activeModuleId && ADM_REAL_LESSONS[activeModuleId]) return activeModuleId;
    if (currentTrack === 'faculdade') {
      const allDisciplines = [...(baseTrackDef.disciplines ?? []), ...facultyExtraDisciplines];
      const disc = allDisciplines.find((d) => d.code === faculdadeDisciplineCode);
      const inProg = disc?.content.find((m) => m.status === 'in_progress') ?? disc?.content[0];
      if (inProg && ADM_REAL_LESSONS[inProg.id]) return inProg.id;
      return 'fac-mod-3';
    }
    const firstTrackMod =
      baseTrackDef.modules.find((m) => m.status === 'in_progress') ?? baseTrackDef.modules[0];
    if (firstTrackMod && ADM_REAL_LESSONS[firstTrackMod.id]) return firstTrackMod.id;
    return null;
  }, [activeModuleId, baseTrackDef.disciplines, baseTrackDef.modules, currentTrack, faculdadeDisciplineCode, facultyExtraDisciplines]);

  const activeRealLesson = getRealModuleLesson(resolvedModuleId);

  const trackDef = React.useMemo(() => {
    if (!activeRealLesson) return baseTrackDef;
    return {
      ...baseTrackDef,
      lesson: {
        ...baseTrackDef.lesson,
        discipline: activeRealLesson.discipline,
        topic: activeRealLesson.topic,
        sessionObjective: activeRealLesson.sessionObjective,
        estimatedDuration: activeRealLesson.estimatedDuration,
      },
      summaryPoints: activeRealLesson.summaryPoints,
      writtenLesson: activeRealLesson.writtenLesson,
      exerciseQuestions: activeRealLesson.exercises,
    };
  }, [activeRealLesson, baseTrackDef]);

  // Alternância de Trilha sem reload de página. O Island participa da troca com um pulso do
  // próprio catálogo canônico (processing -> active) — sem inventar um 11º estado — e o
  // conteúdo dependente da trilha se remonta com a animação de entrada já existente (ver
  // StudyModeView.tsx), então a troca é percebida como o mesmo Study Mode reorganizando o
  // contexto, não uma tela nova substituindo a anterior.
  const handleSelectTrack = useCallback(
    (track: StudyTrack) => {
      if (track === currentTrack) return;
      const restingIslandState = sessionState === 'study' ? 'active' : 'idle';
      setIslandState('processing');
      setCurrentTrack(track);
      window.setTimeout(() => {
        setIslandState(restingIslandState);
      }, 320);
    },
    [currentTrack, sessionState, setIslandState]
  );

  // 1. Entrada INSTANTÂNEA (< 150ms) na aula — elimina os 5,2s de espera artificial (Loading 3,4s + Ready 1,8s)!
  // Mantém Loading/Error apenas quando `?qa=1` força `simulateError = true`.
  const handleStartStudy = useCallback(
    (simulateError = false, moduleId?: string, preferredViewMode?: LessonViewMode) => {
      const targetModId = moduleId || resolvedModuleId || undefined;
      if (targetModId) setActiveModuleId(targetModId);
      if (preferredViewMode) {
        setActiveResumeViewMode(preferredViewMode);
      } else if (!interruptedSession) {
        setActiveResumeViewMode(null);
      }
      setIsSimulateFailureActive(simulateError);
      setPreviousShellMode(mode === 'foco' ? 'amplo' : mode);

// ... [truncado em 240 de 715 linhas para leitura eficiente pelas IAs]
```

### `src/components/education/EducationDashboard.tsx` (869 linhas)
```tsx
'use client';

import React, { useEffect, useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { StudyTrack, LessonViewMode } from './types';
import { TRACK_DEFINITIONS } from './educationFixtures';
import {
  computeDeadlineMeta,
  computeSafeStudyDate,
  getStudyPaceConfig,
  loadStudyDeadlines,
  loadStudyPaceMode,
  markDeadlineDoneById,
  rescheduleDeadlineFromToday,
  saveStudyPaceMode,
  skipStudyDeadline,
  StudyDeadlineItem,
  StudyPaceMode,
} from './studyDeadlines';
import { FaculdadeHub } from './FaculdadeHub';
import { useEducationPanel } from '@/context/EducationPanelContext';
import { useShell } from '@/context/ShellContext';
import { useAgenda } from '@/context/AgendaContext';
import { getTrackAccent } from './trackAccent';
import { playFeedback } from '@/lib/audioFeedback';

// Lazy loading das abas secundárias e trilhas — reduz fortemente o First Load JS!
const EnglishHub = dynamic(() => import('./EnglishHub').then((m) => m.EnglishHub), { ssr: false });
const EnemHub = dynamic(() => import('./EnemHub').then((m) => m.EnemHub), { ssr: false });
const EnemStrategyHub = dynamic(() => import('./EnemStrategyHub').then((m) => m.EnemStrategyHub), { ssr: false });
const FaculdadeBlackboardView = dynamic(() => import('./FaculdadeBlackboardView').then((m) => m.FaculdadeBlackboardView), { ssr: false });
const AacCalculatorView = dynamic(() => import('./AacCalculatorView').then((m) => m.AacCalculatorView), { ssr: false });
const BolsasEstagiosView = dynamic(() => import('./BolsasEstagiosView').then((m) => m.BolsasEstagiosView), { ssr: false });
const EducacaoFrentesPanel = dynamic(() => import('./EducacaoFrentesPanel').then((m) => m.EducacaoFrentesPanel), { ssr: false });

// Ordem espacial fixa das trilhas (DESIGN.md §5.1): ENEM(0) → Faculdade(1) → Inglês(2).
// Controla a DIREÇÃO do carrossel — não é o mesmo índice usado como StudyTrack.
const TRACK_SPATIAL_ORDER: Record<StudyTrack, number> = {
  vestibular: 0,
  faculdade: 1,
  ingles: 2,
};

const TRACK_EXIT_MS = 100;
const TRACK_ENTER_MS = 260;

interface EducationDashboardProps {
  currentTrack: StudyTrack;
  onSelectTrack: (track: StudyTrack) => void;
  onStartStudy: (simulateError?: boolean, moduleId?: string, preferredViewMode?: LessonViewMode) => void;
  onStartModule?: (moduleId: string, preferredViewMode?: LessonViewMode) => void;
  isSessionCompleted: boolean;
  completedScore?: number;
  interruptedSession?: {
    track: StudyTrack;
    moduleId?: string | null;
    currentTimeSeconds: number;
    viewMode: LessonViewMode;
  } | null;
  onResumeInterruptedSession?: () => void;
  onDiscardInterruptedSession?: () => void;
  completedModules?: string[];
  lastOpenedLesson?: {
    track: StudyTrack;
    moduleId: string;
    discipline: string;
    topic: string;
    viewMode: LessonViewMode;
  } | null;
  onResumeLastOpened?: () => void;
}

export function EducationDashboard({
  currentTrack,
  onSelectTrack,
  onStartStudy,
  onStartModule,
  isSessionCompleted,
  completedScore = 80,
  interruptedSession,
  onResumeInterruptedSession,
  onDiscardInterruptedSession,
  completedModules = [],
  lastOpenedLesson,
  onResumeLastOpened,
}: EducationDashboardProps) {
  const [eduSection, setEduSection] = useState<'trilhas' | 'frentes' | 'aac' | 'bolsas'>('trilhas');
  const [qaSimulateFailure, setQaSimulateFailure] = useState(false);
  const [qaPanelOpen, setQaPanelOpen] = useState(false);
  const [deadlines, setDeadlines] = useState<StudyDeadlineItem[]>([]);
  const [paceMode, setPaceMode] = useState<StudyPaceMode>('ferias');
  const islandNotifiedRef = useRef(false);
  const { triggerIslandNotification } = useShell();
  const { addExternalItem } = useAgenda();
  const { faculdadeDisciplineCode, openReviewModal } = useEducationPanel();

  useEffect(() => {
    const sync = () => setDeadlines(loadStudyDeadlines());
    const syncPace = () => setPaceMode(loadStudyPaceMode());
    sync();
    syncPace();
    window.addEventListener('medusa:study-deadlines-updated', sync);
    window.addEventListener('medusa:study-pace-updated', syncPace);
    return () => {
      window.removeEventListener('medusa:study-deadlines-updated', sync);
      window.removeEventListener('medusa:study-pace-updated', syncPace);
    };
  }, []);

  // Em Modo Normal, sinaliza apenas prazos oficiais atrasados na Dynamic Island (sem cobrança punitiva em férias/pausa)
  useEffect(() => {
    if (islandNotifiedRef.current || deadlines.length === 0 || paceMode !== 'normal') return;
    const overdue = deadlines.find(
      (d) => !d.completedAt && !d.skippedAt && d.origin === 'prazo_oficial' && computeDeadlineMeta(d).status === 'atrasada',
    );
    if (overdue) {
      const meta = computeDeadlineMeta(overdue);
      islandNotifiedRef.current = true;
      triggerIslandNotification({
        title: `Prazo oficial pendente`,
        desc: `${overdue.discipline} · ${overdue.title}`,
        badge: `${meta.daysOverdue}d`,
        state: 'attention',
        durationMs: 6000,
        actionLabel: overdue.kind === 'revisao' ? 'Revisar' : 'Abrir',
        onAction: () => {
          if (overdue.kind === 'revisao') {
            openReviewModal({
              id: overdue.moduleId,
              title: overdue.title,
              subtitle: overdue.discipline,
              completedAt: meta.dueLabel,
            });
          } else {
            onStartModule?.(overdue.moduleId);
          }
        },
      });
    }
  }, [deadlines, paceMode, onStartModule, openReviewModal, triggerIslandNotification]);

  // Motion de travessia entre trilhas (carrossel direcional, ver DESIGN.md §5.1). Fica local a
  // este componente — não duplica nem substitui a máquina de estados de EducationContainer
  // (Island processing/currentTrack continuam no dono real do estado). O clique só é repassado
  // ao pai (`onSelectTrack`) depois da fase de saída, então o conteúdo visível nunca fica "preso"
  // mostrando a trilha nova com o conteúdo antigo.
  const [transitionPhase, setTransitionPhase] = useState<'idle' | 'exiting' | 'entering'>('idle');
  const [transitionDirection, setTransitionDirection] = useState<'forward' | 'backward'>('forward');
  const transitionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleTrackClick = (track: StudyTrack) => {
    if (eduSection !== 'trilhas') {
      setEduSection('trilhas');
    }
    if (track === currentTrack) return;
    if (transitionTimeoutRef.current) {
      clearTimeout(transitionTimeoutRef.current);
    }
    const direction: 'forward' | 'backward' =
      TRACK_SPATIAL_ORDER[track] > TRACK_SPATIAL_ORDER[currentTrack] ? 'forward' : 'backward';
    setTransitionDirection(direction);
    setTransitionPhase('exiting');
    transitionTimeoutRef.current = setTimeout(() => {
      onSelectTrack(track);
      setTransitionPhase('entering');
      transitionTimeoutRef.current = setTimeout(() => {
        setTransitionPhase('idle');
      }, TRACK_ENTER_MS);
    }, TRACK_EXIT_MS);
  };

  const trackContentMotionClass =
    transitionPhase === 'exiting'
      ? transitionDirection === 'forward'
        ? 'track-exit-left'
        : 'track-exit-right'
      : transitionPhase === 'entering'
        ? transitionDirection === 'forward'
          ? 'track-enter-from-right'
          : 'track-enter-from-left'
        : '';
  // O painel de QA/Dev nunca é renderizado para usuários finais — só existe quando a própria URL
  // carrega `?qa=1` (usado exclusivamente pelos scripts de QA para alcançar o Error State
  // mandatório sem expor um controle de teste na experiência real do produto).
  const [isQaModeEnabled] = useState(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('qa') === '1'
  );

  const trackDef = TRACK_DEFINITIONS[currentTrack];
  const { lesson, modules } = trackDef;
  const accent = getTrackAccent(currentTrack);

  // BUG REAL CORRIGIDO: o hero "Próxima Ação" mostrava sempre Física II (trackDef.lesson fixo),
  // mesmo quando o usuário tinha selecionado outra disciplina no seletor da Faculdade logo
  // abaixo — a mesma seleção que já controlava o Hub e o Context Panel. Visualmente isso parecia
  // uma dessincronização (área principal "presa" na disciplina anterior). Agora o hero também lê
  // a disciplina selecionada como fonte única, igual ao resto da tela.
  const faculdadeDisciplines = trackDef.disciplines ?? [];
  const selectedFaculdadeDiscipline =
    currentTrack === 'faculdade'
      ? faculdadeDisciplines.find((d) => d.code === faculdadeDisciplineCode) ?? faculdadeDisciplines.find((d) => d.isActive)
      : undefined;
  const selectedDisciplineFirstModuleId =
    selectedFaculdadeDiscipline?.content.find((m) => m.status === 'in_progress')?.id ??
    selectedFaculdadeDiscipline?.content[0]?.id;

  const paceConfig = getStudyPaceConfig(paceMode);

  const activeDeadlines = React.useMemo(() => {
    const open = deadlines.filter((d) => !d.completedAt && !d.skippedAt);
    if (paceMode === 'normal') {
      return [...open].sort((a, b) => {
        const aOff = a.origin === 'prazo_oficial' ? 0 : 1;
        const bOff = b.origin === 'prazo_oficial' ? 0 : 1;
        if (aOff !== bOff) return aOff - bOff;
        return a.dueDate.localeCompare(b.dueDate);
      });
    }
    return open;
// ... [truncado em 220 de 869 linhas para leitura eficiente pelas IAs]
```

### `src/components/education/StudyModeView.tsx` (1087 linhas)
```tsx
'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { TrackDefinition, LiveSummaryPoint, StudyNote, LessonViewMode } from './types';
import { LessonWrittenContent } from './LessonWrittenContent';
import { useEducationPanel } from '@/context/EducationPanelContext';
import { useShell } from '@/context/ShellContext';
import { useEscapeKey } from '@/lib/useEscapeKey';
import { getTrackAccent } from './trackAccent';
import { playFeedback } from '@/lib/audioFeedback';
import { AnimatedIcon } from '@/components/ui/AnimatedIcon';
import { LearningStorageService } from '@/foundation/persistence/learningStorage';
import { openDockedAIChat } from '@/lib/aiPanelBus';
import { getRealModuleLesson } from './admRealLessons';
import { syncEducationStateToCloud } from './studyDeadlines';

interface RealYouTubeLesson {
  videoId: string;
  title: string;
  channelTitle: string;
  publishedAt: string;
  url: string;
  durationFormatted?: string;
  viewCount?: number;
  qualityScore?: number;
}

interface StudyModeViewProps {
  trackDef: TrackDefinition;
  activeModuleId?: string | null;
  onCompleteLesson: () => void;
  onOpenTutor: (timestamp: number) => void;
  notes: StudyNote[];
  onSaveNote: (note: StudyNote) => void;
  onUpdateNote?: (id: string, newText: string) => void;
  onDeleteNote?: (id: string) => void;
  onInterruptLesson: (currentTimeSeconds: number, viewMode: LessonViewMode) => void;
  initialTimeSeconds?: number;
  initialViewMode?: LessonViewMode;
}

export function StudyModeView({
  trackDef,
  activeModuleId,
  onCompleteLesson,
  onOpenTutor,
  notes,
  onSaveNote,
  onUpdateNote,
  onDeleteNote,
  onInterruptLesson,
  initialTimeSeconds = 0,
  initialViewMode = 'aula-resumo',
}: StudyModeViewProps) {
  const { lesson, summaryPoints: initialSummaryPoints } = trackDef;
  const realModule = getRealModuleLesson(activeModuleId);
  const isIngles = trackDef.id === 'ingles';
  const accent = getTrackAccent(trackDef.id);
  const { openCronogramaOverlay } = useEducationPanel();
  const { toggleQuiet, setIslandActivity, triggerIslandNotification } = useShell();

  // Cronômetro real de foco — começa PAUSADO em 00:00 (nunca dispara sozinho antes do usuário iniciar!)
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(initialTimeSeconds);
  const [showInterruptConfirm, setShowInterruptConfirm] = useState(false);
  const [ytVideos, setYtVideos] = useState<RealYouTubeLesson[]>([]);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [ytLoading, setYtLoading] = useState(true);
  const [ytCached, setYtCached] = useState(false);

  // Trava de Foco opcional (Fullscreen + silencia notificações do site + exige segurar 3s para sair)
  const [focusLockRemaining, setFocusLockRemaining] = useState<number>(0);
  const [showFocusPicker, setShowFocusPicker] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [tabSwitchNotice, setTabSwitchNotice] = useState<string | null>(null);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const holdIntervalRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const isFocusLocked = focusLockRemaining > 0;

  // Edição inline de notas
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');

  useEscapeKey(showInterruptConfirm, () => setShowInterruptConfirm(false));
  useEscapeKey(showFocusPicker, () => setShowFocusPicker(false));

  // Busca automática e inteligente de videoaula recente no YouTube para o tema atual
  useEffect(() => {
    let alive = true;
    setYtLoading(true);
    const langParam = isIngles ? 'en' : 'pt';
    const q = realModule?.youtubeQuery
      ? realModule.youtubeQuery
      : isIngles
        ? `${lesson.topic} English B2 lesson`
        : `${lesson.discipline} ${lesson.topic} aula`;
    fetch(`/api/youtube?q=${encodeURIComponent(q)}&lang=${langParam}&duration=medium&years=3&max=4`)
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        const list: RealYouTubeLesson[] = Array.isArray(d?.items) ? d.items : [];
        setYtVideos(list);
        setYtCached(Boolean(d?.cached));
        if (list[0]?.videoId) {
          setSelectedVideoId(list[0].videoId);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setYtLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [lesson.discipline, lesson.topic, isIngles, realModule?.youtubeQuery]);

  // Registro real da sessão de foco — ciclo limpo (Lote A P0):
  // NÃO inicia sessão nem conta tempo só por abrir a tela; só inicia no clique explícito de Play.
  const wasRunningRef = React.useRef(false);
  const sessionStartedRef = React.useRef(false);

  React.useEffect(() => {
    if (isTimerRunning && !sessionStartedRef.current) {
      sessionStartedRef.current = true;
      try {
        localStorage.setItem('medusa_active_lesson_start_ms', String(Date.now()));
      } catch {}
      LearningStorageService.startFocusSession({
        track: trackDef.id,
        topic: lesson.topic,
        discipline: lesson.discipline,
        targetDurationSeconds: lesson.actualDurationSeconds,
      });
    } else if (sessionStartedRef.current && wasRunningRef.current !== isTimerRunning) {
      if (!isTimerRunning) {
        LearningStorageService.pauseFocusSession();
      } else {
        LearningStorageService.resumeFocusSession();
      }
    }
    wasRunningRef.current = isTimerRunning;
  }, [isTimerRunning, trackDef.id, lesson.topic, lesson.discipline, lesson.actualDurationSeconds]);

  const [activeTab, setActiveTab] = useState<'summary' | 'notes' | 'vocabulary'>('summary');
  const [lessonViewMode, setLessonViewMode] = useState<LessonViewMode>(initialViewMode);
  const isAulaFocusMode = lessonViewMode === 'aula';
  const isResumoFocusMode = lessonViewMode === 'resumo';
  const [newNoteText, setNewNoteText] = useState('');
  const [noteSavedFeedback, setNoteSavedFeedback] = useState<string | null>(null);
  const summaryPoints: LiveSummaryPoint[] = initialSummaryPoints;

  // Atalhos rápidos de teclado (1=Vídeo, 2=Vídeo+Aula, 3=Aula Escrita, N=Notas) — ignorados ao digitar
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '1') {
        setLessonViewMode('aula');
        playFeedback('mode_switch');
      } else if (e.key === '2') {
        setLessonViewMode('aula-resumo');
        playFeedback('mode_switch');
      } else if (e.key === '3') {
        setLessonViewMode('resumo');
        playFeedback('mode_switch');
      } else if (e.key.toLowerCase() === 'n') {
        if (lessonViewMode === 'aula') setLessonViewMode('aula-resumo');
        setActiveTab('notes');
        setTimeout(() => document.getElementById('note-input-textarea')?.focus(), 80);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lessonViewMode]);

  // Só conta o tempo quando o usuário inicia o cronômetro de foco
  useEffect(() => {
    if (!isTimerRunning) return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  // Trava de Foco: contagem regressiva + silenciamento do Island + detector suave de troca de aba + Não Perturbe no celular Android
  const sendAndroidFocusCommand = React.useCallback(
    (command: 'enable_dnd' | 'disable_dnd', durationMinutes?: number, reason?: string) => {
      void fetch('/api/android/focus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command, durationMinutes, reason }),
      }).catch(() => null);
    },
    [],
  );

  const releaseFocusLock = React.useCallback(
    (completed = false) => {
      setFocusLockRemaining(0);
      setHoldProgress(0);
      toggleQuiet(false);
      setIslandActivity(null);
      sendAndroidFocusCommand('disable_dnd', undefined, `Foco encerrado · ${lesson.discipline}`);
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
      if (completed) {
        playFeedback('completion');
        triggerIslandNotification({
          title: 'Bloco de foco concluído!',
          desc: `${lesson.discipline} · ${lesson.topic}`,
          badge: 'Foco ✓',
          state: 'success',
          durationMs: 5500,
        });
      }
    },
    [lesson.discipline, lesson.topic, sendAndroidFocusCommand, setIslandActivity, toggleQuiet, triggerIslandNotification],
// ... [truncado em 220 de 1087 linhas para leitura eficiente pelas IAs]
```

### `src/components/education/EducacaoFrentesPanel.tsx` (513 linhas)
```tsx
'use client';

import React, { useEffect, useState } from 'react';
import { useAgenda } from '@/context/AgendaContext';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { summonMascotCompanion } from '@/lib/mascotCompanionBus';

interface FiscalNewsAction {
  id: string;
  title: string;
  sourceLabel: string;
  actionText: string;
  minutes: number;
  url: string;
}

const FISCAL_ACTIONS: FiscalNewsAction[] = [
  {
    id: 'fiscal-cide',
    title: 'Lei 15.588/2026 · CIDE-Digital',
    sourceLabel: 'Sancionada 15/12 · Vigência 01/04/2027',
    actionText: 'Ler arts. 1º a 10º para distinguir enquadramento (€ 750M global / R$ 100M Brasil), base (5%) e exclusões.',
    minutes: 15,
    url: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/l15588.htm',
  },
  {
    id: 'fiscal-puc',
    title: 'PUC · Créditos PIS/Cofins na CBS',
    sourceLabel: 'Receita Federal · 14/12/2026',
    actionText: 'Revisar como o saldo credor válido em 31/12/2026 na EFD-Contribuições entra via PER/DCOMP para compensar CBS.',
    minutes: 15,
    url: 'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/dezembro/receita-federal-regulamenta-a-utilizacao-de-saldos-credores-da-nao-cumulatividade-de-pis-pasep-e-de-cofins-para-compensacao-com-a-cbs/',
  },
  {
    id: 'fiscal-reforma',
    title: 'Reforma Tributária · Testes STF',
    sourceLabel: 'Fazenda / CGIBS · 19/12/2026',
    actionText: 'Acompanhar homologação do acordo de testes até 01/03/2027 — mantendo preparo técnico para 01/01/2027.',
    minutes: 10,
    url: 'https://www.gov.br/fazenda/pt-br/canais_atendimento/imprensa/notas-conjuntas/fazenda-agu-e-o-comite-gestor-do-ibs-acolhem-pedidos-de-setores-economicos-para-propor-ao-STF-prorrogacao-inicio-da-reforma-tributaria/',
  },
];

const POWER_QUERY_STEPS = [
  { id: 'pq-1', label: '1. Importar base fictícia de notas fiscais (nota, fornecedor, data, CFOP, valor)' },
  { id: 'pq-2', label: '2. Padronizar datas, CNPJ, valores e tipos de dados' },
  { id: 'pq-3', label: '3. Tratar erros de leitura e remover duplicidades' },
  { id: 'pq-4', label: '4. Criar verificações de consistência automática' },
  { id: 'pq-5', label: '5. Produzir resumo por fornecedor, CFOP e período (reaproveitável)' },
];

const NOTEBOOKLM_FERIAS = [
  {
    title: 'Psicologia do Trabalho: Motivação e Teorias',
    min: '20 min',
    url: 'https://gemini.google.com/notebook/92cdcffb-7194-40c9-91da-2da7fe5a1e66',
  },
  {
    title: 'Administração da Produção e Sistemas Produtivos',
    min: '25 min',
    url: 'https://gemini.google.com/notebook/5a7f4789-4869-4c07-934d-aedaa22f499c',
  },
];

const STORAGE_KEY = 'medusa_edu_frentes_v1';

interface YouTubeLesson {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  url: string;
}

const YT_PRESETS = ['Power Query notas fiscais', 'Reforma Tributária IBS CBS', 'ENEM matemática razão', 'Inglês B2 listening'];

export function EducacaoFrentesPanel() {
  const { addExternalItem } = useAgenda();
  const { triggerIslandNotification } = useShell();

  const [doneIds, setDoneIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [ytQuery, setYtQuery] = useState('Power Query notas fiscais');
  const [ytResults, setYtResults] = useState<YouTubeLesson[]>([]);
  const [ytLoading, setYtLoading] = useState(false);
  const [ytError, setYtError] = useState<string | null>(null);

  const searchYouTube = async (customQuery?: string) => {
    const q = (customQuery ?? ytQuery).trim();
    if (!q) return;
    if (customQuery) setYtQuery(customQuery);
    setYtLoading(true);
    setYtError(null);
    playFeedback('action');
    try {
      const res = await fetch(`/api/youtube?q=${encodeURIComponent(q)}&max=4`);
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setYtError(data?.error || 'Não foi possível buscar aulas.');
        setYtResults([]);
      } else {
        setYtResults(Array.isArray(data.items) ? data.items : []);
      }
    } catch {
      setYtError('Falha ao conectar em /api/youtube.');
    } finally {
      setYtLoading(false);
    }
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setDoneIds(parsed);
      }
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(doneIds));
    } catch {}
  }, [doneIds, hydrated]);

  const toggleDone = (id: string) => {
    playFeedback('action');
    setDoneIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const scheduleAction = (item: FiscalNewsAction) => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const nowIso = new Date().toISOString();
    addExternalItem({
      id: `edu-${item.id}-${todayIso}`,
      title: `${item.title} (${item.minutes} min)`,
      kind: 'time_block',
      domain: 'education',
      categoryId: 'cat-education',
      colorId: 'violet',
      date: todayIso,
      startTime: '16:30',
      endTime: item.minutes >= 20 ? '16:50' : '16:45',
      durationMinutes: item.minutes,
      source: { sourceType: 'review', sourceId: item.id, sourceLabel: 'Educação · Fiscal' },
      status: 'scheduled',
      description: item.actionText,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    playFeedback('success');
    triggerIslandNotification({
      title: 'Bloco adicionado à Agenda',
      desc: `${item.title} às 16:30`,
      badge: 'Educação',
      state: 'success',
      durationMs: 2400,
    });
    summonMascotCompanion({
      agentId: 'gemini',
      title: 'Bloco Fiscal Agendado · Coruja',
      summary: `Agendei ${item.minutes} minutos hoje às 16:30 para "${item.title}". Foco direto na prática, sem sobrecarga.`,
      autoSpeak: false,
      mood: 'alegre',
      actions: [{ label: 'Ver na Agenda', route: 'agenda' }],
    });
  };

  const pqDoneCount = POWER_QUERY_STEPS.filter((s) => doneIds.includes(s.id)).length;
  const pqPct = Math.round((pqDoneCount / POWER_QUERY_STEPS.length) * 100);

  return (
    <div className="flex flex-col gap-6 study-stage-enter">
      {/* 0. PERFIL REAL DE ESTUDOS DO ABIMAEL */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-surface border border-border/70 shadow-subtle">
          <div className="text-[10.5px] font-mono text-text-muted uppercase">Faculdade</div>
          <div className="text-[13.5px] font-semibold text-text-primary mt-0.5">
            Administração (ADM)
          </div>
          <div className="text-[11.5px] text-text-secondary">
            3º semestre em janeiro · Cruzeiro do Sul
          </div>
        </div>
        <div className="p-3.5 rounded-2xl bg-surface border border-border/70 shadow-subtle">
          <div className="text-[10.5px] font-mono text-text-muted uppercase">Horas AAC</div>
          <div className="text-[13.5px] font-semibold text-text-primary mt-0.5 font-mono tabular-nums">
            0h / 120h
          </div>
          <div className="text-[11.5px] text-text-secondary">
            Nenhuma atividade validada ainda
          </div>
        </div>
        <div className="p-3.5 rounded-2xl bg-surface border border-border/70 shadow-subtle">
          <div className="text-[10.5px] font-mono text-text-muted uppercase">Inglês</div>
          <div className="text-[13.5px] font-semibold text-text-primary mt-0.5">
// ... [truncado em 200 de 513 linhas para leitura eficiente pelas IAs]
```


# BLOCO DE CÓDIGO: CORPO_GUARDIAN_ESPIRITUAL_PROGRESSO

### `src/components/corpo/BodyContainer.tsx` (469 linhas)
```tsx
'use client';

import React, { useEffect, useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';
import { CopoAguaAnimado } from '@/components/conselho/CopoAguaAnimado';
import { useMedusaLiveProfile } from '@/context/MedusaLiveProfileContext';

interface DailyWellbeingLog {
  date: string;
  sleepHours: string;
  energy: number | null;
  note: string;
}

const CHECKIN_STORAGE_KEY = 'medusa_body_checkin_v1';

const EXAM_STATUS_LABEL: Record<string, string> = {
  a_agendar: 'A agendar',
  agendado: 'Agendado',
  retirar_resultado: 'Retirar resultado',
  concluido: 'Concluído',
};

const NEXT_EXAM_STATUS: Record<string, 'a_agendar' | 'agendado' | 'retirar_resultado' | 'concluido'> = {
  a_agendar: 'agendado',
  agendado: 'retirar_resultado',
  retirar_resultado: 'concluido',
  concluido: 'a_agendar',
};

export function BodyContainer() {
  const { profile, metaAguaMl, updateProfile } = useMedusaLiveProfile();
  const WATER_GOAL_ML = metaAguaMl;
  const [hydrated, setHydrated] = useState(false);
  const [laudoLoading, setLaudoLoading] = useState(false);
  const [laudoSummary, setLaudoSummary] = useState<string | null>(null);

  const handleUploadLaudo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setLaudoSummary('Arquivo maior que 4 MB. Envie um PDF ou foto menor.');
      return;
    }
    setLaudoLoading(true);
    setLaudoSummary(null);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const result = String(reader.result || '');
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        const res = await fetch('/api/ia', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: 'gemini',
            prompt: `Analise este laudo/exame médico (${file.name}) em linguagem simples (sem substituir diagnóstico médico):
1) O que o exame avaliou e principais achados
2) Pontos que merecem atenção
3) 3 perguntas práticas para levar ao médico na consulta.`,
            attachments: [{ name: file.name, mimeType: file.type || 'application/pdf', base64 }],
          }),
        });
        const data = await res.json();
        setLaudoSummary(data?.ok && data.text ? String(data.text) : data?.error || 'Não foi possível ler o laudo.');
      } catch {
        setLaudoSummary('Erro ao enviar laudo para /api/ia.');
      } finally {
        setLaudoLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };
  const [aguaMl, setAguaMl] = useState(0);
  const [customMl, setCustomMl] = useState('250');
  const [splashKey, setSplashKey] = useState(0);

  const [sleepHours, setSleepHours] = useState('');
  const [energy, setEnergy] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [savedLogs, setSavedLogs] = useState<DailyWellbeingLog[]>([]);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [watchHealth, setWatchHealth] = useState<{
    snapshot_date: string;
    steps_count: number;
    sleep_minutes: number;
    avg_heart_rate: number | null;
    active_calories: number;
    exercise_minutes: number;
  } | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    let alive = true;
    fetch('/api/android/health', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!alive || !data?.ok || !Array.isArray(data.snapshots) || data.snapshots.length === 0) return;
        setWatchHealth(data.snapshots[0]);
      })
      .catch(() => null);
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const syncLocal = () => {
      try {
        const savedDate = localStorage.getItem('medusa_agua_date');
        if (savedDate === todayIso) {
          setAguaMl(Number(localStorage.getItem('medusa_agua_ml') || 0));
        } else {
          setAguaMl(0);
        }

        const rawLogs = localStorage.getItem(CHECKIN_STORAGE_KEY);
        if (rawLogs) {
          const parsed = JSON.parse(rawLogs);
          if (Array.isArray(parsed)) {
            setSavedLogs(parsed);
            const todayEntry = parsed.find((x: DailyWellbeingLog) => x.date === todayIso);
            if (todayEntry) {
              setSleepHours(todayEntry.sleepHours || '');
              setEnergy(typeof todayEntry.energy === 'number' ? todayEntry.energy : null);
              setNote(todayEntry.note || '');
            }
          }
        }
      } catch {}
      setHydrated(true);
    };

    syncLocal();
    window.addEventListener('storage', syncLocal);
    window.addEventListener('medusa:sync-local', syncLocal);
    return () => {
      window.removeEventListener('storage', syncLocal);
      window.removeEventListener('medusa:sync-local', syncLocal);
    };
  }, [todayIso]);

  const addWater = (amount: number) => {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const nextMl = Math.min(8000, aguaMl + Math.round(amount));
    setAguaMl(nextMl);
    setSplashKey((k) => k + 1);
    playFeedback('action');
    try {
      localStorage.setItem('medusa_agua_date', todayIso);
      localStorage.setItem('medusa_agua_ml', String(nextMl));
      window.dispatchEvent(new Event('medusa:sync-local'));
    } catch {}
  };

  const handleSaveCheckin = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: DailyWellbeingLog = {
      date: todayIso,
      sleepHours: sleepHours.trim(),
      energy,
      note: note.trim(),
    };
    const next = [entry, ...savedLogs.filter((x) => x.date !== todayIso)].slice(0, 14);
    setSavedLogs(next);
    try {
      localStorage.setItem(CHECKIN_STORAGE_KEY, JSON.stringify(next));
    } catch {}
    playFeedback('success');
    setSavedNotice('Registro salvo.');
    setTimeout(() => setSavedNotice(null), 2600);
  };

  const pct = Math.min(100, Math.round((aguaMl / WATER_GOAL_ML) * 100));

  return (
    <main
      id="corpo-main"
      className="w-full pb-20 px-4 sm:px-8 max-w-5xl mx-auto flex flex-col gap-6 pt-6 flex-1"
      aria-label="Corpo e Bem-estar"
    >
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
            Corpo
          </h1>
          <p className="text-[12px] text-text-muted mt-0.5">
            {profile.pesoKg} kg · {profile.alturaM} m · Meta de água calculada: {WATER_GOAL_ML} ml/dia · Dormir às {profile.dormirMeta}
          </p>
        </div>
        <span className="text-[12px] text-text-muted">
          Acorda 06:20 · 3 exames acompanhados
        </span>
      </header>

      {/* Dados reais do Relógio / Xiaomi Health Connect */}
      {watchHealth && (
        <section className="bg-surface rounded-2xl p-5 border border-[#94DFC8]/35 shadow-calm flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[19px] text-[#2E7D6A] dark:text-[#94DFC8]">watch</span>
              <h2 className="text-[14.5px] font-semibold text-text-primary">Relógio &amp; Saúde (ao vivo)</h2>
            </div>
            <span className="text-[11px] font-mono text-text-muted">
              {watchHealth.snapshot_date.split('-').reverse().join('/')}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-surface-secondary/60 border border-border/60">
              <div className="text-[11px] text-text-muted">Passos</div>
              <div className="text-xl font-bold font-mono text-[#2E7D6A] dark:text-[#94DFC8] tabular-nums">
                {watchHealth.steps_count.toLocaleString('pt-BR')}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-surface-secondary/60 border border-border/60">
              <div className="text-[11px] text-text-muted">Calorias ativas</div>
              <div className="text-xl font-bold font-mono text-[#9E6F32] dark:text-[#F2CFA0] tabular-nums">
                {watchHealth.active_calories} kcal
              </div>
            </div>
            <div className="p-3 rounded-xl bg-surface-secondary/60 border border-border/60">
              <div className="text-[11px] text-text-muted">Sono</div>
              <div className="text-xl font-bold font-mono text-[#8B7AC9] dark:text-[#C6B7F5] tabular-nums">
                {watchHealth.sleep_minutes > 0
                  ? `${Math.floor(watchHealth.sleep_minutes / 60)}h${String(watchHealth.sleep_minutes % 60).padStart(2, '0')}m`
                  : '—'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-surface-secondary/60 border border-border/60">
              <div className="text-[11px] text-text-muted">Batimentos / Treino</div>
              <div className="text-xl font-bold font-mono text-[#3B74A6] dark:text-[#9ACBF5] tabular-nums">
                {watchHealth.avg_heart_rate
                  ? `${watchHealth.avg_heart_rate} bpm`
                  : watchHealth.exercise_minutes > 0
                    ? `${watchHealth.exercise_minutes} min`
                    : '—'}
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* 1. Hidratação real (sincronizada com Hoje e Agenda) */}
        <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-text-primary">Hidratação de hoje</h2>
            <span className="text-[12px] font-mono text-text-muted tabular-nums">
              {hydrated ? `${pct}%` : '—'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-5">
            <CopoAguaAnimado ml={aguaMl} meta={WATER_GOAL_ML} splashKey={splashKey} />

            <div className="flex-1 w-full space-y-3">
              <div>
                <div className="text-2xl font-bold text-text-primary tabular-nums">
                  {hydrated ? `${aguaMl} ml` : '—'}
                </div>
                <div className="text-[12px] text-text-muted">
                  Meta diária: {WATER_GOAL_ML} ml
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {[200, 300, 500].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => addWater(val)}
                    className="btn-interactive px-3 py-1.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border/70 text-[12px] font-medium text-text-primary"
                  >
                    +{val} ml
                  </button>
                ))}
              </div>

              <form
// ... [truncado em 280 de 469 linhas para leitura eficiente pelas IAs]
```

### `src/components/guardian/GuardianContainer.tsx` (1111 linhas)
```tsx
'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  GUARDIAN_CASES,
  GUARDIAN_RADAR_ITEMS,
  GUARDIAN_ACTION_ITEMS,
  GUARDIAN_TRUST_POLICIES,
  GUARDIAN_AUDIT_LOGS,
  DecisionChainCase,
  DecisionStepId,
  GuardianRadarItem,
  GuardianActionItem,
  GuardianTrustPolicy,
  GuardianAuditLogEntry,
} from './guardianFixtures';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { usePersonalOS } from '@/context/PersonalOSContext';
import { useDemoMode } from '@/lib/dataMode';
import { ProvenanceBadge } from '@/components/ui/ProvenanceBadge';

type GuardianSubView = 'cadeia' | 'radar' | 'actions' | 'autonomia' | 'historico';

export function GuardianContainer() {
  const [subView, setSubView] = useState<GuardianSubView>('actions');

  // Estados da Cadeia de Decisão Causal
  const [selectedCaseId, setSelectedCaseId] = useState<string>('telemedicina-t5');
  const [activeStepId, setActiveStepId] = useState<DecisionStepId>('evento');
  const [isSimulatingFlow, setIsSimulatingFlow] = useState<boolean>(false);
  const [approvedCases, setApprovedCases] = useState<Set<string>>(new Set());

  // Estados do Action Center
  const [actionsList, setActionsList] = useState<GuardianActionItem[]>(GUARDIAN_ACTION_ITEMS);

  // Estados da Matriz de Autonomia e Trust
  const [trustPolicies, setTrustPolicies] = useState<GuardianTrustPolicy[]>(GUARDIAN_TRUST_POLICIES);

  // Estados do Radar
  const [radarItems, setRadarItems] = useState<GuardianRadarItem[]>(GUARDIAN_RADAR_ITEMS);

  // Fila real de propostas do Medusa (E-mail, Finanças, Agenda) com Advogado do Diabo IA
  interface LiveGuardianProposal {
    id: string;
    domain: string;
    title: string;
    detail: string;
    status: 'pending' | 'approved' | 'rejected';
    createdAt: string;
    riskNote?: string;
  }

  const DEFAULT_LIVE_QUEUE: LiveGuardianProposal[] = [
    {
      id: 'g-tim-claro',
      domain: 'Finanças',
      title: 'Avaliar portabilidade TIM → Claro Controle',
      detail: 'Checar multa de fidelidade no Meu TIM antes de aprovar portabilidade.',
      status: 'pending',
      createdAt: 'Hoje',
    },
    {
      id: 'g-exame-esp',
      domain: 'Corpo',
      title: 'Agendar Espirometria (Prova de Função Pulmonar)',
      detail: 'Exame solicitado pelo médico · Tórax já agendado para 06/01 às 16:00.',
      status: 'pending',
      createdAt: 'Hoje',
    },
  ];

  const [liveQueue, setLiveQueue] = useState<LiveGuardianProposal[]>(DEFAULT_LIVE_QUEUE);
  const [riskLoadingId, setRiskLoadingId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('medusa_guardian_queue_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) setLiveQueue(parsed);
      }
    } catch {}
  }, []);

  const persistLiveQueue = (next: LiveGuardianProposal[]) => {
    setLiveQueue(next);
    try {
      localStorage.setItem('medusa_guardian_queue_v1', JSON.stringify(next));
    } catch {}
  };

  const handleDevilAdvocate = async (item: LiveGuardianProposal) => {
    setRiskLoadingId(item.id);
    playFeedback('action');
    try {
      const res = await fetch('/api/ia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'auto',
          prompt: `Aja como Advogado do Diabo (Corvo) em 2 linhas objetivas: quais os 2 maiores riscos ou pegadinhas de "${item.title}" (${item.detail})?`,
        }),
      });
      const data = await res.json();
      if (data?.ok && data.text) {
        persistLiveQueue(
          liveQueue.map((q) => (q.id === item.id ? { ...q, riskNote: String(data.text) } : q)),
        );
      }
    } finally {
      setRiskLoadingId(null);
    }
  };

  const { triggerIslandNotification } = useShell();
  const { os, version } = usePersonalOS();
  const demo = useDemoMode();

  // ---- Action Center REAL (Personal OS · Guardian) ----
  const DOMAIN_UI: Record<string, { domain: GuardianActionItem['domain']; label: string; icon: string }> = {
    finance: { domain: 'financas', label: 'Finanças', icon: 'credit_card' },
    agenda: { domain: 'agenda', label: 'Agenda', icon: 'schedule' },
    email: { domain: 'agenda', label: 'E-mail', icon: 'mail' },
    education: { domain: 'educacao', label: 'Educação', icon: 'school' },
    body: { domain: 'corpo', label: 'Corpo', icon: 'fitness_center' },
    spiritual: { domain: 'espiritual', label: 'Espiritual', icon: 'self_improvement' },
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const realViews = useMemo(() => os.actionViews(100), [os, version]);
  const realActions: GuardianActionItem[] = useMemo(
    () =>
      realViews
        .filter((a) => a.type !== 'CREATE_REMINDER' && a.type !== 'CLASSIFY_EMAIL')
        .map((a) => {
          const ui = DOMAIN_UI[a.domain] ?? { domain: 'agenda' as const, label: a.domain, icon: 'shield' };
          const status: GuardianActionItem['status'] =
            a.state === 'aguardando_aprovacao' ? 'pending' : a.state === 'executada' ? 'executed' : a.state === 'desfeita' ? 'undone' : a.state === 'rejeitada' || a.state === 'cancelada' || a.state === 'falhou' ? 'rejected' : 'approved';
          return {
            id: `real:${a.id}`,
            realId: a.id,
            domain: ui.domain,
            domainLabel: ui.label,
            domainIcon: ui.icon,
            title: a.intent,
            intent: `${a.type}${a.outcome?.evidence ? ` · ${a.outcome.evidence}` : ''}`,
            autonomyLevel: (a.autonomy as GuardianActionItem['autonomyLevel']) ?? 'L2',
            status,
            reversible: false,
            reason: a.reason ?? '',
            requestedAt: `${a.createdAt.slice(8, 10)}/${a.createdAt.slice(5, 7)} ${a.createdAt.slice(11, 16)}`,
            stateLabel: a.stateLabel,
            isExample: a.example,
          };
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [realViews]
  );
  const displayedActions: GuardianActionItem[] = useMemo(
    () => [...realActions, ...(demo ? actionsList.map((a) => ({ ...a, isExample: true })) : [])],
    [realActions, actionsList, demo]
  );
  const realAudit: GuardianAuditLogEntry[] = useMemo(() => {
    const intents = new Map(realViews.map((a) => [a.id, a.intent]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return os.auditTrail(200).map((e) => ({
      id: e.id,
      timestamp: `${e.createdAt.slice(8, 10)}/${e.createdAt.slice(5, 7)} ${e.createdAt.slice(11, 19)}`,
      domain: (DOMAIN_UI[e.domain]?.label ?? e.domain) as string,
      actionTitle: intents.get(e.actionId) ?? e.actionType,
      autonomyApplied: e.autonomyLevel,
      policyUsed: `${e.domain}/${e.actionType}`,
      verdict: e.statusAtLog === 'REJECTED' ? 'RECUSADO_USUARIO' : e.statusAtLog === 'SUCCESS' && e.autonomyLevel === 'L1' ? 'EXECUTADO_AUTONOMO' : e.statusAtLog === 'AUTHORIZED' && e.autonomyLevel !== 'L1' ? 'APROVADO_USUARIO' : 'BLOQUEADO_SEGURANCA',
      statusLabel: e.statusAtLog,
      correlationId: e.actionId,
      details: e.decision.reason,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [os, version, realViews]);
  const displayedAudit: GuardianAuditLogEntry[] = useMemo(
    () => [...realAudit, ...(demo ? GUARDIAN_AUDIT_LOGS.map((l) => ({ ...l, isExample: true })) : [])],
    [realAudit, demo]
  );

  const currentCase: DecisionChainCase = useMemo(() => {
    return GUARDIAN_CASES.find((c) => c.id === selectedCaseId) || GUARDIAN_CASES[0];
  }, [selectedCaseId]);

  const activeStep = useMemo(() => {
    return currentCase.steps.find((s) => s.id === activeStepId) || currentCase.steps[0];
  }, [currentCase, activeStepId]);

  const isCaseApproved = approvedCases.has(currentCase.id) || currentCase.status === 'concluido';

  // Simular animação do evento percorrendo a cadeia
  const handleSimulateFlow = useCallback(() => {
    if (isSimulatingFlow) return;
    setIsSimulatingFlow(true);
    playFeedback('action');

    const steps: DecisionStepId[] = ['evento', 'contexto', 'decisao', 'acao', 'resultado'];
    let index = 0;

    const interval = setInterval(() => {
      index++;
      if (index < steps.length) {
        setActiveStepId(steps[index]);
        playFeedback('press');
      } else {
        clearInterval(interval);
        setIsSimulatingFlow(false);
        playFeedback('success');
      }
    }, 600);
  }, [isSimulatingFlow]);

  const handleApproveCaseAction = useCallback(() => {
    if (!currentCase.actionPrompt) return;
    setApprovedCases((prev) => {
      const next = new Set(prev);
      next.add(currentCase.id);
      return next;
    });
    playFeedback('success');
    triggerIslandNotification({
      title: 'Caso de exemplo',
      tag: 'DADOS DE EXEMPLO',
      description: 'Demonstração da cadeia causal — nenhuma ação real foi executada.',
      badge: 'EXEMPLO',
      state: 'active',
      durationMs: 4000,
    });
  }, [currentCase, triggerIslandNotification]);

  // Ações do Action Center: reais passam pelo Guardian; exemplos só mudam a tela e dizem isso
  const handleApproveAction = useCallback(
    (actionId: string) => {
      const item = displayedActions.find((a) => a.id === actionId);
      if (item?.realId) {
        try {
          const r = os.approve(item.realId);
          playFeedback(r.state === 'executada' ? 'success' : 'action');
          triggerIslandNotification({
            title: item.stateLabel && r.state !== 'executada' ? 'Ação aprovada' : 'Ação executada',
            tag: 'ACTION CENTER',
            description: r.state === 'aprovada_sem_executor' ? 'Aprovação registrada na auditoria. Nada foi executado: não há executor conectado para esta ação.' : r.report?.evidence ?? r.report?.error ?? 'Decisão registrada na auditoria.',
            badge: r.state === 'executada' ? 'EXECUTADO' : r.state === 'aprovada_sem_executor' ? 'SEM EXECUTOR' : 'REGISTRADO',
            state: r.state === 'falhou' ? 'error' : 'active',
            durationMs: 4500,
          });
        } catch (err) {
          triggerIslandNotification({ title: 'Não foi possível aprovar', tag: 'ACTION CENTER', description: err instanceof Error ? err.message : String(err), state: 'error', durationMs: 4000 });
        }
        return;
      }
      setActionsList((prev) => prev.map((a) => (a.id === actionId ? { ...a, status: 'approved' as const, executedAt: 'Agora' } : a)));
      playFeedback('press');
      triggerIslandNotification({ title: 'Exemplo', tag: 'DADOS DE EXEMPLO', description: 'Ação de demonstração — nada foi executado.', badge: 'EXEMPLO', state: 'active', durationMs: 3000 });
    },
    [displayedActions, os, triggerIslandNotification]
// ... [truncado em 260 de 1111 linhas para leitura eficiente pelas IAs]
```

### `src/components/espiritual/SpiritualContainer.tsx` (1059 linhas)
```tsx
'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  SCRIPTURE_PASSAGES,
  READING_PLANS,
  MEMORY_CARDS,
  PRAYER_INTENTIONS,
  GRATITUDE_ENTRIES,
  ScripturePassage,
  ScriptureVerse,
  MemoryVerseCard,
} from './spiritualFixtures';
import { useShell } from '@/context/ShellContext';
import { openDockedAIChat } from '@/lib/aiPanelBus';
import { playFeedback } from '@/lib/audioFeedback';
import { usePersonalOS } from '@/context/PersonalOSContext';
import { useDemoMode } from '@/lib/dataMode';
import { ProvenanceBadge } from '@/components/ui/ProvenanceBadge';
import type { RecallGrade } from '@/domains/spiritual/model/memory';
import type { BibleReference } from '@/domains/spiritual/model/bible';

// Os textos bíblicos desta aba são conteúdo de exemplo (passagens fixas);
// o que o usuário REGISTRA (gratidão, oração, revisão de memória) é salvo no Personal OS.
const BOOK_CODE: Record<string, string> = { Romanos: 'ROM', Filipenses: 'PHP', Salmos: 'PSA', Salmo: 'PSA' };
function parseReference(ref: string): BibleReference {
  const m = ref.match(/^(.+?)\s+(\d+)(?::(\d+)(?:-(\d+))?)?$/);
  if (!m) return { book: ref.toUpperCase(), chapter: 1 };
  return {
    book: BOOK_CODE[m[1]] ?? m[1].toUpperCase(),
    chapter: Number(m[2]),
    verseStart: m[3] ? Number(m[3]) : undefined,
    verseEnd: m[4] ? Number(m[4]) : m[3] ? Number(m[3]) : undefined,
  };
}
const GRADE_LABEL: Record<RecallGrade, string> = { errei: 'Errei', dificil: 'Difícil', bom: 'Bom', facil: 'Fácil' };

type SpiritualSubView = 'estudo_diario' | 'escritura' | 'planos' | 'memoria' | 'oracao' | 'gratidao';
type BreathPhase = 'inspira' | 'retém1' | 'expira' | 'retém2';

const APOCALIPSE_DAILY_STUDIES = [
  {
    id: 'apoc-1',
    ref: 'Apocalipse 1:17-18',
    verse: 'Não temas; eu sou o primeiro e o último, e o que vivo e fui morto, mas eis aqui estou vivo para todo o sempre.',
    context:
      'João estava exilado na ilha de Patmos em meio à perseguição do Império Romano. As sete igrejas da Ásia precisavam lembrar quem realmente segura a história quando tudo parece fora de controle.',
    explanation:
      'O livro de Apocalipse não foi escrito para gerar medo, mas consolo e firmeza. Quando Jesus se apresenta como "o Primeiro e o Último", Ele garante que o começo e o fim da sua trajetória estão seguros nas mãos dEle — a morte e o caos não têm a última palavra.',
    application:
      'Nos próximos 15 minutos, leia Apocalipse 1:9-20 com calma e anote uma preocupação atual que você quer entregar sabendo que Cristo já venceu o desfecho.',
  },
  {
    id: 'apoc-2',
    ref: 'Apocalipse 3:8',
    verse: 'Eis que diante de ti pus uma porta aberta, e ninguém a pode fechar; tendo pouca força, guardaste a minha palavra.',
    context:
      'Carta à igreja de Filadélfia, uma comunidade pequena e sem grande poder humano, cercada por pressão cultural e econômica.',
    explanation:
      'Deus não exige que você tenha força infinita — o texto elogia justamente quem tem "pouca força", mas permanece fiel. Quando Deus abre uma porta (trabalho, estudo, propósito), nenhuma limitação externa consegue fechá-la.',
    application:
      'Leia Apocalipse 3:7-13 (15 min) e escreva 1 passo concreto de fidelidade para o dia de hoje mesmo sentindo cansaço.',
  },
  {
    id: 'apoc-3',
    ref: 'Apocalipse 21:4-5',
    verse: 'E Deus limpará de seus olhos toda lágrima... Eis que faço novas todas as coisas.',
    context:
      'Clímax final da Bíblia: a Nova Jerusalém, onde céu e terra são restaurados e não existe mais dor, luto ou desgaste.',
    explanation:
      '"Fazer novas todas as coisas" não significa descartar a criação, mas restaurá-la por completo. Cada esforço honesto, cuidado com o próximo e perseverança nesta vida aponta para essa promessa.',
    application:
      'Leia Apocalipse 21:1-7 (15 min) e feche o estudo agradecendo por 2 coisas simples de hoje.',
  },
];

export function SpiritualContainer() {
  const [subView, setSubView] = useState<SpiritualSubView>('estudo_diario');
  const [dailyStudyIdx, setDailyStudyIdx] = useState<number>(0);
  const [studySecondsLeft, setStudySecondsLeft] = useState<number>(15 * 60);
  const [studyTimerRunning, setStudyTimerRunning] = useState<boolean>(false);
  const [completedStudies, setCompletedStudies] = useState<string[]>([]);
  const [reflectionByStudy, setReflectionByStudy] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      const refRaw = localStorage.getItem('medusa_spiritual_reflections_v1');
      if (refRaw) setReflectionByStudy(JSON.parse(refRaw));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
      setDailyStudyIdx(dayOfYear % APOCALIPSE_DAILY_STUDIES.length);
      const raw = localStorage.getItem('medusa_spiritual_studies_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCompletedStudies(parsed);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!studyTimerRunning) return;
    const id = setInterval(() => {
      setStudySecondsLeft((s) => {
        if (s <= 1) {
          setStudyTimerRunning(false);
          playFeedback('success');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [studyTimerRunning]);

  // Estados da Escritura Viva (Home)
  const [selectedPassageId, setSelectedPassageId] = useState<string>('romanos-8');
  const [focusedVerseNumber, setFocusedVerseNumber] = useState<number | null>(31);
  const [userNotes, setUserNotes] = useState<Record<number, string>>({});
  const [editingNoteVerse, setEditingNoteVerse] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState<string>('');

  // Estados dos Planos de Leitura
  const [plans, setPlans] = useState(READING_PLANS);

  // Estados do Modo Memória & SRS
  const [selectedMemoryCardId, setSelectedMemoryCardId] = useState<string>('mem-1');
  const [hidePercent, setHidePercent] = useState<25 | 50 | 75 | 100>(50);
  const [revealedWords, setRevealedWords] = useState<Set<string>>(new Set());

  // Estados de Oração & Respiração Contemplativa
  const [breathPhase, setBreathPhase] = useState<BreathPhase>('inspira');
  const [breathSeconds, setBreathSeconds] = useState<number>(4);
  const [silenceSeconds, setSilenceSeconds] = useState<number>(0);
  const [isMeditating, setIsMeditating] = useState<boolean>(false);
  const [intentions, setIntentions] = useState(PRAYER_INTENTIONS);

  // Estados do Diário de Gratidão
  const { os, version } = usePersonalOS();
  const demo = useDemoMode();
  const gratitudeEntries = useMemo(() => {
    const groups = new Map<string, string[]>();
    for (const g of os.spiritual.gratitude()) {
      const list = groups.get(g.date) ?? [];
      list.push(g.content);
      groups.set(g.date, list);
    }
    const todayKey = os.now().slice(0, 10);
    const real = Array.from(groups.entries()).map(([date, motives]) => ({
      id: `real-${date}`,
      date: date === todayKey ? 'Hoje' : `${date.slice(8, 10)}/${date.slice(5, 7)}`,
      motives,
      isExample: false,
    }));
    return [...real, ...(demo ? GRATITUDE_ENTRIES.map((e) => ({ ...e, isExample: true })) : [])];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [os, version, demo]);
  const [newMotiveDraft, setNewMotiveDraft] = useState<string>('');

  const { triggerIslandNotification } = useShell();

  const passage: ScripturePassage = useMemo(() => {
    return SCRIPTURE_PASSAGES.find((p) => p.id === selectedPassageId) || SCRIPTURE_PASSAGES[0];
  }, [selectedPassageId]);

  const activeMemoryCard: MemoryVerseCard = useMemo(() => {
    return MEMORY_CARDS.find((m) => m.id === selectedMemoryCardId) || MEMORY_CARDS[0];
  }, [selectedMemoryCardId]);

  // Se trocar de passagem, redefine o foco para o primeiro versículo
  useEffect(() => {
    if (passage.verses[0]) {
      setFocusedVerseNumber(passage.verses[0].number);
    }
  }, [passage]);

  // Ciclo da Respiração Contemplativa de 4 Tempos (Inspira 4s -> Retém 4s -> Expira 4s -> Retém 4s)
  useEffect(() => {
    if (subView !== 'oracao' || !isMeditating) return;

    const timerInterval = setInterval(() => {
      setSilenceSeconds((s) => s + 1);
      setBreathSeconds((sec) => {
        if (sec <= 1) {
          setBreathPhase((prev) => {
            if (prev === 'inspira') return 'retém1';
            if (prev === 'retém1') return 'expira';
            if (prev === 'expira') return 'retém2';
            return 'inspira';
          });
          return 4;
        }
        return sec - 1;
      });
    }, 1000);

    return () => clearInterval(timerInterval);
  }, [subView, isMeditating]);

  const focusedVerse: ScriptureVerse | undefined = useMemo(() => {
    return passage.verses.find((v) => v.number === focusedVerseNumber);
  }, [passage, focusedVerseNumber]);

  // Salvar anotação reflexiva
  const handleSaveNote = useCallback(
    (verseNum: number) => {
      if (!noteDraft.trim()) return;
      setUserNotes((prev) => ({ ...prev, [verseNum]: noteDraft }));
      setEditingNoteVerse(null);
      setNoteDraft('');
      playFeedback('success');
      triggerIslandNotification({
        title: 'Reflexão Registrada',
        tag: 'ESCRITURA VIVA',
        description: `Nota salva no versículo ${verseNum}. Cifragem local mantida.`,
        badge: 'PRIVADO',
        state: 'active',
        durationMs: 3000,
      });
    },
    [noteDraft, triggerIslandNotification]
  );

  // Marcar leitura de plano como concluída
  const handleTogglePlanToday = useCallback(
    (planId: string) => {
      setPlans((prev) =>
        prev.map((p) => {
          if (p.id !== planId) return p;
          const nextDone = !p.todayCompleted;
          playFeedback(nextDone ? 'action' : 'press');
          return {
            ...p,
            todayCompleted: nextDone,
            completedDays: nextDone ? p.completedDays + 1 : p.completedDays - 1,
          };
        })
      );
    },
    []
  );

  // Revelar/Ocultar palavra no modo memória
  const toggleWordReveal = useCallback((wordKey: string) => {
    setRevealedWords((prev) => {
      const next = new Set(prev);
      if (next.has(wordKey)) next.delete(wordKey);
      else next.add(wordKey);
      return next;
    });
    playFeedback('press');
  }, []);

  // Adicionar motivo de gratidão
  const handleAddGratitude = useCallback(() => {
    if (!newMotiveDraft.trim()) return;
    os.spiritual.addGratitude(newMotiveDraft);
    setNewMotiveDraft('');
    playFeedback('success');
  }, [newMotiveDraft, os]);

  // Revisão de memória: SM-2 real do domínio espiritual (o intervalo mostrado é o calculado, não um texto fixo)
  const handleReviewMemory = useCallback(
    (grade: RecallGrade) => {
      const card = os.spiritual.addMemoryCard(parseReference(activeMemoryCard.reference));
      const next = os.spiritual.reviewMemory(card.id, grade);
      const days = next.srs.intervalDays;
      playFeedback(grade === 'facil' ? 'success' : 'press');
      triggerIslandNotification({
        title: `${GRADE_LABEL[grade]} · próxima revisão em ${days} ${days === 1 ? 'dia' : 'dias'}`,
        tag: 'MEMÓRIA SRS',
        description: `${activeMemoryCard.reference} volta em ${next.srs.dueDate.slice(8, 10)}/${next.srs.dueDate.slice(5, 7)}. Revisão salva.`,
        badge: 'SALVO',
        state: 'active',
        durationMs: 3500,
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [os, triggerIslandNotification, selectedMemoryCardId]
  );

  // Concluir a oração: registra a prática (com o tempo real de silêncio) no Personal OS
  const handleFinishPrayer = useCallback(() => {
    const minutes = Math.max(1, Math.round(silenceSeconds / 60));
    os.spiritual.recordPractice('oracao', 'Oração contemplativa', minutes);
    setIsMeditating(false);
    setSilenceSeconds(0);
    playFeedback('success');
    triggerIslandNotification({
      title: 'Oração registrada',
      tag: 'PRESENÇA',
      description: `${minutes} min de oração salvos. Presença conta dias, sem cobrança de sequência.`,
      badge: 'SALVO',
      state: 'active',
      durationMs: 3000,
    });
  }, [os, silenceSeconds, triggerIslandNotification]);

  return (
    <main
      className={`w-full pb-24 px-4 sm:px-8 max-w-4xl mx-auto flex flex-col gap-8 pt-6 flex-1 transition-colors duration-700 study-stage-enter ${
        subView === 'oracao' ? 'bg-[#101513] text-[#FAFDF5] rounded-3xl p-6 sm:p-10 shadow-2xl' : ''
      }`}
      aria-label="Escritura Viva · Vida Espiritual"
    >
      {/* Cabeçalho limpo + subnav que adapta sem cortar em 720px/390px */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/40 pb-4">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          {subView === 'escritura'
            ? passage.reference
            : subView === 'planos'
            ? 'Planos de Leitura'
            : subView === 'memoria'
            ? 'Memória Bíblica'
            : subView === 'oracao'
            ? 'Oração'
            : 'Gratidão'}
        </h1>

        <div className="flex items-center gap-1 p-1 rounded-2xl bg-surface border border-border/70 shadow-subtle flex-wrap">
          <button
            type="button"
            onClick={() => {
              setSubView('estudo_diario');
              playFeedback('press');
            }}
            className={`px-3 py-1.5 rounded-xl text-[12px] font-medium transition-colors duration-75 flex items-center gap-1.5 whitespace-nowrap ${
              subView === 'estudo_diario'
                ? 'bg-surface-elevated font-semibold text-text-primary shadow-subtle border border-border/60'
                : 'text-text-muted hover:text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">auto_stories</span>
            <span>Apocalipse · 15 min</span>
          </button>

          <button
// ... [truncado em 340 de 1059 linhas para leitura eficiente pelas IAs]
```

### `src/components/progresso/ProgressContainer.tsx` (204 linhas)
```tsx
'use client';

import React, { useEffect, useState } from 'react';
import { useMedusaLiveProfile } from '@/context/MedusaLiveProfileContext';
import { playFeedback } from '@/lib/audioFeedback';

export function ProgressContainer() {
  const { profile, metaAguaMl, janCardsOpen, smartFitActive } = useMedusaLiveProfile();

  const [aguaMl, setAguaMl] = useState(0);
  const [eduDoneCount, setEduDoneCount] = useState(0);
  const [spiritualCount, setSpiritualCount] = useState(0);
  const [checkInDates, setCheckInDates] = useState<string[]>([]);
  const [retroLoading, setRetroLoading] = useState(false);
  const [retroText, setRetroText] = useState<string | null>(null);

  useEffect(() => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      if (localStorage.getItem('medusa_agua_date') === today) {
        setAguaMl(Number(localStorage.getItem('medusa_agua_ml') || 0));
      }
      const eduRaw = localStorage.getItem('medusa_edu_timeline_v1');
      if (eduRaw) {
        const parsed = JSON.parse(eduRaw);
        if (Array.isArray(parsed)) setEduDoneCount(parsed.length);
      }
      const spRaw = localStorage.getItem('medusa_spiritual_studies_v1');
      if (spRaw) {
        const parsed = JSON.parse(spRaw);
        if (Array.isArray(parsed)) setSpiritualCount(parsed.length);
      }
      const dates = new Set<string>();
      const nightRaw = localStorage.getItem('medusa_night_checkins_v1');
      if (nightRaw) {
        const arr = JSON.parse(nightRaw);
        if (Array.isArray(arr)) arr.forEach((x: { date?: string }) => x?.date && dates.add(x.date));
      }
      const bodyRaw = localStorage.getItem('medusa_body_checkins_v1');
      if (bodyRaw) {
        const arr = JSON.parse(bodyRaw);
        if (Array.isArray(arr)) arr.forEach((x: { date?: string }) => x?.date && dates.add(x.date));
      }
      if (localStorage.getItem('medusa_agua_date') === today && Number(localStorage.getItem('medusa_agua_ml') || 0) > 0) {
        dates.add(today);
      }
      setCheckInDates(Array.from(dates));
    } catch {}
  }, []);

  const waterPct = Math.min(100, Math.round((aguaMl / Math.max(1, metaAguaMl)) * 100));
  const eduPct = Math.min(100, Math.round((eduDoneCount / 5) * 100));
  const examsTotal = (profile.exames || []).length || 1;
  const examsDone = (profile.exames || []).filter((e) => e.status === 'concluido').length;
  const financeWins = (smartFitActive ? 0 : 1) + (profile.dividaPaiPaid ? 1 : 0) + (profile.oculosBought ? 1 : 0);
  const lifeScore = Math.round(waterPct * 0.3 + eduPct * 0.3 + Math.min(100, spiritualCount * 25) * 0.2 + Math.min(100, financeWins * 34) * 0.2);

  // Últimos 28 dias para mapa de calor real
  const last28Days = Array.from({ length: 28 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (27 - i));
    const iso = d.toISOString().slice(0, 10);
    return { iso, active: checkInDates.includes(iso) };
  });

  const goals2027 = [
    {
      label: 'Zerar faturas de Janeiro',
      detail: janCardsOpen > 0 ? `Falta R$ ${janCardsOpen.toFixed(2).replace('.', ',')}` : 'Quitado ✓',
      pct: Math.max(0, Math.min(100, Math.round(((1608 - janCardsOpen) / 1608) * 100))),
    },
    {
      label: 'Cortes de fixos (Smart Fit)',
      detail: smartFitActive ? 'Pendente cancelar' : 'Cancelada (-R$ 150/mês) ✓',
      pct: smartFitActive ? 0 : 100,
    },
    {
      label: 'Horas AAC Faculdade (Meta 120h)',
      detail: `${profile.aacHoras}h / 120h`,
      pct: Math.min(100, Math.round((profile.aacHoras / 120) * 100)),
    },
    {
      label: 'Exames médicos concluídos',
      detail: `${examsDone} / ${examsTotal}`,
      pct: Math.round((examsDone / examsTotal) * 100),
    },
  ];

  const handleGenerateRetro = async () => {
    setRetroLoading(true);
    playFeedback('action');
    try {
      const res = await fetch('/api/ia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'auto',
          prompt: `Faça uma retrospectiva semanal curta (5 linhas diretas) para o Abimael com base apenas nestes números reais:
- Life Score hoje: ${lifeScore}/100
- Água hoje: ${aguaMl}ml / ${metaAguaMl}ml (${waterPct}%)
- Estudos concluídos na linha do tempo: ${eduDoneCount}/5
- Estudos de Apocalipse concluídos: ${spiritualCount}
- Smart Fit: ${smartFitActive ? 'ativa' : 'cancelada (-R$ 150/mês)'}
- Cartões Jan em aberto: R$ ${janCardsOpen.toFixed(2)}
- Exames concluídos: ${examsDone}/${examsTotal}
Feche com 1 ajuste prático para a próxima semana.`,
        }),
      });
      const data = await res.json();
      setRetroText(data?.ok && data.text ? String(data.text) : data?.error || 'Não foi possível gerar a retrospectiva.');
    } catch {
      setRetroText('Erro ao conectar em /api/ia.');
    } finally {
      setRetroLoading(false);
    }
  };

  return (
    <main className="w-full pb-20 px-4 sm:px-8 max-w-5xl mx-auto flex flex-col gap-6 pt-6 flex-1">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">Progresso</h1>
        <button
          type="button"
          onClick={handleGenerateRetro}
          disabled={retroLoading}
          className="px-4 py-2 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold self-start sm:self-auto disabled:opacity-60"
        >
          {retroLoading ? 'Gerando...' : 'Retrospectiva Semanal (IA)'}
        </button>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-surface border border-medusa-primary/50 shadow-calm">
          <span className="text-[11px] font-mono text-text-muted uppercase">Índice Real</span>
          <div className="text-3xl font-bold font-mono text-[#2A7A73] dark:text-medusa-primary mt-1">{lifeScore}</div>
          <span className="text-[11px] text-text-secondary">de 100 pontos hoje</span>
        </div>
        <div className="p-4 rounded-2xl bg-surface border border-border/70 shadow-calm">
          <span className="text-[11px] font-mono text-text-muted uppercase">Hidratação</span>
          <div className="text-2xl font-bold font-mono text-text-primary mt-1">{waterPct}%</div>
          <span className="text-[11px] text-text-secondary">{aguaMl} / {metaAguaMl} ml</span>
        </div>
        <div className="p-4 rounded-2xl bg-surface border border-border/70 shadow-calm">
          <span className="text-[11px] font-mono text-text-muted uppercase">Linha Estudos</span>
          <div className="text-2xl font-bold font-mono text-text-primary mt-1">{eduDoneCount}/5</div>
          <span className="text-[11px] text-text-secondary">blocos concluídos</span>
        </div>
        <div className="p-4 rounded-2xl bg-surface border border-border/70 shadow-calm">
          <span className="text-[11px] font-mono text-text-muted uppercase">Apocalipse</span>
          <div className="text-2xl font-bold font-mono text-text-primary mt-1">{spiritualCount}</div>
          <span className="text-[11px] text-text-secondary">estudos concluídos</span>
        </div>
      </div>

      {retroText && (
        <section className="p-5 rounded-2xl bg-surface border border-medusa-primary/45 shadow-calm space-y-2">
          <h2 className="text-[14.5px] font-semibold text-text-primary">Retrospectiva Semanal</h2>
          <p className="text-[12.5px] text-text-secondary whitespace-pre-wrap leading-relaxed">{retroText}</p>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="p-5 rounded-2xl bg-surface border border-border/70 shadow-calm space-y-3.5">
          <h2 className="text-[15px] font-semibold text-text-primary">Metas 2027</h2>
          <div className="space-y-3">
            {goals2027.map((g) => (
              <div key={g.label} className="space-y-1">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-medium text-text-primary">{g.label}</span>
                  <span className="font-mono text-[11px] text-text-muted">{g.detail}</span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-secondary overflow-hidden">
                  <div className="h-full bg-medusa-primary rounded-full transition-all" style={{ width: `${Math.max(3, g.pct)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="p-5 rounded-2xl bg-surface border border-border/70 shadow-calm space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-text-primary">Consistência (28 dias)</h2>
            <span className="text-[11px] font-mono text-text-muted">{checkInDates.length} dia(s) ativo(s)</span>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {last28Days.map((d) => (
              <div
                key={d.iso}
                title={d.iso}
                className={`h-8 rounded-lg border flex items-center justify-center text-[10px] font-mono ${
                  d.active
                    ? 'bg-medusa-primary/35 border-medusa-primary text-text-primary font-semibold'
                    : 'bg-surface-secondary/50 border-border/50 text-text-muted'
                }`}
              >
                {d.iso.slice(8, 10)}
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
```


# BLOCO DE CÓDIGO: ANDROID_EXTENSAO

### `android-medusa/app/src/main/java/com/medusa/personalos/finance/BankNotificationParser.kt` (53 linhas)
```kt
package com.medusa.personalos.finance

data class DetectedBankPurchase(
    val bankName: String,
    val amount: Double,
    val merchant: String,
)

/**
 * Parser 100% local (roda no celular antes de qualquer envio) para compras/Pix
 * no Inter, Nubank e PicPay. Nunca extrai OTP/senhas e só dispara em compras reais.
 */
object BankNotificationParser {
    private val bankMap = mapOf(
        "com.nu.production" to "Nubank",
        "br.com.intermedium" to "Inter",
        "com.picpay" to "PicPay",
    )

    private val purchaseHints = Regex(
        pattern = "(compra|aprovada|cr[eé]dito|d[eé]bito|pix enviado|pagamento realizado|voc[eê] pagou|gastou|fatura|transfer[eê]ncia enviada)",
        option = RegexOption.IGNORE_CASE,
    )

    private val ignoreHints = Regex(
        pattern = "(recebeu um pix|pix recebido|dep[oó]sito|cashback|c[oó]digo|token|otp|senha|promo[çc][ãa]o|oferta|limite dispon[ií]vel)",
        option = RegexOption.IGNORE_CASE,
    )

    private val brlRegex = Regex("R\\$\\s*(\\d{1,3}(?:\\.\\d{3})*,\\d{2}|\\d+,\\d{2})")
    private val merchantRegex = Regex(
        pattern = "(?:em|para|no|na)\\s+([A-Za-z0-9À-ÿ][A-Za-z0-9À-ÿ\\s&.\\-]{1,36})",
        option = RegexOption.IGNORE_CASE,
    )

    fun parse(packageName: String, title: String, text: String): DetectedBankPurchase? {
        val bank = bankMap[packageName] ?: return null
        val full = "$title $text"
        if (ignoreHints.containsMatchIn(full)) return null
        if (!purchaseHints.containsMatchIn(full)) return null

        val match = brlRegex.find(full) ?: return null
        val rawNum = match.groupValues[1].replace(".", "").replace(",", ".")
        val amount = rawNum.toDoubleOrNull() ?: return null
        if (amount <= 0.0 || amount > 100000.0) return null

        val rawMerchant = merchantRegex.find(text)?.groupValues?.getOrNull(1)?.trim()
            ?: title.take(36).ifBlank { "Compra $bank" }
        val merchant = rawMerchant.replace(Regex("\\s+"), " ").trim().take(48)

        return DetectedBankPurchase(bankName = bank, amount = amount, merchant = merchant)
    }
}
```

### `android-medusa/app/src/main/java/com/medusa/personalos/usage/ScreenTimeGuardian.kt` (208 linhas)
```kt
package com.medusa.personalos.usage

import android.app.AppOpsManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.graphics.BitmapFactory
import android.os.Build
import android.os.Process
import androidx.core.app.NotificationCompat
import com.medusa.personalos.MainActivity
import com.medusa.personalos.R
import com.medusa.personalos.data.MedusaPrefs
import com.medusa.personalos.network.MedusaApiClient
import java.time.LocalDate
import java.time.ZoneId

data class TrackedAppUsage(
    val key: String,
    val label: String,
    val minutesToday: Int,
    val limitMinutes: Int,
)

/**
 * Guardião de Tempo de Tela (v1.5 · Entrega além do pedido!):
 * Usa apenas estatísticas oficiais do Android (UsageStatsManager) para medir minutos diários
 * em TikTok, Instagram e YouTube — sem nunca gravar a tela nem ler mensagens.
 * Quando um app bate o limite escolhido, envia um aviso pastel suave (que também vibra no relógio)
 * com botão de 1 toque para ativar o Modo Foco.
 */
object ScreenTimeGuardian {
    private const val CHANNEL_ID = "medusa_screen_time_v1"
    private const val PASTEL_BLUSH_ARGB = 0xFFF0A8B0.toInt()

    private val TRACKED_GROUPS = listOf(
        Triple("tiktok", "TikTok", setOf("com.zhiliaoapp.musically", "com.ss.android.ugc.trill")),
        Triple("instagram", "Instagram", setOf("com.instagram.android")),
        Triple("youtube", "YouTube", setOf("com.google.android.youtube")),
    )

    fun hasUsageAccess(context: Context): Boolean {
        return try {
            val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as? AppOpsManager ?: return false
            val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                appOps.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
            } else {
                @Suppress("DEPRECATION")
                appOps.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
            }
            mode == AppOpsManager.MODE_ALLOWED
        } catch (_: Exception) {
            false
        }
    }

    fun getTodaySocialUsage(context: Context): List<TrackedAppUsage> {
        val limit = MedusaPrefs.getSocialLimitMinutes(context)
        if (!hasUsageAccess(context)) {
            return TRACKED_GROUPS.map { (key, label, _) -> TrackedAppUsage(key, label, 0, limit) }
        }

        val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager
            ?: return TRACKED_GROUPS.map { (key, label, _) -> TrackedAppUsage(key, label, 0, limit) }

        val zone = ZoneId.systemDefault()
        val startMs = LocalDate.now(zone).atStartOfDay(zone).toInstant().toEpochMilli()
        val nowMs = System.currentTimeMillis()

        val allTrackedPackages = TRACKED_GROUPS.flatMap { it.third }.toSet()
        val foregroundStart = mutableMapOf<String, Long>()
        val totalMsByPkg = mutableMapOf<String, Long>()

        try {
            val events = usm.queryEvents(startMs, nowMs)
            val event = UsageEvents.Event()
            while (events.hasNextEvent()) {
                events.getNextEvent(event)
                val pkg = event.packageName ?: continue
                if (pkg !in allTrackedPackages) continue
                when (event.eventType) {
                    UsageEvents.Event.ACTIVITY_RESUMED -> {
                        foregroundStart[pkg] = event.timeStamp
                    }
                    UsageEvents.Event.ACTIVITY_PAUSED,
                    UsageEvents.Event.ACTIVITY_STOPPED -> {
                        val started = foregroundStart.remove(pkg)
                        if (started != null && event.timeStamp > started) {
                            totalMsByPkg[pkg] = (totalMsByPkg[pkg] ?: 0L) + (event.timeStamp - started)
                        }
                    }
                }
            }
            // Se algum app ainda estiver aberto agora, soma até o momento atual
            for ((pkg, started) in foregroundStart) {
                if (nowMs > started) {
                    totalMsByPkg[pkg] = (totalMsByPkg[pkg] ?: 0L) + (nowMs - started)
                }
            }
        } catch (_: Exception) {
            // Fallback seguro caso o fabricante restrinja eventos
        }

        return TRACKED_GROUPS.map { (key, label, pkgs) ->
            val ms = pkgs.sumOf { totalMsByPkg[it] ?: 0L }
            val mins = (ms / 60_000L).toInt().coerceAtLeast(0)
            TrackedAppUsage(key = key, label = label, minutesToday = mins, limitMinutes = limit)
        }
    }

    fun checkAndNotifyIfLimitReached(context: Context): List<TrackedAppUsage> {
        val list = getTodaySocialUsage(context)
        if (!hasUsageAccess(context)) return list
        val todayStr = LocalDate.now().toString()

        for (item in list) {
            if (item.minutesToday >= item.limitMinutes && !MedusaPrefs.wasSocialAlertSent(context, item.key, todayStr)) {
                MedusaPrefs.markSocialAlertSent(context, item.key, todayStr)
                showGentleLimitAlert(context, item)
            }
        }
        syncToCloud(context, list)
        return list
    }

    fun syncToCloud(context: Context, cachedList: List<TrackedAppUsage>? = null) {
        if (!hasUsageAccess(context)) return
        val list = cachedList ?: getTodaySocialUsage(context)
        val tiktok = list.find { it.key == "tiktok" }?.minutesToday ?: 0
        val insta = list.find { it.key == "instagram" }?.minutesToday ?: 0
        val yt = list.find { it.key == "youtube" }?.minutesToday ?: 0
        val limit = MedusaPrefs.getSocialLimitMinutes(context)
        val shieldOn = MedusaShieldAccessibilityService.isServiceEnabled(context) &&
            !MedusaPrefs.isShieldPausedToday(context, LocalDate.now().toString())
        MedusaApiClient.postScreenTime(
            context = context,
            usageDate = LocalDate.now().toString(),
            tiktokMinutes = tiktok,
            instagramMinutes = insta,
            youtubeMinutes = yt,
            limitMinutes = limit,
            shieldActive = shieldOn,
        )
    }

    private fun showGentleLimitAlert(context: Context, item: TrackedAppUsage) {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val ch = NotificationChannel(
                CHANNEL_ID,
                "Medusa · Guardião de Tela",
                NotificationManager.IMPORTANCE_HIGH,
            ).apply {
                description = "Lembretes gentis quando TikTok, Instagram ou YouTube atingem o limite diário"
            }
            nm.createNotificationChannel(ch)
        }

        val notifId = 8100 + item.key.hashCode().and(0xFF)

        val focusIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra("enable_focus_now", true)
        }
        val focusPi = PendingIntent.getActivity(
            context,
            notifId + 1,
            focusIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

        val largeIcon = try {
            BitmapFactory.decodeResource(context.resources, R.mipmap.ic_launcher)
        } catch (_: Exception) {
            null
        }

        val title = "Pausa no ${item.label} · ${item.minutesToday} min hoje"
        val body = "Você chegou no seu limite de ${item.limitMinutes} min no ${item.label}. Que tal respirar fundo ou ligar o Modo Foco?"

        val builder = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_medusa_notif)
            .setColor(PASTEL_BLUSH_ARGB)
            .setSubText("Guardião de Tela")
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(
                NotificationCompat.BigTextStyle()
                    .setBigContentTitle(title)
                    .bigText(body)
                    .setSummaryText("Medusa OS · Foco"),
            )
            .setContentIntent(focusPi)
            .addAction(0, "Ativar Modo Foco", focusPi)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)

        if (largeIcon != null) {
            builder.setLargeIcon(largeIcon)
        }

        nm.notify(notifId, builder.build())
    }
}
```

### `android-medusa/app/src/main/java/com/medusa/personalos/usage/DistractionShieldActivity.kt` (243 linhas)
```kt
package com.medusa.personalos.usage

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.medusa.personalos.audio.MedusaSoundFx
import com.medusa.personalos.data.MedusaPrefs
import kotlinx.coroutines.delay
import java.time.LocalDate

/**
 * Tela Pastel de Pausa Respiratória (10 segundos) + Pedágio Consciente (v1.6):
 * - Quebra o reflexo automático sem gerar bronca nem sensação de prisão.
 * - Depois de 10s libera: [Voltar pro meu foco] (principal menta) ou [Liberar mais 5 min] (até 2x/dia fora do Modo Foco).
 */
class DistractionShieldActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val appKey = intent?.getStringExtra(EXTRA_APP_KEY).orEmpty().ifBlank { "tiktok" }
        val appLabel = intent?.getStringExtra(EXTRA_APP_LABEL).orEmpty().ifBlank { "Redes" }
        val minutesToday = intent?.getIntExtra(EXTRA_MINUTES_TODAY, 0) ?: 0
        val limitMinutes = intent?.getIntExtra(EXTRA_LIMIT_MINUTES, 60) ?: 60
        val focusActive = intent?.getBooleanExtra(EXTRA_FOCUS_ACTIVE, false) == true
        val todayStr = LocalDate.now().toString()
        val usedPasses = MedusaPrefs.getShieldPassesUsedToday(this, todayStr)

        setContent {
            ShieldOverlayScreen(
                appLabel = appLabel,
                minutesToday = minutesToday,
                limitMinutes = limitMinutes,
                focusActive = focusActive,
                usedPasses = usedPasses,
                maxPasses = 2,
                onBackToFocus = {
                    MedusaSoundFx.playConfirm(this)
                    val home = Intent(Intent.ACTION_MAIN).apply {
                        addCategory(Intent.CATEGORY_HOME)
                        flags = Intent.FLAG_ACTIVITY_NEW_TASK
                    }
                    startActivity(home)
                    finish()
                },
                onGrantFiveMinutes = {
                    MedusaSoundFx.playTap(this)
                    MedusaPrefs.grantFiveMinutePass(this, appKey, todayStr)
                    finish()
                },
                onPauseShieldToday = {
                    MedusaPrefs.pauseShieldForToday(this, todayStr)
                    finish()
                },
            )
        }
    }

    companion object {
        const val EXTRA_APP_KEY = "app_key"
        const val EXTRA_APP_LABEL = "app_label"
        const val EXTRA_MINUTES_TODAY = "minutes_today"
        const val EXTRA_LIMIT_MINUTES = "limit_minutes"
        const val EXTRA_FOCUS_ACTIVE = "focus_active"
    }
}

@Composable
private fun ShieldOverlayScreen(
    appLabel: String,
    minutesToday: Int,
    limitMinutes: Int,
    focusActive: Boolean,
    usedPasses: Int,
    maxPasses: Int,
    onBackToFocus: () -> Unit,
    onGrantFiveMinutes: () -> Unit,
    onPauseShieldToday: () -> Unit,
) {
    var secondsLeft by remember { mutableIntStateOf(10) }
    LaunchedEffect(Unit) {
        while (secondsLeft > 0) {
            delay(1000L)
            secondsLeft -= 1
        }
    }

    val breathe = rememberInfiniteTransition(label = "breathe")
    val scale by breathe.animateFloat(
        initialValue = 0.88f,
        targetValue = 1.12f,
        animationSpec = infiniteRepeatable(tween(2400), RepeatMode.Reverse),
        label = "circleScale",
    )

    val bgBrush = Brush.verticalGradient(
        listOf(Color(0xFF0E1614), Color(0xFF151722), Color(0xFF1A1419)),
    )
    val mint = Color(0xFF94DFC8)
    val lavender = Color(0xFFC6B7F5)
    val blush = Color(0xFFF0A8B0)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(bgBrush)
            .padding(28.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Surface(
            color = lavender.copy(alpha = 0.14f),
            shape = CircleShape,
            border = BorderStroke(1.dp, lavender.copy(alpha = 0.35f)),
        ) {
            Text(
                text = if (focusActive) "Modo Foco ativo" else "Escudo Pastel · $appLabel",
                color = lavender,
                fontSize = 12.sp,
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp),
            )
        }

        Spacer(Modifier.height(28.dp))

        Box(
            contentAlignment = Alignment.Center,
            modifier = Modifier
                .size(144.dp)
                .scale(scale)
                .clip(CircleShape)
                .background(
                    Brush.radialGradient(
                        listOf(lavender.copy(alpha = 0.42f), mint.copy(alpha = 0.14f)),
                    ),
                ),
        ) {
            Text(
                text = if (secondsLeft > 0) "${secondsLeft}s" else "✓",
                color = Color(0xFFF0F6F3),
// ... [truncado em 180 de 243 linhas para leitura eficiente pelas IAs]
```

### `medusa-browser-extension/background.js` (98 linhas)
```js
const BASE_URL = 'https://medusa-livid-iota.vercel.app';

async function syncFocusState() {
  const { medusaToken } = await chrome.storage.local.get(['medusaToken']);
  if (!medusaToken) {
    await chrome.storage.local.set({ focusActive: false, focusState: 'unpaired' });
    return { ok: false, focusActive: false, focusState: 'unpaired' };
  }

  try {
    const res = await fetch(`${BASE_URL}/api/android/focus?mode=state`, {
      headers: { Authorization: `Bearer ${medusaToken}` },
      cache: 'no-store',
    });
    if (!res.ok) return { ok: false, focusActive: false, focusState: 'error' };
    const data = await res.json();
    const active = Boolean(data.active);
    const state = data.state || (active ? 'applied' : 'idle');
    await chrome.storage.local.set({
      focusActive: active,
      focusState: state,
      focusReason: data.reason || '',
      lastSyncAt: Date.now(),
    });
    chrome.action.setBadgeText({ text: active ? 'ON' : '' });
    chrome.action.setBadgeBackgroundColor({ color: '#94DFC8' });
    return { ok: true, focusActive: active, focusState: state, reason: data.reason || '' };
  } catch {
    return { ok: false, focusActive: false, focusState: 'offline' };
  }
}

async function toggleFocus(enable) {
  const { medusaToken } = await chrome.storage.local.get(['medusaToken']);
  if (!medusaToken) return { ok: false, error: 'Cole sua chave medusa_and_... primeiro.' };

  try {
    const res = await fetch(`${BASE_URL}/api/android/focus`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${medusaToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        command: enable ? 'enable_dnd' : 'disable_dnd',
        durationMinutes: 45,
        reason: enable ? 'Foco em tudo · Notebook Windows' : 'Foco encerrado · Notebook',
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Falha ao enviar comando.' };
    }
    await syncFocusState();
    return { ok: true, focusActive: enable };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create('medusa_focus_poll', { periodInMinutes: 0.5 });
  void syncFocusState();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'medusa_focus_poll') {
    void syncFocusState();
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'SYNC_NOW') {
    syncFocusState().then(sendResponse);
    return true;
  }
  if (msg?.type === 'TOGGLE_FOCUS') {
    toggleFocus(Boolean(msg.enable)).then(sendResponse);
    return true;
  }
  if (msg?.type === 'GET_TAB_SHIELD') {
    syncFocusState().then(async (state) => {
      const { passUntil = 0 } = await chrome.storage.local.get(['passUntil']);
      sendResponse({
        focusActive: Boolean(state.focusActive),
        reason: state.reason || '',
        passActive: Date.now() < passUntil,
      });
    });
    return true;
  }
  if (msg?.type === 'GRANT_PASS_5M') {
    const until = Date.now() + 5 * 60 * 1000;
    chrome.storage.local.set({ passUntil: until }).then(() => sendResponse({ ok: true, until }));
    return true;
  }
  return false;
});
```

### `medusa-browser-extension/shield-content.js` (124 linhas)
```js
(() => {
  const OVERLAY_ID = 'medusa-focus-shield-overlay';

  function getSiteLabel() {
    const host = location.hostname.toLowerCase();
    if (host.includes('tiktok')) return 'TikTok';
    if (host.includes('instagram')) return 'Instagram';
    if (host.includes('youtube')) return 'YouTube';
    return 'Redes';
  }

  function pauseAllVideos() {
    document.querySelectorAll('video').forEach((v) => {
      try {
        v.pause();
      } catch {}
    });
  }

  function removeShield() {
    const el = document.getElementById(OVERLAY_ID);
    if (el) el.remove();
  }

  function showShield(reason) {
    if (document.getElementById(OVERLAY_ID)) return;
    pauseAllVideos();

    const siteName = getSiteLabel();
    let seconds = 10;

    const root = document.createElement('div');
    root.id = OVERLAY_ID;
    Object.assign(root.style, {
      position: 'fixed',
      inset: '0',
      zIndex: '2147483647',
      background: 'linear-gradient(160deg, #0E1614 0%, #151722 55%, #1A1419 100%)',
      color: '#F0F6F3',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
      padding: '28px',
      textAlign: 'center',
    });

    root.innerHTML = `
      <div style="padding:6px 14px;border-radius:999px;background:rgba(198,183,245,0.16);border:1px solid rgba(198,183,245,0.4);color:#C6B7F5;font-size:12px;font-weight:600;margin-bottom:24px;">
        Medusa OS · Modo Foco ativo
      </div>
      <div id="medusa-shield-circle" style="width:128px;height:128px;border-radius:50%;background:radial-gradient(circle, rgba(198,183,245,0.45), rgba(148,223,200,0.14));display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:700;margin-bottom:24px;transition:transform 2s ease-in-out;">
        10s
      </div>
      <h1 id="medusa-shield-title" style="font-size:24px;font-weight:700;margin:0 0 10px 0;">
        Respire fundo por 10 segundos
      </h1>
      <p style="max-width:440px;font-size:14px;line-height:1.55;color:#A7B7B0;margin:0 0 28px 0;">
        ${reason ? `${reason}. ` : ''}Seu Modo Foco está ligado no Medusa. Você realmente quer abrir o ${siteName} agora?
      </p>
      <div style="display:flex;flex-direction:column;gap:10px;width:100%;max-width:320px;">
        <button id="medusa-btn-back" style="height:46px;border:none;border-radius:14px;background:#94DFC8;color:#101D19;font-size:14px;font-weight:700;cursor:pointer;">
          Voltar pro Medusa
        </button>
        <button id="medusa-btn-pass" style="display:none;height:40px;border:1px solid rgba(240,168,176,0.4);border-radius:12px;background:transparent;color:#F0A8B0;font-size:13px;font-weight:600;cursor:pointer;">
          Liberar por 5 minutos
        </button>
      </div>
    `;

    document.documentElement.appendChild(root);

    const circle = root.querySelector('#medusa-shield-circle');
    const title = root.querySelector('#medusa-shield-title');
    const btnBack = root.querySelector('#medusa-btn-back');
    const btnPass = root.querySelector('#medusa-btn-pass');

    btnBack?.addEventListener('click', () => {
      window.location.href = 'https://medusa-livid-iota.vercel.app';
    });

    btnPass?.addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'GRANT_PASS_5M' }, () => {
        removeShield();
      });
    });

    let grow = true;
    const interval = setInterval(() => {
      if (!document.getElementById(OVERLAY_ID)) {
        clearInterval(interval);
        return;
      }
      pauseAllVideos();
      if (circle) circle.style.transform = grow ? 'scale(1.1)' : 'scale(0.92)';
      grow = !grow;
      if (seconds > 0) {
        seconds -= 1;
        if (circle) circle.textContent = seconds > 0 ? `${seconds}s` : '✓';
        if (seconds === 0) {
          if (title) title.textContent = `O que você veio buscar no ${siteName}?`;
          if (btnPass) btnPass.style.display = 'block';
        }
      }
    }, 1000);
  }

  function evaluate() {
    try {
      chrome.runtime.sendMessage({ type: 'GET_TAB_SHIELD' }, (res) => {
        if (chrome.runtime.lastError || !res) return;
        if (res.focusActive && !res.passActive) {
          showShield(res.reason || '');
        } else {
          removeShield();
        }
      });
    } catch {}
  }

  evaluate();
  setInterval(evaluate, 15000);
})();
```


