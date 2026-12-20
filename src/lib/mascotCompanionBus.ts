'use client';

import type { CouncilAgentId } from '@/components/conselho/MascotesIA';

export interface MascotSummonAction {
  label: string;
  route?: string;
  href?: string;
  onClick?: () => void;
}

export interface MascotSummonPayload {
  agentId: CouncilAgentId;
  title: string;
  summary: string;
  details?: string[];
  loading?: boolean;
  autoSpeak?: boolean;
  mood?: 'idle' | 'alegre' | 'pensativo' | 'alerta' | 'comemorando' | 'falando';
  actions?: MascotSummonAction[];
}

type Listener = (payload: MascotSummonPayload) => void;

const listeners = new Set<Listener>();

/**
 * Permite que qualquer botão do site ("IA analisar", "Propor ao Guardian", "Coruja analisar")
 * troque o mascote do canto inferior direito pelo especialista correspondente,
 * EXPANDA automaticamente o painel do mascote, exiba a análise completa e fale o veredito.
 */
export function summonMascotCompanion(payload: MascotSummonPayload) {
  listeners.forEach((fn) => fn(payload));
}

export function subscribeMascotSummon(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
