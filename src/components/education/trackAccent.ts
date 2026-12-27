import { StudyTrack } from './types';

/**
 * Cor de identidade contextual por trilha (Refinamento Visual — ver DESIGN.md §2). Reaproveita
 * os 3 tokens de paleta já existentes (nunca uma cor nova) e o campo `accentColor` que já vivia
 * em `TrackDefinition` sem nunca ser lido por nenhum componente — este é o primeiro lugar que
 * de fato usa essa identidade. Os pares de texto claro/escuro já existiam espalhados pelo
 * código (ex.: `text-[#18534B] dark:text-[#71DBD2]` no hero do dashboard, `text-[#8A6D00]
 * dark:text-medusa-accent` nos avisos "atenção" da Faculdade, `text-[#3D4C1D]
 * dark:text-[#D0EAA3]` no botão de QA) — centralizados aqui como fonte única, não recriados.
 *
 * Faculdade = primary (teal, já era a cor de ação/foco do produto — reforça, não introduz).
 * ENEM = accent (amarelo — mesmo tom já usado para "próxima ação"/atenção leve).
 * Inglês = tertiary (lima — já era o `accentColor` fixture da trilha antes de ser dado morto).
 */
export interface TrackAccentClasses {
  /** Texto de ênfase sobre superfície clara (título de seção, ícone ativo). */
  text: string;
  /** Fundo suave para badges/pills/ícones em círculo. */
  softBg: string;
  /** Borda suave para cards/badges. */
  softBorder: string;
  /**
   * Classe completa `hover:border-...` já composta — o scanner estático do Tailwind (JIT) só
   * gera CSS para tokens que aparecem literalmente no código-fonte. Concatenar `hover:` com uma
   * classe guardada em variável em tempo de execução (`` `hover:${accent.softBorder}` ``) NUNCA
   * apareceria como substring literal em nenhum arquivo, então o Tailwind não geraria essa
   * classe — por isso ela precisa existir pronta, por extenso, aqui.
   */
  hoverBorder: string;
  /**
   * Borda "em foco/ativo" a 50% de opacidade — mesma ressalva do `hoverBorder` acima: precisa
   * existir por extenso porque o scanner do Tailwind não resolve concatenação em runtime.
   */
  activeBorder: string;
  /** Fundo sólido para CTA primário da trilha. */
  solidBg: string;
  /** Texto sobre o fundo sólido acima. */
  solidText: string;
}

const TRACK_ACCENT: Record<StudyTrack, TrackAccentClasses> = {
  faculdade: {
    text: 'text-[#2E7D6A] dark:text-[#94DFC8]',
    softBg: 'bg-[#94DFC8]/18',
    softBorder: 'border-[#94DFC8]/35',
    hoverBorder: 'hover:border-[#94DFC8]/55',
    activeBorder: 'border-[#94DFC8]/55',
    solidBg: 'bg-[#94DFC8]',
    solidText: 'text-[#14221E]',
  },
  vestibular: {
    text: 'text-[#9E6F32] dark:text-[#F2CFA0]',
    softBg: 'bg-[#F2CFA0]/20',
    softBorder: 'border-[#F2CFA0]/40',
    hoverBorder: 'hover:border-[#F2CFA0]/60',
    activeBorder: 'border-[#F2CFA0]/60',
    solidBg: 'bg-[#F2CFA0]',
    solidText: 'text-[#261A0B]',
  },
  ingles: {
    text: 'text-[#8B7AC9] dark:text-[#C6B7F5]',
    softBg: 'bg-[#C6B7F5]/20',
    softBorder: 'border-[#C6B7F5]/40',
    hoverBorder: 'hover:border-[#C6B7F5]/60',
    activeBorder: 'border-[#C6B7F5]/60',
    solidBg: 'bg-[#C6B7F5]',
    solidText: 'text-[#1D172E]',
  },
};

export function getTrackAccent(track: StudyTrack): TrackAccentClasses {
  return TRACK_ACCENT[track];
}
