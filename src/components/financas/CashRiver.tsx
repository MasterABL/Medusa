'use client';

import { useId } from 'react';
import { useSystemReducedMotion } from '@/lib/useSystemReducedMotion';
import { motion } from 'framer-motion';
import { motionEase, motionTime } from '@/lib/medusaMotion';
import { formatBrl } from './AnimatedMoney';

type Event = { day: number; kind: string; runningBalance: number };

export function CashRiver({ events }: { events: readonly Event[] }) {
  const gradient = useId();
  const reduced = useSystemReducedMotion();
  const byDay = new Map<number, number>();
  for (const event of events) {
    if (event.kind !== 'info' && Number.isFinite(event.runningBalance)) byDay.set(event.day, event.runningBalance);
  }
  const samples = Array.from(byDay).sort(([a], [b]) => a - b);
  if (samples.length < 2) return null;

  const amounts = samples.map(([, balance]) => balance);
  const low = Math.min(0, ...amounts);
  const high = Math.max(0, ...amounts);
  const y = (value: number) => 98 - (value - low) / Math.max(1, high - low) * 84;
  const x = (day: number) => 12 + (day - 1) / 30 * 576;
  const line = samples.map(([day, amount], index) => `${index ? 'L' : 'M'}${x(day)} ${y(amount)}`).join(' ');
  const area = `${line} L${x(samples[samples.length - 1][0])} ${y(0)} L${x(samples[0][0])} ${y(0)} Z`;

  return (
    <figure className="motion-cash-river rounded-xl border border-border/60 px-3 py-2">
      <figcaption className="flex flex-wrap justify-between gap-1 text-[11px] text-text-secondary">
        <strong>Rio Financeiro</strong>
        <span>Saldo projetado nos dias com movimentação</span>
      </figcaption>
      <svg viewBox="0 0 600 110" className="w-full max-h-32" role="img" aria-label={`Saldo projetado entre ${formatBrl(Math.min(...amounts))} e ${formatBrl(Math.max(...amounts))}. Consulte os eventos para ver os valores por dia.`}>
        <defs>
          <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".36" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".06" />
          </linearGradient>
        </defs>
        <line x1="12" x2="588" y1={y(0)} y2={y(0)} stroke="currentColor" strokeOpacity=".48" strokeDasharray="4 4" />
        <path d={area} fill={`url(#${gradient})`} />
        <motion.path
          key={line}
          d={line}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          initial={reduced ? false : { pathLength: 0.25 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: motionTime.expressive, ease: motionEase }}
        />
      </svg>
    </figure>
  );
}
