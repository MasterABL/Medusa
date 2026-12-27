'use client';

import React, { useEffect, useRef } from 'react';
import { useShell } from '@/context/ShellContext';
import { useFinance } from '@/context/FinanceContext';
import { useAgenda } from '@/context/AgendaContext';
import { ISLAND_FIXTURES } from '@/fixtures/islandFixtures';
import { playFeedback } from '@/lib/audioFeedback';
import { usePersonalOS } from '@/context/PersonalOSContext';
import { routeIslandDefault, type ResolvedIslandView } from '@/lib/islandDefaults';

/**
 * Dynamic Island (Desktop) — T4:
 * - Nunca desmonta entre estados ou troca de guias (container e nós de texto persistentes).
 * - Mostra dados reais e úteis do domínio ativo (ex.: em Finanças, fatura mais urgente + selo + Saldo Real).
 * - Respeita prefers-reduced-motion via classes CSS globais.
 */
export function DynamicIsland() {
  const {
    islandState,
    isQuiet,
    setIslandState,
    breakpoint,
    geometry,
    isVoiceActive,
    setVoiceActive,
    islandNotification,
    islandActivity,
    activeRoute,
  } = useShell();

  const { os, version } = usePersonalOS();
  const finance = useFinance();
  const { items: agendaItems } = useAgenda();

  const effectiveNotif = islandNotification || islandActivity;
  const effectiveState = effectiveNotif?.state || islandState;
  const baseFixture = ISLAND_FIXTURES[effectiveState] || ISLAND_FIXTURES.active;

  const domainDefaultFixture: ResolvedIslandView = React.useMemo(() => {
    if (effectiveState !== 'active' && effectiveState !== 'idle') {
      return { ...baseFixture, primaryAction: undefined, secondaryAction: undefined };
    }
    return routeIslandDefault(baseFixture, activeRoute, os, {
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
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    effectiveState,
    activeRoute,
    baseFixture,
    os,
    version,
    finance.bundle,
    finance.equation,
    finance.cashflow,
    finance.radar,
    finance.loading,
    finance.selectedMonth,
    agendaItems,
  ]);

  const fixture: ResolvedIslandView = effectiveNotif
    ? {
        ...domainDefaultFixture,
        tag: effectiveNotif.title || effectiveNotif.tag || domainDefaultFixture.tag,
        desc: effectiveNotif.desc || effectiveNotif.description || '',
        timerBadge: effectiveNotif.badge || domainDefaultFixture.timerBadge,
        badgeType:
          effectiveNotif.state === 'error'
            ? 'tertiary'
            : effectiveNotif.state === 'processing'
              ? 'accent'
              : effectiveNotif.state === 'success'
                ? 'support'
                : domainDefaultFixture.badgeType,
        realAction: effectiveNotif.actionLabel && effectiveNotif.onAction
          ? {
              label: effectiveNotif.actionLabel,
              icon: 'arrow_forward',
              variant: 'primary',
              onClick: effectiveNotif.onAction,
            }
          : undefined,
      }
    : domainDefaultFixture;

  const isFocusMode = effectiveState === 'focus' && !effectiveNotif;
  const isCollapsed = effectiveState === 'collapsed' && !effectiveNotif;
  const isMobile = breakpoint === 'mobile';

  // Deduplicação de áudio de transição de estado
  const prevStateRef = useRef(islandState);
  const prevVoiceRef = useRef(isVoiceActive);

  useEffect(() => {
    if (prevStateRef.current !== islandState) {
      const prev = prevStateRef.current;
      prevStateRef.current = islandState;
      if (islandState === 'processing') playFeedback('processing');
      else if (islandState === 'success') playFeedback('success');
      else if (islandState === 'error') playFeedback('error');
      else if (islandState === 'attention') playFeedback('tutor');
      else if (islandState === 'active' && prev === 'idle') playFeedback('open');
    }
  }, [islandState]);

  useEffect(() => {
    if (prevVoiceRef.current !== isVoiceActive) {
      prevVoiceRef.current = isVoiceActive;
      if (isVoiceActive) playFeedback('voice');
    }
  }, [isVoiceActive]);

  const getStateAnimationClass = () => {
    switch (effectiveState) {
      case 'processing':
        return 'island-processing-active';
      case 'attention':
        return 'island-attention-active';
      case 'error':
        return 'island-error-shake';
      case 'success':
        return 'island-success-settle';
      case 'idle':
        return 'living-pulse';
      default:
        return '';
    }
  };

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

  const getIndicatorColor = () => {
    if (effectiveState === 'processing' || effectiveState === 'attention') return 'bg-[#9E6F32] dark:bg-[#F2CFA0]';
    if (effectiveState === 'error' || fixture.badgeType === 'tertiary') return 'bg-[#B95C68] dark:bg-[#F0A8B0]';
    return 'bg-[#2E7D6A] dark:bg-[#94DFC8]';
  };

  const showDesc = Boolean(fixture.desc && !isFocusMode && !isCollapsed && !isMobile);
  const showBadge = Boolean(fixture.timerBadge && !isFocusMode && !isCollapsed);
  const showAction = Boolean(!isMobile && !isFocusMode && !isCollapsed && fixture.realAction);
  const showTitle = !isCollapsed;
  // Quando ambos os painéis estão abertos em 1280px (~700px de cabeçalho útil),
  // oculta a descrição longa até 2xl para a Island nunca encostar nos ícones de busca/tema.
  const descVisibilityClass = geometry.isContextVisible ? 'hidden 2xl:flex' : 'hidden xl:flex';

  return (
    <div className="justify-self-center z-10 max-w-full min-w-0" id="island-wrapper">
      <div
        id="island-capsule"
        role="status"
        aria-live="polite"
        aria-label={isVoiceActive ? 'Modo de voz ativo — clique para encerrar' : `Island: ${fixture.tag}`}
        title={isVoiceActive ? 'Encerrar modo de voz' : fixture.desc || fixture.tag}
        className={`island-fluid-capsule flex items-center bg-surface/95 dark:bg-[#11161C]/95 backdrop-blur-md border border-border/70 dark:border-white/[0.1] rounded-full shadow-island dark:shadow-island-dark hover:border-[#94DFC8]/45 cursor-pointer select-none max-w-full overflow-hidden ${
          isVoiceActive
            ? 'w-11 h-11 min-w-[44px] justify-center p-0 gap-0 bg-medusa-primary/95 border-medusa-primary'
            : isCollapsed
              ? 'w-[34px] h-[34px] min-w-[34px] justify-center p-0 gap-0'
              : 'px-3 py-1.5 gap-1.5 sm:gap-2 min-w-[120px]'
        } ${isQuiet ? 'island-quiet' : ''} ${isVoiceActive ? 'island-voice-active' : getStateAnimationClass()}`}
        onClick={() => {
          if (isVoiceActive) {
            setVoiceActive(false);
          } else if (fixture.realAction) {
            fixture.realAction.onClick();
          } else if (effectiveNotif?.onAction) {
            effectiveNotif.onAction();
          } else if (isCollapsed) {
            setIslandState('active');
          }
        }}
      >
        {isVoiceActive ? (
          <span className="material-symbols-outlined text-[19px] text-[#1C2420]" aria-hidden="true">
            mic
          </span>
        ) : (
          <>
            {/* Indicador semântico persistente */}
            <span className="relative flex items-center justify-center h-2 w-2 flex-shrink-0" aria-hidden="true">
              <span
                className={`inline-flex rounded-full h-2 w-2 transition-colors duration-200 ${getIndicatorColor()} ${
                  effectiveState === 'processing' || effectiveState === 'idle' ? 'living-pulse' : ''
                }`}
              />
            </span>

            {/* Grupo de Título + Contexto útil (visível a partir de lg / 1024px — nunca escondido até 2xl!) */}
            <div
              className={`island-collapsible flex items-center gap-1.5 text-[12px] sm:text-[12.5px] overflow-hidden ${
                showTitle ? 'island-item-in max-w-[440px]' : 'island-item-out max-w-0 pointer-events-none'
              }`}
              id="island-title-group"
            >
              <span
                className="font-semibold text-text-primary tracking-tight whitespace-nowrap transition-opacity duration-200"
                id="island-state-tag"
              >
                {fixture.tag}
              </span>

              <div
                className={`island-collapsible items-center overflow-hidden whitespace-nowrap ${
                  showDesc ? `${descVisibilityClass} island-item-in max-w-[220px]` : 'hidden max-w-0 pointer-events-none'
                }`}
              >
                <span className="text-text-muted mx-1" aria-hidden="true">·</span>
                <span className="text-text-secondary text-[11.5px] truncate max-w-[205px]" id="island-desc-text">
                  {fixture.desc}
                </span>
              </div>
            </div>

            {/* Selo semântico (SEM CAIXA / COBERTA / HOJE / EM DIA / Caixa de entrada) */}
            <div
              className={`island-collapsible flex items-center overflow-hidden flex-shrink-0 ${
                showBadge ? 'island-item-in max-w-[148px]' : 'island-item-out max-w-0 pointer-events-none'
              }`}
            >
              {fixture.timerBadge && (
                <span
                  id="island-timer-badge"
                  className={`font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full tabular-nums flex-shrink-0 transition-colors duration-200 ${getBadgeStyle()}`}
                >
                  {fixture.timerBadge}
                </span>
              )}
            </div>

            {/* Ação real (somente quando existe uma ação concreta do domínio ou notificação) */}
            {showAction && fixture.realAction && (
              <>
                <div aria-hidden="true" className="h-3.5 w-px bg-border/60 flex-shrink-0" />
                <button
                  type="button"
                  className="btn-interactive px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-surface-secondary dark:bg-white/[0.08] border border-border/70 dark:border-white/10 text-text-primary hover:border-[#94DFC8]/60 transition-colors flex items-center gap-1 flex-shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    fixture.realAction?.onClick();
                  }}
                >
                  {fixture.realAction.icon && (
                    <span className="material-symbols-outlined text-[13px]">{fixture.realAction.icon}</span>
                  )}
                  <span>{fixture.realAction.label}</span>
                </button>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
