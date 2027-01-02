'use client';

import React from 'react';
import {
  TransvU1DireitosHumanosLab,
  TransvU2CulturaAfroLab,
  TransvU3SustentabilidadeLab,
  TransvU4PrevencaoLab,
} from './labs/TransversaisLabsV2';

export function InteractiveTransversaisLab({ moduleId }: { moduleId?: string | null }) {
  switch (moduleId) {
    case 'transv-mod-1':
      return <TransvU1DireitosHumanosLab />;
    case 'transv-mod-2':
      return <TransvU2CulturaAfroLab />;
    case 'transv-mod-3':
      return <TransvU3SustentabilidadeLab />;
    case 'transv-mod-4':
      return <TransvU4PrevencaoLab />;
    default:
      return <TransvU1DireitosHumanosLab />;
  }
}
