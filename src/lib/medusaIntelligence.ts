'use client';

/**
 * Motor de Inteligência Real do Medusa
 * Cruza os dados reais do Abimael (Finanças, Corpo, Educação, Espiritual, Clima e Agenda)
 * para gerar ações concretas e recomendações acionáveis — nunca apenas exibir números parados.
 */

export interface RealActionInsight {
  id: string;
  domain: 'financas' | 'corpo' | 'educacao' | 'espiritual';
  agentId: 'gpt' | 'zapia' | 'gemini' | 'antigravity';
  title: string;
  reason: string;
  actionLabel: string;
  route: string;
  priority: 'alta' | 'media';
}

export const REAL_PROFILE = {
  pesoKg: 57,
  alturaM: 1.67,
  metaAguaMl: 2000,
  acorda: '06:20',
  metaDormir: '22:30',
  saldoAtual: 282.76,
  dividaPai: 292.0,
  oculosMin: 600,
  oculosMax: 800,
  faturasPorMes: {
    jan: 1607.66, // PicPay 309 + Nubank 547.86 + Inter 750.80
    fev: 1042.72, // PicPay 309 + Nubank 332.67 + Inter 401.05
    mar: 748.99,  // PicPay 309 + Nubank 133.65 + Inter 306.34
    abr: 345.80,  // PicPay 309 + Nubank 36.80
    mai: 36.80,   // Nubank 36.80
  },
  fixosEssenciais: 490, // Faculdade 270 (dia 10) + Aluguel 150 (dia 30) + Internet 70 (dia 15)
  assinaturas: 100,
  smartFit: 150,
  faculdadeUnlockDate: '10/01',
};

export function getSmartActionsForNow(opts: {
  aguaMl: number;
  rainProb?: number;
  hour?: number;
  smartFitCancelled?: boolean;
}): RealActionInsight[] {
  const actions: RealActionInsight[] = [];
  const hour = opts.hour ?? new Date().getHours();

  // 1. Finanças: pressão real de Janeiro vs desafogo em Abril/Maio
  if (!opts.smartFitCancelled) {
    actions.push({
      id: 'act-smartfit',
      domain: 'financas',
      agentId: 'gpt',
      title: 'Cortar Smart Fit libera R$ 150/mês imediatamente',
      reason:
        'Suas faturas de Janeiro somam R$ 1.607,66 (+ R$ 590 de fixos). Cancelar a academia hoje reduz o aperto de janeiro e abre espaço para os óculos (R$ 600–800).',
      actionLabel: 'Ver plano em Finanças',
      route: 'financas',
      priority: 'alta',
    });
  }

  // 2. Corpo: hidratação calculada pelos 57 kg (2.000 ml) + sono
  if (opts.aguaMl < REAL_PROFILE.metaAguaMl) {
    const falta = REAL_PROFILE.metaAguaMl - opts.aguaMl;
    actions.push({
      id: 'act-agua',
      domain: 'corpo',
      agentId: 'zapia',
      title: `Faltam ${falta} ml para sua meta de 2.000 ml (57 kg)`,
      reason:
        hour >= 21
          ? 'Já passa das 21h: beba só um copo leve e desacelere as telas para dormir mais cedo (acorda 06:20).'
          : 'Distribuir copos de 250 ml até a noite evita desidratação e melhora sua disposição.',
      actionLabel: 'Registrar no Corpo',
      route: 'corpo',
      priority: hour >= 20 ? 'alta' : 'media',
    });
  }

  // 3. Clima Jundiaí impactando deslocamento real
  if ((opts.rainProb ?? 0) >= 70) {
    actions.push({
      id: 'act-clima',
      domain: 'corpo',
      agentId: 'zapia',
      title: `Chuva alta em Jundiaí (${opts.rainProb}%): proteja o trajeto`,
      reason: 'Leve guarda-chuva para a saída das 07:05 e no deslocamento direto da TOPPAN.',
      actionLabel: 'Ver Agenda',
      route: 'agenda',
      priority: 'alta',
    });
  }

  // 4. Educação: janela 10h–15h nas férias + desbloqueio ADM em 10/01
  actions.push({
    id: 'act-edu',
    domain: 'educacao',
    agentId: 'gemini',
    title: 'ADM 3º sem libera em 10/01 · Agora foque em Power Query, ENEM e Inglês A2→B2',
    reason:
      'Como as matérias novas só abrem ao pagar os R$ 270 em 10/01, aproveite a janela 10h–15h das férias para avançar no projeto prático e nos tópicos que mais caem.',
    actionLabel: 'Abrir Educação',
    route: 'educacao',
    priority: 'media',
  });

  // 5. Espiritual: 15 min em Apocalipse
  actions.push({
    id: 'act-esp',
    domain: 'espiritual',
    agentId: 'antigravity',
    title: '15 min de estudo diário em Apocalipse prontos',
    reason: 'Versículo do dia com contexto histórico e explicação prática esperando por você.',
    actionLabel: 'Iniciar 15 min',
    route: 'espiritual',
    priority: 'media',
  });

  return actions;
}

export function getFinanceStrategyAdvice(): {
  janTotalOutflow: number;
  cardsDropMai: number;
  glassesBestMonth: string;
  steps: string[];
} {
  const janTotalOutflow =
    REAL_PROFILE.faturasPorMes.jan + REAL_PROFILE.fixosEssenciais + REAL_PROFILE.assinaturas;
  return {
    janTotalOutflow,
    cardsDropMai: REAL_PROFILE.faturasPorMes.mai,
    glassesBestMonth: 'Abril/Maio (ou parcelar sem juros só após fevereiro se for urgente)',
    steps: [
      '1) Dia 30/12 (quando cair o salário): quitar PicPay (R$ 309,00) + separar Aluguel (R$ 150,00).',
      '2) Amanhã 21/12: cancelar Smart Fit (R$ 150,00) e revisar quais assinaturas (R$ 100) podem ser pausadas.',
      '3) Dia 10/01: pagar Faculdade (R$ 270,00) para liberar as matérias do 3º semestre de ADM.',
      '4) Janeiro é o mês mais apertado (R$ 1.607,66 em cartões): evite qualquer nova parcela. Em Abril os cartões caem para R$ 345,80 e em Maio para R$ 36,80.',
      '5) Com a sobra de Março–Maio, quitar os R$ 292,00 do seu pai e comprar os óculos (R$ 600–800) à vista ou com folga.',
    ],
  };
}
