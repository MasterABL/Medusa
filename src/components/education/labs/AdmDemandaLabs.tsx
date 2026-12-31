'use client';

import React from 'react';
import {
  DemU1CmvGiroLab,
  DemU2CustosLecLab,
  DemU3PrevisaoLab,
  DemU4PontoPedidoLab,
  DemU6PepsUepsLab,
} from './DemandaLabsV2';
import { InteractiveInventoryLab } from '../InteractiveInventoryLab';

export function AdmDemandaUnitLab({ moduleId }: { moduleId?: string | null }) {
  switch (moduleId) {
    case 'dem-mod-1':
      return <DemU1CmvGiroLab />;
    case 'dem-mod-2':
      return <DemU2CustosLecLab />;
    case 'dem-mod-3':
      return <DemU3PrevisaoLab />;
    case 'dem-mod-4':
      return <DemU4PontoPedidoLab />;
    case 'dem-mod-5':
      // Preservado para integração limpa com o piloto 3D da PR #81 (sem conflito!)
      return <InteractiveInventoryLab />;
    case 'dem-mod-6':
      return <DemU6PepsUepsLab />;
    default:
      return <DemU1CmvGiroLab />;
  }
}
