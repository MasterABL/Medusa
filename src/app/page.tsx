'use client';

import React from 'react';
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

  // Fallback seguro direto para Hoje (eliminado código morto de protótipo Shell V2 Foundation)
  return <HojeContainer />;
}
