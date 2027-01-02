'use client';

import React from 'react';
import { useSystemReducedMotion } from '@/lib/useSystemReducedMotion';
import { m } from 'framer-motion';
import { domainTides, motionSpring } from '@/lib/medusaMotion';
import { useShell } from '@/context/ShellContext';
import { AnimatedIcon, IconSemanticType } from '@/components/ui/AnimatedIcon';
import { playFeedback } from '@/lib/audioFeedback';
import { useAgenda } from '@/context/AgendaContext';
import { withoutAgendaExamples } from '@/lib/agendaExamples';
import { useDemoMode } from '@/lib/dataMode';
import { usePersonalOS } from '@/context/PersonalOSContext';
import { expandRecurringItems } from '@/components/agenda/agendaHelpers';

export function Sidebar() {
  const reduced = useSystemReducedMotion();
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
  const drawerRef = React.useRef<HTMLDialogElement>(null);

  React.useEffect(() => {
    const drawer = drawerRef.current;
    if (!drawer) return;
    if (isDrawerActive && !drawer.open) drawer.showModal();
    if (!isDrawerActive && drawer.open) drawer.close();
    if (isDrawerOpen && !isDrawerActive) closeDrawer();
    return () => { if (drawer.open) drawer.close(); };
  }, [isDrawerActive, isDrawerOpen, closeDrawer]);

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
        className={`flex flex-col justify-between h-full pt-5 pb-5 panel-transition ${isDrawerContext ? 'overflow-y-auto' : 'overflow-hidden'}`}
      >
        <div className={`flex flex-col gap-5 ${isDrawerContext ? 'shrink-0' : 'overflow-hidden'}`}>
          {/* Header da Sidebar */}
          <div className="flex items-center justify-between px-3 h-8 overflow-hidden">
            <div className="flex items-center gap-2 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/icon-192.png"
                alt="Medusa"
                className="w-7 h-7 rounded-lg flex-shrink-0 mx-0.5 object-cover"
              />
              <div className={`sidebar-label-collapse flex items-center overflow-hidden whitespace-nowrap ${showLabels ? 'sidebar-label-in max-w-[140px]' : 'sidebar-label-out max-w-0 pointer-events-none'}`}>
                <span className="font-bold text-[17px] tracking-tight text-text-primary">
                  Medusa
                </span>
              </div>
            </div>

            <div className={`sidebar-label-collapse flex items-center gap-1 overflow-hidden ${showLabels ? 'sidebar-label-in max-w-[140px]' : 'sidebar-label-out max-w-0 pointer-events-none'}`}>
              {!isDrawerContext && showLabels && (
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
                  id={`${isDrawerContext ? 'drawer-' : ''}nav-item-${item.route}`}
                  type="button"
                  onClick={() => {
                    playFeedback('navigation');
                    setActiveRoute(item.route);
                    if (isDrawerContext) closeDrawer();
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  data-tide={domainTides[item.route]}
                  className={`motion-nav-item nav-link btn-interactive group relative flex items-center rounded-lg focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none text-left transition-all duration-280 ${
                    showLabels ? 'px-3 py-2 w-full gap-0' : 'justify-center w-11 h-10 mx-auto gap-0'
                  } ${
                    isActive
                      ? 'text-text-primary font-medium'
                      : 'text-text-secondary hover:text-text-primary hover:bg-surface'
                  }`}
                  title={item.label}
                >
                  {isActive && (
                    <m.span aria-hidden="true" layoutId={reduced ? undefined : `sidebar-selection-${isDrawerContext ? 'drawer' : 'rail'}`} transition={motionSpring.precise} className="motion-selection" />
                  )}
                  <AnimatedIcon
                    name={item.icon}
                    state={isActive ? 'active' : 'idle'}
                    size={19}
                    className={`flex-shrink-0 ${
                      isActive ? 'text-[#2E7D6A] dark:text-[#94DFC8]' : 'text-text-muted'
                    }`}
                  />

                  <div
                    className={`sidebar-label-collapse flex items-center flex-1 overflow-hidden whitespace-nowrap ${
                      showLabels ? 'sidebar-label-in max-w-[170px] ml-3' : 'sidebar-label-out max-w-0 ml-0 pointer-events-none'
                    }`}
                  >
                    <span className="text-[14px] truncate">{item.label}</span>
                    {item.dot && isActive && (
                      <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#2E7D6A] dark:bg-[#94DFC8] flex-shrink-0" />
                    )}
                    {item.accentDot && (
                      <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#9E6F32] dark:bg-[#F2CFA0] flex-shrink-0" />
                    )}
                    {item.badge && !item.badgePill && (
                      <span className="ml-auto text-[11px] text-text-muted tabular-nums">
                        {item.badge}
                      </span>
                    )}
                    {item.badge && item.badgePill && (
                      <span className="ml-auto font-semibold text-[11px] px-2 py-0.5 rounded-full bg-[#F2CFA0]/30 dark:bg-[#F2CFA0]/18 text-[#9E6F32] dark:text-[#F2CFA0] border border-[#F2CFA0]/45 tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}

            <div className="h-px bg-border my-1 mx-1" />

            {/* Quick Command Navigation Item */}
            <button
              type="button"
              id={isDrawerContext ? 'drawer-btn-search-nav' : 'btn-search-nav'}
              onClick={() => {
                openCommand();
                if (isDrawerContext) closeDrawer();
              }}
              className={`btn-interactive flex items-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface w-full text-left focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none transition-all duration-280 ${
                showLabels ? 'px-3 py-2 gap-0' : 'justify-center w-11 h-10 mx-auto gap-0'
              }`}
              title="Comandos / Busca (⌘K)"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[19px] text-text-muted flex-shrink-0">
                search
              </span>
              <div
                className={`sidebar-label-collapse flex items-center gap-2 flex-1 overflow-hidden whitespace-nowrap ${
                  showLabels ? 'sidebar-label-in max-w-[175px] ml-3 pr-1' : 'sidebar-label-out max-w-0 ml-0 pointer-events-none'
                }`}
              >
                <span className="text-[13.5px] truncate">Comandos / Busca</span>
                <span className="ml-auto font-mono text-[10px] text-text-muted bg-surface px-1.5 py-0.5 rounded border border-border shrink-0">
                  ⌘K
                </span>
              </div>
            </button>
          </nav>
        </div>

      </div>
    );
  };

  return (
    <>
      {/* ==================== 1. SIDEBAR ESTRUTURAL PERMANENTE (AMPLO / COMPACTO / FOCO) ==================== */}
      {/* Preservação estrita do mesmo nó estrutural (zero remounts) com gaveta física */}
      {!isMobile && (
        <aside
          id="main-sidebar"
          aria-label="Navegação Principal"
          aria-hidden={isFocus}
          style={{
            width: `${geometry.sidebarWidth}px`,
            pointerEvents: isFocus ? 'none' : 'auto',
          }}
          className={`fixed left-0 top-0 h-full bg-surface-secondary z-40 panel-transition shadow-calm overflow-hidden ${
            geometry.sidebarWidth === 0
              ? 'border-r-0 border-transparent'
              : 'border-r border-border/70 dark:border-border/50'
          }`}
        >
          {!isFocus && renderNavContent(false)}
        </aside>
      )}

      {/* ==================== 2. DRAWER TEMPORÁRIO (MODO FOCO OU MOBILE/TABLET) ==================== */}
      {/* O Drawer é estritamente temporário e separado da Sidebar permanente */}
      <dialog
        id="focus-drawer"
        ref={drawerRef}
        aria-label="Navegação em Drawer Temporário"
        onCancel={(event) => { event.preventDefault(); closeDrawer(); }}
        onClick={(event) => { if (event.target === event.currentTarget) closeDrawer(); }}
        className="fixed left-0 top-0 m-0 h-full max-h-none w-[260px] max-w-[85vw] p-0 bg-surface-secondary border-0 border-r border-border shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
      >
        {renderNavContent(true)}
      </dialog>
    </>
  );
}
