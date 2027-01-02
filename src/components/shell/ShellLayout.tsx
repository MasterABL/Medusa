'use client';

import React, { type CSSProperties } from 'react';
import { useSystemReducedMotion } from '@/lib/useSystemReducedMotion';
import { LazyMotion, MotionConfig } from 'framer-motion';
import { motionVariables } from '@/lib/medusaMotion';
import { usePathname } from 'next/navigation';
import { useShell } from '@/context/ShellContext';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { ContextPanel } from './ContextPanel';
import { CommandModal } from './CommandModal';
import { CockpitProvider } from '@/components/hoje/CockpitProvider';
import { MobileDock } from './MobileDock';
import { MobileIsland } from './MobileIsland';
import { GuiaMascotCompanion } from '@/components/conselho/GuiaMascotCompanion';

const loadMotionFeatures = () => import('@/components/motion/motionFeatures').then((module) => module.default);

export function ShellLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { geometry, breakpoint } = useShell();
  const reduced = useSystemReducedMotion();
  const shellStyle = {
    ...motionVariables,
    '--shell-left': geometry.contentPaddingLeft,
    '--shell-right': geometry.contentPaddingRight,
    '--shell-tablet-right': breakpoint === 'tablet' ? geometry.contentPaddingRight : '0px',
  } as CSSProperties;

  if (pathname === '/login') return <>{children}</>;
  if (pathname === '/dev/motion') {
    return <LazyMotion features={loadMotionFeatures}><MotionConfig reducedMotion={reduced ? "always" : "never"}><div className="medusa-motion" style={motionVariables}>{children}</div></MotionConfig></LazyMotion>;
  }

  return (
    <LazyMotion features={loadMotionFeatures}>
    <MotionConfig reducedMotion={reduced ? "always" : "never"}>
    <CockpitProvider>
    <div style={shellStyle} data-shell-breakpoint={breakpoint} data-identity="orbita" className="medusa-motion orbita-experience min-h-screen bg-background text-text-primary flex flex-col transition-colors duration-300 overflow-x-clip">
      <button
        type="button"
        className="orbita-skip-content"
        onClick={() => document.getElementById('conteudo-medusa')?.focus()}
      >
        Ir para o conteúdo
      </button>
      {/* 1. Sidebar Estrutural e Drawer */}
      <Sidebar />

      {/* 2. Main Shell Area (Fluida e Centralizada entre os Painéis) */}
      <div
        id="content-layout"
        className="motion-shell-content min-h-screen flex flex-col panel-transition"
      >
        {/* Header com 3-Zone Grid [1fr auto 1fr] */}
        <Header />

        {/* Conteúdo Principal do Shell */}
        <div id="conteudo-medusa" tabIndex={-1} className="w-full min-w-0 flex-1 flex flex-col pt-14 pb-[calc(70px+env(safe-area-inset-bottom))] md:pb-0">
          {/* Mobile Island Estrutural (Ativo exclusivamente em viewport mobile < md) */}
          <div className="w-full flex md:hidden justify-center min-h-[58px] pt-2.5 pb-1 px-4 z-[26]" id="mobile-island-wrapper">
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
      <MobileDock />
    </div>
    </CockpitProvider>
    </MotionConfig>
    </LazyMotion>
  );
}
