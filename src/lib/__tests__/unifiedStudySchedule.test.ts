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

  it('mantém hoje (29/12) exclusivamente após 14h (16:35 FIN U1 e 18:35 FIN U2), sem sobreposição de horário, domingos e 01/01 livres', () => {
    const config = getDefaultUnifiedScheduleConfig('2026-12-29');
    const all = buildUnifiedStudySchedule({ config, todayBrtIso: '2026-12-29' });

    const todaySessions = all.filter((s) => s.dateIso === '2026-12-29');
    expect(todaySessions.map((s) => `${s.startTime}-${s.endTime}:${s.moduleId}`)).toEqual([
      '16:35-17:35:fin-mod-1',
      '18:35-19:35:fin-mod-2',
    ]);

    // Zero duplicidade de ID
    const ids = new Set(all.map((s) => s.id));
    expect(ids.size).toBe(all.length);

    // Zero sobreposição de horário no mesmo dia + domingos e 01/01 livres + rascunho por padrão
    const byDate = new Map<string, typeof all>();
    for (const s of all) {
      expect(s.weekday).not.toBe('Dom');
      expect(s.dateIso).not.toBe('2027-01-01');
      expect(s.approvalStatus).toBe('rascunho');
      if (s.track === 'ingles') {
        expect(s.dateIso >= ENGLISH_MIN_START_DATE).toBe(true);
      }
      const list = byDate.get(s.dateIso) ?? [];
      list.push(s);
      byDate.set(s.dateIso, list);
    }

    for (const list of Array.from(byDate.values())) {
      for (let i = 1; i < list.length; i++) {
        expect((list[i].startTime || '') >= (list[i - 1].endTime || '')).toBe(true);
      }
    }
  });

  it('deriva visões individuais diretamente da mesma fonte sem cruzamento de contexto', () => {
    const config = getDefaultUnifiedScheduleConfig('2026-12-29');
    config.faculdade.approvalStatus = 'ativo';

    const all = buildUnifiedStudySchedule({
      config,
      completedModules: ['fin-mod-1'],
      todayBrtIso: '2026-12-29',
    });

    const fac = filterScheduleByTrack(all, 'faculdade');
    const eng = filterScheduleByTrack(all, 'ingles');
    const enem = filterScheduleByTrack(all, 'vestibular');

    expect(fac.length + eng.length + enem.length).toBe(all.length);
    expect(fac.every((s) => s.track === 'faculdade' && s.approvalStatus === 'ativo')).toBe(true);
    expect(eng.every((s) => s.track === 'ingles' && s.approvalStatus === 'rascunho')).toBe(true);
    expect(enem.every((s) => s.track === 'vestibular' && s.approvalStatus === 'rascunho')).toBe(true);

    const completedUnit = fac.find((s) => s.moduleId === 'fin-mod-1');
    expect(completedUnit?.status).toBe('concluido');

    const quiSession = enem.find((s) => s.id === 'plan-2027-01-15-enem-qui');
    const fisSession = enem.find((s) => s.id === 'plan-2027-01-20-enem-fis');
    expect(quiSession?.moduleId).toBe('enem-v2-organica');
    expect(fisSession?.moduleId).toBe('enem-v2-eletrodinamica');
  });
});
