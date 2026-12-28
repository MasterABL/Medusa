'use client';

import { StageBoundary } from '@/components/shell/StageBoundary';
import React from 'react';
import dynamic from 'next/dynamic';
import { domainTides } from '@/lib/medusaMotion';
import { useShell } from '@/context/ShellContext';
import { HojeContainer } from '@/components/hoje/HojeContainer';

function TabLoadingSkeleton() {
  return (
    <div role="status" aria-label="Abrindo guia" className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 pt-8 pb-20 animate-pulse space-y-4">
      <div className="h-8 w-44 rounded-xl bg-surface-secondary/70" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="h-36 rounded-2xl bg-surface-secondary/60" />
        <div className="h-36 rounded-2xl bg-surface-secondary/60" />
      </div>
    </div>
  );
}

const AgendaContainer = dynamic(
  () => import('@/components/agenda/AgendaContainer').then((m) => m.AgendaContainer),
  { loading: TabLoadingSkeleton },
);
const EducationContainer = dynamic(
  () => import('@/components/education/EducationContainer').then((m) => m.EducationContainer),
  { loading: TabLoadingSkeleton },
);
const FinanceContainer = dynamic(
  () => import('@/components/financas/FinanceContainer').then((m) => m.FinanceContainer),
  { loading: TabLoadingSkeleton },
);
const BodyContainer = dynamic(
  () => import('@/components/corpo/BodyContainer').then((m) => m.BodyContainer),
  { loading: TabLoadingSkeleton },
);
const GuardianContainer = dynamic(
  () => import('@/components/guardian/GuardianContainer').then((m) => m.GuardianContainer),
  { loading: TabLoadingSkeleton },
);
const SpiritualContainer = dynamic(
  () => import('@/components/espiritual/SpiritualContainer').then((m) => m.SpiritualContainer),
  { loading: TabLoadingSkeleton },
);
const EmailContainer = dynamic(
  () => import('@/components/email/EmailContainer').then((m) => m.EmailContainer),
  { loading: TabLoadingSkeleton },
);
const ProgressContainer = dynamic(
  () => import('@/components/progresso/ProgressContainer').then((m) => m.ProgressContainer),
  { loading: TabLoadingSkeleton },
);

export default function HomePage() {
  const { activeRoute } = useShell();

  const renderActiveStage = () => {
    switch (activeRoute) {
      case 'agenda':
        return <AgendaContainer />;
      case 'educacao':
        return <EducationContainer />;
      case 'hoje':
        return <HojeContainer />;
      case 'financas':
        return <FinanceContainer />;
      case 'corpo':
        return <BodyContainer />;
      case 'guardian':
        return <GuardianContainer />;
      case 'espiritual':
        return <SpiritualContainer />;
      case 'email':
        return <EmailContainer />;
      case 'progresso':
        return <ProgressContainer />;
      default:
        return <HojeContainer />;
    }
  };

  return (
    <div data-domain={activeRoute} data-tide={domainTides[activeRoute]} key={activeRoute} className="motion-stage w-full flex-1 flex flex-col min-w-0">
      <StageBoundary>{renderActiveStage()}</StageBoundary>
    </div>
  );
}
