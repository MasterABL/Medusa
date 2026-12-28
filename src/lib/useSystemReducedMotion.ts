'use client';

import { useSyncExternalStore } from 'react';

const query = '(prefers-reduced-motion: reduce)';

function subscribe(notify: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
}

const read = () => window.matchMedia(query).matches;
const serverSnapshot = () => false;

export function useSystemReducedMotion() {
  return useSyncExternalStore(subscribe, read, serverSnapshot);
}
