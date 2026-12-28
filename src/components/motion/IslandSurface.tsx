'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { useSystemReducedMotion } from '@/lib/useSystemReducedMotion';
import { m, type Transition } from 'framer-motion';
import { motionDistance, motionEase, motionSpring, motionTime } from '@/lib/medusaMotion';

export type IslandTone = 'rest' | 'context' | 'study' | 'focus' | 'voice' | 'microphone' | 'processing' | 'sync' | 'playback' | 'success' | 'attention' | 'error' | 'offline';

export interface IslandView {
  title: string;
  tone: IslandTone;
  detail?: string;
  badge?: string;
  progress?: number;
  indicator?: ReactNode;
  action?: { label: string; run: () => void };
}

const icons: Record<IslandTone, string> = {
  rest: 'water_drop', context: 'waves', study: 'school', focus: 'center_focus_strong',
  voice: 'record_voice_over', microphone: 'mic', processing: 'hourglass_top',
  sync: 'sync', playback: 'volume_up', success: 'check', attention: 'priority_high',
  error: 'error_outline', offline: 'cloud_off',
};

type Props = {
  view: IslandView;
  tide?: string;
  mobile?: boolean;
  quiet?: boolean;
  compact?: boolean;
  still?: boolean;
  spring?: Transition;
};

export function IslandSurface({ view, tide, mobile, quiet, compact, still, spring = motionSpring.elastic }: Props) {
  const [open, setOpen] = useState(false);
  const reduced = useSystemReducedMotion() || still;
  const expanded = open && !compact;
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const gesture = useRef<number | null>(null);
  const ignoreClickUntil = useRef(0);

  useEffect(() => {
    if (!expanded) return;
    const closeOnOutside = (event: globalThis.PointerEvent) => {
      if (!surface.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      const restoreFocus = surface.current?.contains(document.activeElement);
      setOpen(false);
      if (restoreFocus) trigger.current?.focus();
    };
    document.addEventListener('pointerdown', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [expanded]);

  function endGesture(event: PointerEvent<HTMLButtonElement>) {
    const start = gesture.current;
    gesture.current = null;
    if (start === null || compact) return;
    const distance = event.clientY - start;
    if (Math.abs(distance) < 24) return;
    ignoreClickUntil.current = performance.now() + 350;
    setOpen(distance > 0);
  }

  const progress = typeof view.progress === 'number' && Number.isFinite(view.progress)
    ? Math.min(1, Math.max(0, view.progress))
    : undefined;

  return (
    <m.div
      ref={surface}
      className="motion-island"
      data-expanded={expanded}
      data-tone={view.tone}
      data-tide={tide}
      data-still={still || undefined}
      layout={reduced ? false : true}
      layoutDependency={`${expanded}:${view.tone}:${view.title}:${view.badge?.length ?? 0}`}
      transition={spring}
      style={{ borderRadius: expanded ? 23 : 26 }}
    >
      <button
        ref={trigger}
        type="button"
        className="motion-island-trigger"
        aria-label={`Island: ${view.title}`}
        aria-expanded={expanded}
        aria-controls={id}
        onClick={(event) => {
          if (!compact && (event.detail === 0 || performance.now() >= ignoreClickUntil.current)) setOpen((current) => !current);
        }}
        style={mobile ? { touchAction: 'pan-x' } : undefined}
        onPointerDown={mobile ? (event) => {
          if (event.pointerType === 'touch') gesture.current = event.clientY;
        } : undefined}
        onPointerUp={mobile ? endGesture : undefined}
        onPointerCancel={() => { gesture.current = null; }}
      >
        <span className="motion-island-anchor" aria-hidden="true">
          <span className="material-symbols-outlined text-[16px]">{icons[view.tone]}</span>
        </span>
        <span className="min-w-0 flex-1 truncate text-[12px] font-semibold">{view.title}</span>
        {view.indicator}
        {view.badge && <span className="max-w-[34%] truncate rounded-full bg-surface-secondary px-1.5 py-0.5 font-mono text-[10px] tabular-nums">{view.badge}</span>}
        {quiet && <span className="material-symbols-outlined text-[14px]" aria-label="Silencioso">volume_off</span>}
        <span className="material-symbols-outlined text-[16px] text-text-muted" aria-hidden="true">{expanded ? 'expand_less' : 'expand_more'}</span>
      </button>

      <span className="sr-only" role="status">{view.title}</span>
      <div id={id} hidden={!expanded}>
        {expanded && (
          <m.div
            className="motion-island-detail"
            initial={reduced ? false : { opacity: 0.45, y: -motionDistance.near }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: motionTime.contextual, ease: motionEase }}
          >
            {view.detail && <p className="text-[12px] leading-relaxed text-text-secondary">{view.detail}</p>}
            {progress !== undefined && (
              <div className="motion-island-meter" role="progressbar" aria-label="Progresso da sessão" aria-valuenow={Math.round(progress * 100)}>
                <span style={{ transform: `scaleX(${progress})` } as CSSProperties} />
              </div>
            )}
            {view.action && (
              <button
                type="button"
                className="btn-interactive min-h-10 rounded-xl border border-border/70 bg-surface-secondary px-3 text-left text-[12px] font-semibold"
                onClick={() => { setOpen(false); trigger.current?.focus(); view.action?.run(); }}
              >
                {view.action.label}
                <span className="material-symbols-outlined float-right text-[15px]" aria-hidden="true">arrow_forward</span>
              </button>
            )}
          </m.div>
        )}
      </div>
    </m.div>
  );
}
