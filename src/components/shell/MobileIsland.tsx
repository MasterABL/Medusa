'use client';

import React, { useState, useEffect } from 'react';
import { useShell } from '@/context/ShellContext';
import { useFinance } from '@/context/FinanceContext';
import { useAgenda } from '@/context/AgendaContext';
import { ISLAND_FIXTURES } from '@/fixtures/islandFixtures';
import { usePersonalOS } from '@/context/PersonalOSContext';
import { routeIslandDefault, type ResolvedIslandView } from '@/lib/islandDefaults';

/**
 * Mobile Dynamic Island — T4:
 * Mesma fonte de verdade do Desktop (Finanças real + Agenda real + notificações/atividades),
 * sem desmontagem de nós de texto e sem ações falsas.
 */
export function MobileIsland() {
  const { islandState, isQuiet, islandNotification, islandActivity, activeRoute } = useShell();
  const { os, version } = usePersonalOS();
  const finance = useFinance();
  const { items: agendaItems } = useAgenda();

  const effectiveNotif = islandNotification || islandActivity;
  const effectiveState = effectiveNotif?.state || islandState;
  const rawFixture = ISLAND_FIXTURES[effectiveState] || ISLAND_FIXTURES.active;

  const baseFixture: ResolvedIslandView = React.useMemo(
    () =>
      effectiveState === 'active' || effectiveState === 'idle'
        ? routeIslandDefault(rawFixture, activeRoute, os, {
            finance: {
              bundle: finance.bundle,
              equation: finance.equation,
              cashflow: finance.cashflow,
              radar: finance.radar,
              loading: finance.loading,
              selectedMonth: finance.selectedMonth,
              onOpenCards: () => finance.setActiveTab('cartoes'),
              onOpenFlow: () => finance.setActiveTab('visao'),
            },
            agendaItems,
          })
        : { ...rawFixture, primaryAction: undefined, secondaryAction: undefined },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      effectiveState,
      rawFixture,
      activeRoute,
      os,
      version,
      finance.bundle,
      finance.equation,
      finance.cashflow,
      finance.radar,
      finance.loading,
      finance.selectedMonth,
      agendaItems,
    ],
  );

  const fixture: ResolvedIslandView = effectiveNotif
    ? {
        ...baseFixture,
        tag: effectiveNotif.title || effectiveNotif.tag || baseFixture.tag,
        desc: effectiveNotif.desc || effectiveNotif.description || baseFixture.desc,
        timerBadge: effectiveNotif.badge || baseFixture.timerBadge,
        realAction: effectiveNotif.actionLabel && effectiveNotif.onAction
          ? {
              label: effectiveNotif.actionLabel,
              icon: 'arrow_forward',
              variant: 'primary',
              onClick: effectiveNotif.onAction,
            }
          : undefined,
      }
    : baseFixture;

  const [isExpanded, setIsExpanded] = useState(false);
  const [isKeyboardActive, setIsKeyboardActive] = useState(false);

  useEffect(() => {
    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        setIsKeyboardActive(true);
        setIsExpanded(false);
      }
    };
    const handleFocusOut = () => setIsKeyboardActive(false);

    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    return () => {
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
    };
  }, []);

  const getBadgeStyle = () => {
    switch (fixture.badgeType) {
      case 'primary':
        return 'text-[#2E7D6A] dark:text-[#94DFC8] bg-[#94DFC8]/20 dark:bg-[#94DFC8]/15 border border-[#2E7D6A]/30 dark:border-[#94DFC8]/35';
      case 'secondary':
        return 'text-[#3B74A6] dark:text-[#9ACBF5] bg-[#9ACBF5]/20 dark:bg-[#9ACBF5]/15 border border-[#3B74A6]/30 dark:border-[#9ACBF5]/35';
      case 'accent':
        return 'text-[#9E6F32] dark:text-[#F2CFA0] bg-[#F2CFA0]/24 dark:bg-[#F2CFA0]/15 border border-[#9E6F32]/30 dark:border-[#F2CFA0]/35';
      case 'support':
        return 'text-[#8B7AC9] dark:text-[#C6B7F5] bg-[#C6B7F5]/20 dark:bg-[#C6B7F5]/15 border border-[#8B7AC9]/30 dark:border-[#C6B7F5]/35';
      case 'tertiary':
        return 'text-[#B95C68] dark:text-[#F0A8B0] bg-[#F0A8B0]/22 dark:bg-[#F0A8B0]/15 border border-[#B95C68]/35 dark:border-[#F0A8B0]/35';
      default:
        return 'text-text-muted bg-surface-secondary border border-border/60';
    }
  };

  const dotColor =
    effectiveState === 'error' || fixture.badgeType === 'tertiary'
      ? 'bg-[#B95C68] dark:bg-[#F0A8B0]'
      : effectiveState === 'processing' || effectiveState === 'attention'
        ? 'bg-[#9E6F32] dark:bg-[#F2CFA0]'
        : 'bg-[#2E7D6A] dark:bg-[#94DFC8]';

  return (
    <div className="w-full flex flex-col items-center select-none" id="mobile-island-container">
      <div
        id="mobile-dynamic-island"
        role="status"
        aria-live="polite"
        aria-label={`Mobile Island: ${fixture.tag}`}
        onClick={() => {
          if (!isKeyboardActive) setIsExpanded((prev) => !prev);
        }}
        style={{
          minWidth: isKeyboardActive ? '68px' : isExpanded ? 'min(340px, 92vw)' : '156px',
          minHeight: '42px',
          transition: 'all var(--duration-mobile) var(--ease-snappy)',
        }}
        className={`bg-surface/95 dark:bg-[#11161C]/95 backdrop-blur-md text-text-primary px-3.5 py-2 border border-border/70 dark:border-white/[0.1] shadow-island dark:shadow-island-dark flex items-center justify-center cursor-pointer active:scale-[0.99] ${
          isExpanded ? 'rounded-2xl' : 'rounded-full'
        } ${isQuiet ? 'island-quiet' : ''}`}
      >
        {isKeyboardActive ? (
          <div className="flex items-center gap-1.5 py-0.5">
            <span className={`w-2 h-2 rounded-full ${dotColor}`} />
            <span className="text-[11px] font-mono text-[#94DFC8] font-bold tabular-nums">
              {fixture.timerBadge || fixture.tag}
            </span>
          </div>
        ) : isExpanded ? (
          <div className="flex flex-col gap-2 w-full py-0.5 text-left">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
                <span className="text-[13px] font-semibold text-text-primary truncate">{fixture.tag}</span>
              </div>
              {fixture.timerBadge && (
                <span className={`font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${getBadgeStyle()}`}>
                  {fixture.timerBadge}
                </span>
              )}
            </div>
            {fixture.desc && <p className="text-[12px] text-text-secondary leading-snug">{fixture.desc}</p>}
            {fixture.realAction && (
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  className="flex-1 h-10 rounded-xl bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold flex items-center justify-center gap-1.5"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsExpanded(false);
                    fixture.realAction?.onClick();
                  }}
                >
                  {fixture.realAction.icon && (
                    <span className="material-symbols-outlined text-[15px]">{fixture.realAction.icon}</span>
                  )}
                  <span>{fixture.realAction.label}</span>
                </button>
                <button
                  type="button"
                  aria-label="Recolher Island"
                  className="w-10 h-10 rounded-xl bg-surface-secondary text-text-muted border border-border/60 flex items-center justify-center shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsExpanded(false);
                  }}
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 py-0.5">
            <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
            <span className="text-[12px] font-semibold text-text-primary tracking-tight whitespace-nowrap">
              {fixture.tag}
            </span>
            {fixture.timerBadge && (
              <span className={`font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-full tabular-nums ${getBadgeStyle()}`}>
                {fixture.timerBadge}
              </span>
            )}
            <span className="material-symbols-outlined text-[14px] text-text-muted">expand_more</span>
          </div>
        )}
      </div>
    </div>
  );
}
