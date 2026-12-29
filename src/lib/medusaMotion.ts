import type { CSSProperties } from 'react';
import type { Transition } from 'framer-motion';

export const motionTime = {
  essential: 0.14,
  contextual: 0.24,
  expressive: 0.38,
  celebration: 0.52,
  reduced: 0,
} as const;

export const motionEase: [number, number, number, number] = [0.2, 0.75, 0.25, 1];
export const motionSpring = {
  precise: { type: 'spring', stiffness: 460, damping: 38, mass: 0.8 },
  elastic: { type: 'spring', stiffness: 320, damping: 28, mass: 0.9 },
  soft: { type: 'spring', stiffness: 235, damping: 28, mass: 1 },
} as const satisfies Record<string, Transition>;

export function orbitaReveal(reduced: boolean, offset = 0) {
  return {
    initial: reduced ? false as const : { opacity: 0.76, y: offset },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduced ? motionTime.reduced : motionTime.contextual, ease: motionEase },
  };
}

export const motionDistance = { near: 6, section: 14, sheet: 32 } as const;
export const motionScale = { press: 0.97, reveal: 0.985 } as const;
export const motionPriority = { context: 1, success: 2, attention: 3, error: 4 } as const;

export const motionVariables = {
  '--motion-essential': `${motionTime.essential}s`,
  '--motion-contextual': `${motionTime.contextual}s`,
  '--motion-expressive': `${motionTime.expressive}s`,
  '--motion-celebration': `${motionTime.celebration}s`,
  '--motion-ease': `cubic-bezier(${motionEase.join(',')})`,
  '--motion-near': `${motionDistance.near}px`,
  '--motion-section': `${motionDistance.section}px`,
  '--motion-sheet-distance': `${motionDistance.sheet}px`,
  '--motion-press': motionScale.press,
  '--motion-reveal': motionScale.reveal,
} as CSSProperties;

export const domainTides: Record<string, string> = {
  hoje: 'mint', agenda: 'sky', email: 'sky', educacao: 'lavender',
  financas: 'peach', corpo: 'mint', guardian: 'blush',
  espiritual: 'lavender', progresso: 'peach',
};
