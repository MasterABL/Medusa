'use client';

import React from 'react';
import { motion } from 'framer-motion';

interface LabStageFrameProps {
  badge: string;
  title: string;
  subtitle?: string;
  mission?: string;
  missionDone?: boolean;
  headerRight?: React.ReactNode;
  accentHex?: string;
  children: React.ReactNode;
}

/**
 * Moldura visual unificada estilo Brilliant.org / Linear Studio para todos os laboratórios
 * interativos de ADM — profundidade sutil, iluminação ambiente limpa e banner de missão guiada.
 */
export function LabStageFrame({
  badge,
  title,
  subtitle,
  mission,
  missionDone = false,
  headerRight,
  accentHex = '#71DBD2',
  children,
}: LabStageFrameProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="relative rounded-3xl bg-gradient-to-b from-[#111917] to-[#0B100E] border border-white/10 p-5 sm:p-6 shadow-[0_20px_60px_-24px_rgba(0,0,0,0.75)] text-white overflow-hidden flex flex-col gap-5"
    >
      {/* Brilho ambiente sutil */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-20"
        style={{ background: `radial-gradient(circle, ${accentHex} 0%, transparent 70%)` }}
      />

      {/* Cabeçalho */}
      <div className="relative z-10 flex items-start justify-between gap-3 flex-wrap border-b border-white/10 pb-4">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.14em] font-bold" style={{ color: accentHex }}>
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: accentHex }} />
            <span>{badge}</span>
          </div>
          <h3 className="text-[17px] sm:text-[19px] font-extrabold tracking-tight text-white leading-snug">
            {title}
          </h3>
          {subtitle && <p className="text-[12.5px] text-white/65 leading-relaxed max-w-2xl">{subtitle}</p>}
        </div>
        {headerRight && <div className="flex items-center gap-2 flex-wrap shrink-0">{headerRight}</div>}
      </div>

      {/* Missão Guiada Interativa */}
      {mission && (
        <motion.div
          animate={{
            borderColor: missionDone ? 'rgba(52, 211, 153, 0.55)' : 'rgba(255, 255, 255, 0.12)',
            backgroundColor: missionDone ? 'rgba(16, 185, 129, 0.14)' : 'rgba(255, 255, 255, 0.04)',
          }}
          transition={{ duration: 0.25 }}
          className="relative z-10 px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-3 flex-wrap text-[12px]"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="material-symbols-outlined text-[16px] shrink-0" style={{ color: missionDone ? '#34D399' : accentHex }}>
              {missionDone ? 'task_alt' : 'explore'}
            </span>
            <span className="text-white/90">
              <strong className="font-semibold text-white">{missionDone ? 'Desafio concluído! ' : 'Desafio prático: '}</strong>
              {mission}
            </span>
          </div>
          {missionDone && (
            <motion.span
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-[10.5px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 border border-emerald-400/40 shrink-0"
            >
              Dominado ✓
            </motion.span>
          )}
        </motion.div>
      )}

      <div className="relative z-10 flex flex-col gap-5">{children}</div>
    </motion.div>
  );
}
