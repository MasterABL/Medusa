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

  const toolsRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef<HTMLDivElement>(null);

  useClickOutside(modeRef, () => setModeDropdownOpen(false));
  useClickOutside(themeRef, () => setThemeDropdownOpen(false));
  useClickOutside(toolsRef, () => {
    setToolsExpanded(false);
    setModeDropdownOpen(false);
    setThemeDropdownOpen(false);
  }, toolsExpanded);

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
      <div className="relative w-full h-full px-4 sm:px-6 flex items-center justify-between gap-3">
        {/* ================= ZONA 1 (ESQUERDA): Breadcrumb & Drawer ================= */}
        <div className="flex items-center gap-2.5 overflow-hidden min-w-0 z-10">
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

        {/* ================= ZONA 2 (CENTRAL): DYNAMIC ISLAND MATHEMATICALLY CENTERED ================= */}
        <div className="hidden md:flex items-center justify-center absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-auto">
          <DynamicIsland />
        </div>

        {/* ================= ZONA 3 (DIREITA): Limpa com barra recolhível ================= */}
        <div className="flex items-center gap-1.5 shrink-0 z-10">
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
                          <div>
                            <span className="block">{opt.title}</span>
                            <span className="text-[10px] text-text-muted">{opt.sub}</span>
                          </div>
                          {mode === opt.id && (
                            <span className="material-symbols-outlined text-[14px] text-medusa-primary">check</span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Tema Claro / Escuro */}
                <div className="relative flex-shrink-0" ref={themeRef}>
                  <button
                    type="button"
                    id="btn-theme-dropdown"
                    onClick={() => setThemeDropdownOpen((prev) => !prev)}
                    aria-expanded={themeDropdownOpen}
                    aria-haspopup="true"
                    title={`Tema: ${getThemeLabel(theme)}`}
                    className="btn-interactive w-7 h-7 rounded-full bg-surface border border-border/60 text-text-primary hover:border-medusa-primary/40 flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-[15px] text-[#2c6956] dark:text-medusa-primary" id="theme-active-icon">
                      {getThemeIcon(theme)}
                    </span>
                  </button>

                  {themeDropdownOpen && (
                    <div className="absolute right-0 top-full mt-2 w-44 bg-surface/95 backdrop-blur-md border border-border/70 rounded-2xl shadow-calm p-1.5 flex flex-col gap-0.5 z-50 text-[12px]">
                      <button
                        type="button"
                        data-theme="light"
                        onClick={() => {
                          setTheme('light');
                          setThemeDropdownOpen(false);
                        }}
                        className={`flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg text-left transition-colors ${
                          theme === 'light' ? 'bg-surface-secondary text-text-primary font-medium' : 'hover:bg-surface-secondary text-text-secondary'
                        }`}
                      >
                        <span>Claro</span>
                        {theme === 'light' && <span className="material-symbols-outlined text-[14px] text-medusa-primary">check</span>}
                      </button>
                      <button
                        type="button"
                        data-theme="dark"
                        onClick={() => {
                          setTheme('dark');
                          setThemeDropdownOpen(false);
                        }}
                        className={`flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg text-left transition-colors ${
                          theme === 'dark' ? 'bg-surface-secondary text-text-primary font-medium' : 'hover:bg-surface-secondary text-text-secondary'
                        }`}
                      >
                        <span>Escuro</span>
                        {theme === 'dark' && <span className="material-symbols-outlined text-[14px] text-medusa-primary">check</span>}
                      </button>
                    </div>
                  )}
                </div>

                <div className="hidden sm:flex items-center gap-1">
                  <SpotifyMusicWidget />
                  <AudioSettingsWidget />
                </div>

                {/* Configurações / Conexões */}
                <button
                  type="button"
                  id="btn-connections-settings"
                  onClick={() => {
                    setToolsExpanded(false);
                    setSettingsOpen(true);
                  }}
                  title="Configurações & Conexões"
                  aria-label="Configurações e Conexões"
                  className="btn-interactive w-7 h-7 rounded-full bg-surface border border-border/60 text-text-secondary hover:text-text-primary flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[15px]">settings</span>
                </button>
              </div>
            )}

            <button
              type="button"
              id="btn-expand-header-tools"
              onClick={() => setToolsExpanded((v) => !v)}
              aria-expanded={toolsExpanded}
              title={toolsExpanded ? 'Recolher controles' : 'Tema, som e ajustes'}
              className={`btn-interactive w-7 h-7 sm:w-8 sm:h-8 rounded-full border text-text-secondary hover:text-text-primary shadow-subtle flex items-center justify-center flex-shrink-0 transition-colors ${
                toolsExpanded
                  ? 'bg-medusa-primary/15 border-medusa-primary/50 text-text-primary'
                  : 'bg-surface/80 border-border/60 hover:border-medusa-primary/40'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">
                {toolsExpanded ? 'close' : 'tune'}
              </span>
            </button>
          </div>

          {/* Toggle Context Panel */}
          <button
            type="button"
            id="toggle-context-panel"
            onClick={toggleContext}
            title="Alternar Painel Lateral"
            aria-label="Alternar Painel de Contexto"
            className="btn-interactive w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-surface/80 border border-border/60 text-text-secondary hover:text-text-primary flex items-center justify-center shadow-subtle focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none flex-shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]">dock_to_left</span>
          </button>

          {/* Avatar */}
          <div className="w-7 h-7 rounded-full bg-surface-secondary border border-border/60 flex items-center justify-center text-[#1C2420] dark:text-[#E5EDE8] font-medium text-[10px] select-none flex-shrink-0 shadow-subtle">
            AM
          </div>
        </div>
      </div>
      <ConnectionsSettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </header>
  );
}
