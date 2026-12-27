'use client';

/**
 * Coordenador global de canal único de voz do Medusa.
 * Garante que apenas UMA voz (resumo de aula, briefing do dia, mascote ou pronúncia de inglês)
 * toque por vez em todo o navegador — eliminando sobreposição de áudios.
 */

type StopCallback = () => void;

let activeChannelId = 0;
let activeStopFn: StopCallback | null = null;

export function stopAllMedusaVoices(): void {
  activeChannelId += 1;
  const prev = activeStopFn;
  activeStopFn = null;
  if (prev) {
    try {
      prev();
    } catch {}
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

/**
 * Reivindica o canal único de voz. Interrompe qualquer outra fala ativa
 * e retorna um token numérico para validar se esta sessão ainda é a dona do canal.
 */
export function claimMedusaVoiceChannel(stopSelf: StopCallback): number {
  const prev = activeStopFn;
  activeStopFn = null;
  if (prev && prev !== stopSelf) {
    try {
      prev();
    } catch {}
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
  activeChannelId += 1;
  activeStopFn = stopSelf;
  return activeChannelId;
}

export function isMedusaVoiceChannelActive(token: number): boolean {
  return token === activeChannelId;
}

export function releaseMedusaVoiceChannel(token: number): void {
  if (token === activeChannelId) {
    activeStopFn = null;
  }
}
