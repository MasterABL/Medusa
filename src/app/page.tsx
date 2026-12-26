'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { useShell } from '@/context/ShellContext';
import { HojeContainer } from '@/components/hoje/HojeContainer';

function TabLoadingSkeleton() {
  return (
    <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 pt-8 pb-20 animate-pulse space-y-4">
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

  if (activeRoute === 'agenda') return <AgendaContainer />;
  if (activeRoute === 'educacao') return <EducationContainer />;
  if (activeRoute === 'hoje') return <HojeContainer />;
  if (activeRoute === 'financas') return <FinanceContainer />;
  if (activeRoute === 'corpo') return <BodyContainer />;
  if (activeRoute === 'guardian') return <GuardianContainer />;
  if (activeRoute === 'espiritual') return <SpiritualContainer />;
  if (activeRoute === 'email') return <EmailContainer />;
  if (activeRoute === 'progresso') return <ProgressContainer />;

  return <HojeContainer />;
}
