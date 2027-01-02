import { describe, expect, it } from 'vitest';
import { calculateShellGeometry, SHELL_DIMENSIONS } from './shell';

describe('geometria do shell', () => {
  it('mantém o foco livre quando o painel está fechado', () => {
    const geometry = calculateShellGeometry('foco', 'desktop', false);
    expect(geometry.sidebarWidth).toBe(0);
    expect(geometry.effectiveContextWidth).toBe(0);
  });

  it('reserva espaço para o painel aberto no foco', () => {
    const geometry = calculateShellGeometry('foco', 'desktop', true);
    expect(geometry.isContextVisible).toBe(true);
    expect(geometry.contentPaddingRight).toBe(`${SHELL_DIMENSIONS.CONTEXT_COMPACT}px`);
    expect(geometry.headerStyle.right).toBe(geometry.contentPaddingRight);
  });

  it('mantém o painel móvel como folha e o painel amplo como coluna', () => {
    expect(calculateShellGeometry('foco', 'mobile', true).effectiveContextWidth).toBe(0);
    expect(calculateShellGeometry('amplo', 'desktop', true).effectiveContextWidth)
      .toBe(SHELL_DIMENSIONS.CONTEXT_WIDE);
  });
});
