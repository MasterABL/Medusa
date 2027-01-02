/* ============================================================================
 * Modelos determinísticos — Psicologia do Trabalho (U2–U6) & Transversais (U1–U4)
 * ============================================================================ */

export type HerzbergDiagnosis = {
  dissatisfaction: string;
  motivation: string;
  isHealthy: boolean;
};

export function evaluateHerzberg(hygiene: number, motivators: number): HerzbergDiagnosis {
  const dissatisfaction =
    hygiene < 40
      ? 'Alta Insatisfação'
      : hygiene < 70
        ? 'Insatisfação Moderada'
        : 'Sem Insatisfação (Neutro)';
  const motivation =
    motivators < 40
      ? 'Sem Motivação (só cumpre tabela)'
      : motivators < 75
        ? 'Motivação Moderada'
        : 'Alta Motivação Real!';
  return {
    dissatisfaction,
    motivation,
    isHealthy: hygiene >= 70 && motivators >= 75,
  };
}

export interface EquityResult {
  myRatio: number;
  peerRatio: number;
  status: 'sub' | 'equidade' | 'sobre';
  label: string;
}

export function evaluateAdamsEquity(
  myReward: number,
  myEffort: number,
  peerReward: number,
  peerEffort: number,
): EquityResult {
  const myRatio = Number((myReward / Math.max(1, myEffort)).toFixed(2));
  const peerRatio = Number((peerReward / Math.max(1, peerEffort)).toFixed(2));
  const diff = myRatio - peerRatio;
  if (diff < -0.15) {
    return {
      myRatio,
      peerRatio,
      status: 'sub',
      label: 'Iniquidade Negativa (tensão por injustiça)',
    };
  }
  if (diff > 0.15) {
    return {
      myRatio,
      peerRatio,
      status: 'sobre',
      label: 'Sobre-recompensa (desequilíbrio positivo)',
    };
  }
  return {
    myRatio,
    peerRatio,
    status: 'equidade',
    label: 'Equidade Percebida (justiça e engajamento)',
  };
}

export interface GridResult {
  code: string;
  title: string;
  desc: string;
}

export function evaluateLeadershipGrid(prodFocus: number, peopleFocus: number): GridResult {
  if (prodFocus <= 3 && peopleFocus <= 3) {
    return {
      code: '(1,1)',
      title: 'Empobrecido',
      desc: 'Esforço mínimo tanto para a meta quanto para a equipe. O líder apenas cumpre tabela.',
    };
  }
  if (prodFocus <= 3 && peopleFocus >= 7) {
    return {
      code: '(1,9)',
      title: 'Clube Campestre',
      desc: 'Clima super amigável e confortável, mas ritmo de entrega baixo e metas frouxas.',
    };
  }
  if (prodFocus >= 7 && peopleFocus <= 3) {
    return {
      code: '(9,1)',
      title: 'Autoridade-Obediência',
      desc: 'Foco extremo em metas e cobrança rígida; pessoas tratadas como peças — alto estresse e rotatividade.',
    };
  }
  if (prodFocus >= 7 && peopleFocus >= 7) {
    return {
      code: '(9,9)',
      title: 'Gestão em Equipe (Ideal)',
      desc: 'Alta produtividade combinada com confiança, respeito e engajamento genuíno da equipe.',
    };
  }
  return {
    code: '(5,5)',
    title: 'Meio-Termo',
    desc: 'Equilíbrio razoável: entrega o suficiente sem sobrecarregar, mas raramente alcança excelência.',
  };
}

export interface WorkStrainResult {
  strainPct: number;
  zone: 'prazer' | 'alarme' | 'burnout';
  title: string;
  desc: string;
}

export function evaluateWorkStrain(
  pressure: number,
  autonomy: number,
  recognition: number,
): WorkStrainResult {
  const raw = Math.round(pressure * 0.85 - autonomy * 0.35 - recognition * 0.25 + 24);
  const strainPct = Math.max(0, Math.min(100, raw));
  if (strainPct < 38) {
    return {
      strainPct,
      zone: 'prazer',
      title: 'Prazer no Trabalho (Equilíbrio)',
      desc: 'Autonomia e reconhecimento permitem ressignificar desafios em realização (Dejours).',
    };
  }
  if (strainPct < 70) {
    return {
      strainPct,
      zone: 'alarme',
      title: 'Fase de Alarme / Resistência',
      desc: 'Corpo em alerta contínuo. Sem ajustes de autonomia ou pausas, evolui para sofrimento patogênico.',
    };
  }
  return {
    strainPct,
    zone: 'burnout',
    title: 'Risco de Exaustão / Burnout',
    desc: 'Sofrimento patogênico (Dejours): esgotamento emocional, distanciamento e queda de saúde.',
  };
}

export interface IpmResult {
  deprivedCount: number;
  totalDimensions: number;
  ipmPct: number;
  isMultidimensionallyPoor: boolean;
}

/**
 * Índice de Pobreza Multidimensional (IPM — limiar didático >= 33% das dimensões privadas)
 */
export function evaluateIpm(deprivedFlags: boolean[]): IpmResult {
  const totalDimensions = Math.max(1, deprivedFlags.length);
  const deprivedCount = deprivedFlags.filter(Boolean).length;
  const ipmPct = Math.round((deprivedCount / totalDimensions) * 100);
  return {
    deprivedCount,
    totalDimensions,
    ipmPct,
    isMultidimensionallyPoor: ipmPct >= 33,
  };
}

export interface PreventionBalanceResult {
  protectionScore: number;
  level: 'alta' | 'moderada' | 'vulneravel';
  label: string;
}

export function evaluatePreventionBalance(
  protectiveFactors: number, // 0..100
  riskExposure: number, // 0..100
): PreventionBalanceResult {
  const protectionScore = Math.max(0, Math.min(100, Math.round(50 + (protectiveFactors - riskExposure) * 0.55)));
  if (protectionScore >= 65) {
    return {
      protectionScore,
      level: 'alta',
      label: 'Ambiente Protetor (Prevenção & Rede de Apoio fortes)',
    };
  }
  if (protectionScore >= 40) {
    return {
      protectionScore,
      level: 'moderada',
      label: 'Atenção Preventiva (Reforçar informação e acolhimento)',
    };
  }
  return {
    protectionScore,
    level: 'vulneravel',
    label: 'Alta Vulnerabilidade (Priorizar rede CAPS-AD / SUS e redução de estigma)',
  };
}
