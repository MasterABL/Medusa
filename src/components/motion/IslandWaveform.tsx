'use client';

import { useEffect, useRef } from 'react';
import { useSystemReducedMotion } from '@/lib/useSystemReducedMotion';
import { mascotVoiceEngine } from '@/lib/mascotVoiceEngine';

export function IslandWaveform() {
  const reduced = useSystemReducedMotion();
  const path = useRef<SVGPathElement>(null);

  useEffect(() => {
    if (reduced) return;
    return mascotVoiceEngine.subscribeWaveform((samples) => {
      const count = 24;
      const stride = Math.floor(samples.length / count);
      let shape = '';
      for (let i = 0; i < count; i++) {
        const y = 8 - (samples[i * stride] - 128) / 16;
        shape += `${i ? ' L' : 'M'}${i * 2} ${y}`;
      }
      path.current?.setAttribute('d', shape);
    });
  }, [reduced]);

  if (reduced) return null;
  return (
    <svg aria-hidden="true" viewBox="0 0 48 16" className="w-9 h-4 shrink-0 text-text-secondary">
      <path ref={path} fill="none" stroke="currentColor" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
