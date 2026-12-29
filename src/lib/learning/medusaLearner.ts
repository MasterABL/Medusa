'use client';

import { signalKey } from './preferences';
import { useEffect, useRef } from 'react';

export type MedusaSignalType =
  | 'click'
  | 'dwell'
  | 'accept'
  | 'dismiss'
  | 'place_visit'
  | 'voice_play'
  | 'focus_start'
  | 'route_start';

/**
 * Envia silenciosamente um sinal de aprendizado pro servidor do Medusa
 * (nunca trava a interface e nunca grava dados sensíveis).
 */
export function trackMedusaSignal(
  eventType: MedusaSignalType,
  domain: string,
  targetKey: string,
  options?: { durationSec?: number },
) {
  if (typeof window === 'undefined') return;
  const key = signalKey(domain,eventType,targetKey);
  if (!key) return;
  try {
    void fetch('/api/learning/signal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        eventType,
        domain,
        targetKey: key,
        durationSec: options?.durationSec ?? 0,
      }),
    }).catch(() => null);
  } catch {}
}

/**
 * Mede quanto tempo o Abimael realmente passa em uma tela/guia para o Medusa aprender suas prioridades.
 */
export function useDomainDwell(domain: string, targetKey: string) {
  const startRef = useRef<number>(Date.now());
  useEffect(() => {
    startRef.current = Date.now();
    return () => {
      const secs = Math.round((Date.now() - startRef.current) / 1000);
      if (secs >= 4) {
        trackMedusaSignal('dwell', domain, targetKey, { durationSec: secs });
      }
    };
  }, [domain, targetKey]);
}
