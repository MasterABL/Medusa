import { describe, expect, it } from 'vitest';
import {
  buildUnifiedStudySchedule,
  clampStartDateForTrack,
  ENGLISH_MIN_START_DATE,
  filterScheduleByTrack,
  getDefaultUnifiedScheduleConfig,
} from '@/lib/education/unifiedSchedule';

describe('Cronograma unificado de estudos (Faculdade, ENEM e Inglês)', () => {
  it('impõe data inicial mínima 21/01/2027 para Inglês e permite início imediato em Faculdade/ENEM', () => {
    expect(clampStartDateForTrack('ingles', '2026-12-29', '2026-12-29')).toBe(ENGLISH_MIN_START_DATE);
    expect(clampStartDateForTrack('ingles', '2027-01-20', '2026-12-29')).toBe(ENGLISH_MIN_START_DATE);
    expect(clampStartDateForTrack('ingles', '2027-02-01', '2026-12-29')).toBe('2027-02-01');
    expect(clampStartDateForTrack('faculdade', '2026-12-29', '2026-12-29')).toBe('2026-12-29');
    expect(clampStartDateForTrack('vestibular', '2026-12-29', '2026-12-29')).toBe('2026-12-29');
  });

  it('gera fonte única sem duplicidade, sem conflito de dia, domingos livres e estado rascunho por padrão', () => {
    const config = getDefaultUnifiedScheduleConfig('2026-12-29');
    const all = buildUnifiedStudySchedule({ config, todayBrtIso: '2026-12-29' });

    expect(all.length).toBeGreaterThan(10);

    // Zero duplicidade de ID ou de (track:moduleId)
    const ids = new Set(all.map((s) => s.id));
    expect(ids.size).toBe(all.length);
    const keys = new Set(all.map((s) => `${s.track}:${s.moduleId}`));
    expect(keys.size).toBe(all.length);

    // Um bloco principal por dia (zero conflito entre trilhas)
    const dates = new Set(all.map((s) => s.dateIso));
    expect(dates.size).toBe(all.length);

    // Domingos livres + estado rascunho antes de aprovação
    for (const s of all) {
      expect(s.weekday).not.toBe('Dom');
      expect(s.approvalStatus).toBe('rascunho');
      if (s.track === 'ingles') {
        expect(s.dateIso >= ENGLISH_MIN_START_DATE).toBe(true);
      }
    }
  });

  it('deriva visões individuais diretamente da mesma fonte sem cruzamento de contexto', () => {
    const config = getDefaultUnifiedScheduleConfig('2026-12-29');
    config.faculdade.approvalStatus = 'ativo';

    const sampleFirst = buildUnifiedStudySchedule({ config, todayBrtIso: '2026-12-29' }).find((s) => s.track === 'faculdade');
    expect(sampleFirst).toBeTruthy();

    const all = buildUnifiedStudySchedule({
      config,
      completedModules: [sampleFirst!.moduleId],
      todayBrtIso: '2026-12-29',
    });

    const fac = filterScheduleByTrack(all, 'faculdade');
    const eng = filterScheduleByTrack(all, 'ingles');
    const enem = filterScheduleByTrack(all, 'vestibular');

    expect(fac.length + eng.length + enem.length).toBe(all.length);
    expect(fac.every((s) => s.track === 'faculdade' && s.approvalStatus === 'ativo')).toBe(true);
    expect(eng.every((s) => s.track === 'ingles' && s.approvalStatus === 'rascunho')).toBe(true);
    expect(enem.every((s) => s.track === 'vestibular' && s.approvalStatus === 'rascunho')).toBe(true);

    const completedUnit = fac.find((s) => s.moduleId === sampleFirst!.moduleId);
    expect(completedUnit?.status).toBe('concluido');
  });
});
