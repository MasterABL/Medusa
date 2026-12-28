'use client';

import React from 'react';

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

/** Valor exato no primeiro frame; apenas o contêiner recebe acento visual. */
export function AnimatedMoney({ value, className = '', showSign = false }: AnimatedMoneyProps) {
  return (
    <span key={value} className={'motion-money-value tabular-nums ' + className} data-exact-value={value}>
      {formatBrl(value, showSign)}
    </span>
  );
}
