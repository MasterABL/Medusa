'use client';

import React from 'react';
import { PsicU1EvolucaoLab } from './PsicU1EvolucaoLab';
import {
  PsicU2CicloMotivacionalLab,
  PsicU3TeoriasMotivacaoLab,
  PsicU4LiderancaGridLab,
  PsicU5PsicodinamicaLab,
  PsicU6CulturaIcebergLab,
} from './PsicologiaLabsV2';

export function AdmPsicologiaUnitLab({ moduleId }: { moduleId?: string | null }) {
  switch (moduleId) {
    case 'psic-mod-1':
      return <PsicU1EvolucaoLab />;
    case 'psic-mod-2':
      return <PsicU2CicloMotivacionalLab />;
    case 'psic-mod-3':
      return <PsicU3TeoriasMotivacaoLab />;
    case 'psic-mod-4':
      return <PsicU4LiderancaGridLab />;
    case 'psic-mod-5':
      return <PsicU5PsicodinamicaLab />;
    case 'psic-mod-6':
      return <PsicU6CulturaIcebergLab />;
    default:
      return <PsicU1EvolucaoLab />;
  }
}
