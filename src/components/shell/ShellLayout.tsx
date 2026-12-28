'use client';

import React from 'react';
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
  const { geometry } = useShell();

  if (pathname === '/login') return <>{children}</>;
  if (pathname === '/dev/motion') {
    return <LazyMotion features={loadMotionFeatures}><MotionConfig reducedMotion="user"><div className="medusa-motion" style={motionVariables}>{children}</div></MotionConfig></LazyMotion>;
  }

  return (
    <LazyMotion features={loadMotionFeatures}>
    <MotionConfig reducedMotion="user">
    <CockpitProvider>
    <div style={motionVariables} className="medusa-motion min-h-screen bg-background text-text-primary flex flex-col transition-colors duration-300 overflow-x-clip">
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
        <div className="w-full flex-1 flex flex-col pt-14 pb-[calc(70px+env(safe-area-inset-bottom))] md:pb-0">
          {/* Mobile Island Estrutural (Ativo exclusivamente em viewport mobile < md) */}
          <div className="w-full flex md:hidden justify-center min-h-[58px] pt-2.5 pb-1 px-4 z-20" id="mobile-island-wrapper">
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
