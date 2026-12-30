'use client';

import React from 'react';
import { FinU1PartidasLab, FinU2BalancoDreLab, FinU3DraDfcLab } from './FinancasHojeLabs';
import {
  FinU4DmplDvaLab,
  FinU5DoarCclLab,
  FinU6GovernancaAuditoriaLab,
} from './FinancasU456Labs';

export function AdmFinancasUnitLab({ moduleId }: { moduleId?: string | null }) {
  switch (moduleId) {
    case 'fin-mod-1':
      return <FinU1PartidasLab />;
    case 'fin-mod-2':
      return <FinU2BalancoDreLab />;
    case 'fin-mod-3':
      return <FinU3DraDfcLab />;
    case 'fin-mod-4':
      return <FinU4DmplDvaLab />;
    case 'fin-mod-5':
      return <FinU5DoarCclLab />;
    case 'fin-mod-6':
      return <FinU6GovernancaAuditoriaLab />;
    default:
      return <FinU1PartidasLab />;
  }
}
