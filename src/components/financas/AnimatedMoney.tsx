'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

interface AnimatedMoneyProps {
  value: number;
  className?: string;
  durationMs?: number;
  showSign?: boolean;
}

export function formatBrl(v: number, showSign = false): string {
  const abs = Math.abs(v);
  const formatted = abs.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  if (v < 0) return `−${formatted}`;
  if (showSign && v > 0) return `+${formatted}`;
  return formatted;
}

/**
 * Count-up/down numérico suave (~600ms, easeOutExpo) para valores financeiros vivos.
 * Respeita prefers-reduced-motion (estado final instantâneo).
 */
export function AnimatedMoney({
  value,
  className = '',
  durationMs = 600,
  showSign = false,
}: AnimatedMoneyProps) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = value;
    prevRef.current = endVal;

    if (reduced || Math.abs(endVal - startVal) < 0.005) {
      setDisplay(endVal);
      return;
    }

    let rafId = 0;
    const startTs = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTs;
      const t = Math.min(1, elapsed / durationMs);
      // easeOutExpo
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      setDisplay(startVal + (endVal - startVal) * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(endVal);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs, reduced]);

  return <span className={`tabular-nums ${className}`}>{formatBrl(display, showSign)}</span>;
}
