import { describe, expect, it } from 'vitest';
import { decodeEmailEntities } from '../decodeEmailEntities';
import { focusStatusLabel, isModuleInSelection, knownPercent, mapGuardianActionState } from '../experienceStabilization';
import { formatBrl } from '@/components/financas/AnimatedMoney';
import { formatPeriodLabel } from '@/components/agenda/agendaHelpers';

describe('experience stabilization regressions', () => {
  it('preserves exact Brazilian currency values immediately', () => {
    expect(formatBrl(1234.56).replace(/\u00a0/g, ' ')).toBe('R$ 1.234,56');
    expect(formatBrl(-23.4).replace(/\u00a0/g, ' ')).toBe('−R$ 23,40');
  });

  it('rejects stale lesson ids outside the selected track or discipline', () => {
    expect(isModuleInSelection('fac-mod-3', ['fac-mod-3', 'fac-mod-4'])).toBe(true);
    expect(isModuleInSelection('fac-mod-3', ['ing-mod-1'])).toBe(false);
    expect(isModuleInSelection(null, ['fac-mod-3'])).toBe(false);
  });

  it('keeps unknown hydration separate from a real zero', () => {
    expect(knownPercent(null, 2000)).toBeNull();
    expect(knownPercent(0, 2000)).toBe(0);
  });

  it('formats a week across New Year with both years', () => {
    expect(formatPeriodLabel(new Date(2027, 0, 1, 12), 'semana')).toBe('28 de dezembro de 2026 – 3 de janeiro de 2027');
  });

  it('decodes HTML entities in email snippets without rendering markup', () => {
    expect(decodeEmailEntities('A &amp; B &lt;ok&gt; &#231; &#x1F642;')).toBe('A & B <ok> ç 🙂');
    expect(decodeEmailEntities('&not-an-entity;')).toBe('&not-an-entity;');
  });

  it('maps Guardian states explicitly and leaves unknown states unavailable', () => {
    expect(mapGuardianActionState('aguardando_aprovacao')).toMatchObject({ status: 'pending', known: true });
    expect(mapGuardianActionState('cancelada')).toMatchObject({ status: 'undone', label: 'Cancelada', known: true });
    expect(mapGuardianActionState('new_backend_state')).toMatchObject({ status: 'pending', label: 'Estado indisponível', known: false });
  });

  it('distinguishes requested, confirmed, cancelled and unavailable focus', () => {
    expect(focusStatusLabel('pending', true, false, false)).toBe('Foco solicitado');
    expect(focusStatusLabel('applied', true, false, false)).toBe('Foco confirmado');
    expect(focusStatusLabel('cancelled', false, false, false)).toBe('Foco cancelado');
    expect(focusStatusLabel(undefined, undefined, false, false)).toBe('Foco indisponível');
  });
});
