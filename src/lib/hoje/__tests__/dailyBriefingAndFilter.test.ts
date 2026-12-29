import { describe, expect, it } from 'vitest';
import { buildDailyBriefing, getBriefingPeriod, getRainTripAlert } from '../dailyBriefing';
import {
  DISMISS_TTL_MS,
  filterSuggestions,
  parseAdaptiveFeedback,
  recordSuggestionResponse,
} from '../adaptiveFilter';

const day = '2026-12-29';
const at = (time: string) => new Date(`${day}T${time}:00-03:00`);

describe('turnos do briefing em Brasília', () => {
  it.each([
    ['2026-12-29T07:59:59Z', 'night', '2026-12-28', 'Resumo Noturno'],
    ['2026-12-29T08:00:00Z', 'morning', day, 'Briefing Matinal'],
    ['2026-12-29T14:59:59Z', 'morning', day, 'Briefing Matinal'],
    ['2026-12-29T15:00:00Z', 'daytime', day, 'Acompanhamento do Dia'],
    ['2026-12-29T21:59:59Z', 'daytime', day, 'Acompanhamento do Dia'],
    ['2026-12-29T22:00:00Z', 'night', day, 'Resumo Noturno'],
    ['2026-12-30T03:00:00Z', 'night', day, 'Resumo Noturno'],
    ['2027-01-01T05:00:00Z', 'night', '2026-12-31', 'Resumo Noturno'],
  ])('classifica %s em %s', (timestamp, shift, date, title) => {
    expect(getBriefingPeriod(new Date(timestamp))).toMatchObject({ shift, date, title });
  });
});

describe('alerta de chuva para o próximo deslocamento', () => {
  const weather = { date: day, rainProbability: 40, city: 'Jundiaí · SP' };
  const trip = { id: 'consulta', title: 'Consulta', timeLabel: '15:30', allDay: false, location: 'Rua das Flores, 25' };
  const later = { ...trip, id: 'aula', timeLabel: '18:00' };
  const otherEvents = [
    { ...trip, id: 'passado', timeLabel: '11:00' },
    { ...trip, id: 'dia-todo', allDay: true },
    { ...trip, id: 'sem-horario', timeLabel: 'Hoje' },
    { ...trip, id: 'sem-local', timeLabel: '12:30', location: null },
    { ...trip, id: 'online', timeLabel: '13:30', location: 'https://meet.google.com/sala' },
  ];

  it('escolhe o primeiro local presencial com hora futura no limiar de 40%', () => {
    expect(getRainTripAlert(at('12:00'), weather, day, [later, ...otherEvents, trip])).toEqual({
      title: 'Consulta', timeLabel: '15:30', location: 'Rua das Flores, 25',
      rainProbability: 40, city: 'Jundiaí · SP',
    });
  });

  it('dispensa o alerta se faltam local e horário confirmados', () => {
    expect(getRainTripAlert(at('12:00'), weather, day, otherEvents)).toBeNull();
    expect(getRainTripAlert(at('12:00'), weather, day, null)).toBeNull();
  });

  it.each([39, null, Number.NaN, 101])('dispensa o alerta para probabilidade %s', (rainProbability) => {
    expect(getRainTripAlert(at('12:00'), { ...weather, rainProbability }, day, [trip])).toBeNull();
  });

  it('dispensa fontes de dias diferentes', () => {
    expect(getRainTripAlert(at('12:00'), { ...weather, date: '2026-12-28' }, day, [trip])).toBeNull();
    expect(getRainTripAlert(at('12:00'), weather, '2026-12-28', [trip])).toBeNull();
  });
});

describe('dados do briefing', () => {
  const morningEvent = { id: '1', title: 'Reunião', timeLabel: '09:00', allDay: false };
  const afternoonEvent = { id: '2', title: 'Aula', timeLabel: '16:30', allDay: false };
  const allDayEvent = { id: '3', title: 'Inscrição', timeLabel: 'Dia todo', allDay: true };
  const studyWindow = { startTime: '16:30', endTime: '17:15' };
  const overdue = { id: 't1', title: 'Enviar revisão', dueDate: '2026-12-28' };

  const sources = {
    events: Object.freeze([allDayEvent, afternoonEvent, morningEvent]),
    pending: Object.freeze([{ id: 't2', title: 'Ler material' }, overdue]),
    weather: { date: day, temperatureC: 23, condition: 'Nublado', rainProbability: 0 },
    studyWindows: Object.freeze([studyWindow]),
  };

  it('usa os dados fornecidos e retorna o mesmo briefing para a mesma entrada', () => {
    const input = { ...sources, now: at('08:00') };
    const expected = buildDailyBriefing(input);
    expect(expected).toMatchObject({
      firstEvent: morningEvent, eventCount: 3, firstPending: overdue, pendingCount: 2,
      weather: { temperatureC: 23, condition: 'Nublado', rainProbability: 0 }, studyWindow,
    });
    expect(buildDailyBriefing(input)).toEqual(expected);
    expect(sources.events[0]).toBe(allDayEvent);
    expect(sources.pending[1]).toBe(overdue);
  });

  it('mantém eventos de dia inteiro e prioriza o próximo horário à tarde', () => {
    expect(buildDailyBriefing({ ...sources, now: at('16:30') })).toMatchObject({
      remainingEventCount: 2, eventCount: 3, firstEvent: afternoonEvent, studyWindow,
    });
    expect(buildDailyBriefing({ ...sources, now: at('17:15') })).toMatchObject({
      remainingEventCount: 1, firstEvent: allDayEvent, studyWindow: null,
    });
  });

  it('usa a agenda completa e o bloco previsto no resumo noturno', () => {
    expect(buildDailyBriefing({ ...sources, now: at('20:00') })).toMatchObject({
      date: day, remainingEventCount: 3, eventCount: 3, pendingCount: 2, studyWindow,
    });
  });

  it('separa fontes indisponíveis de listas vazias', () => {
    expect(buildDailyBriefing({ now: at('05:00') })).toMatchObject({
      eventCount: null, firstEvent: null, pendingCount: null, firstPending: null,
      weather: { temperatureC: null, condition: null, rainProbability: null },
      studyWindow: null, studyAvailable: false,
    });
    expect(buildDailyBriefing({ now: at('05:00'), events: [], pending: [], studyWindows: [] })).toMatchObject({
      eventCount: 0, pendingCount: 0, studyWindow: null, studyAvailable: true,
    });
  });

  it('preserva clima parcial e ignora previsão de outro dia ou valores inválidos', () => {
    expect(buildDailyBriefing({ now: at('12:00'), weather: { date: day, condition: 'Chuva' } }).weather)
      .toEqual({ temperatureC: null, condition: 'Chuva', rainProbability: null });
    expect(buildDailyBriefing({ ...sources, now: at('01:00') }).weather.rainProbability).toBeNull();
    expect(buildDailyBriefing({ now: at('12:00'), weather: { date: day, rainProbability: 101 } })
      .weather.rainProbability).toBeNull();
  });

  it('ignora blocos de estudo sem intervalo válido', () => {
    const studyWindows = [
      { startTime: '09:00', endTime: '09:00' },
      { startTime: '10:00', endTime: '09:59' },
      { startTime: '25:00', endTime: '26:00' },
    ];
    expect(buildDailyBriefing({ now: at('08:00'), studyWindows }).studyWindow).toBeNull();
  });
});

describe('preferências adaptativas do Hoje', () => {
  const start = at('06:00').getTime();
  const rows = Object.freeze([{ key: 'agenda' }, { key: 'pending' }, { key: 'study' }] as const);

  it('suprime apenas a sugestão dispensada e a libera na fronteira do TTL', () => {
    const feedback = recordSuggestionResponse({}, 'pending', 'dismiss', start);
    const restored = parseAdaptiveFeedback(JSON.stringify(feedback));
    expect(filterSuggestions(rows, restored, start)).toEqual([rows[0], rows[2]]);
    expect(filterSuggestions(rows, restored, start + DISMISS_TTL_MS - 1)).toEqual([rows[0], rows[2]]);
    expect(filterSuggestions(rows, restored, start + DISMISS_TTL_MS)).toEqual(rows);
  });

  it('prioriza preferências de manutenção e edição e respeita a resposta mais recente', () => {
    const dismissed = recordSuggestionResponse({}, 'study', 'dismiss', start);
    const kept = recordSuggestionResponse(dismissed, 'study', 'keep', start + 1);
    const edited = recordSuggestionResponse(kept, 'pending', 'edit', start + 2);
    expect(filterSuggestions(rows, dismissed, start + 2)).toEqual([rows[0], rows[1]]);
    expect(filterSuggestions(rows, kept, start + 2)).toEqual([rows[2], rows[0], rows[1]]);
    expect(filterSuggestions(rows, edited, start + 2)).toEqual([rows[1], rows[2], rows[0]]);
    const dismissedAgain = recordSuggestionResponse(edited, 'study', 'dismiss', start + 3);
    expect(filterSuggestions(rows, dismissedAgain, start + 4)).toEqual([rows[1], rows[0]]);
  });

  it('recupera armazenamento inválido e descarta conteúdo ou chaves de domínio', () => {
    expect(parseAdaptiveFeedback('{')).toEqual({});
    expect(parseAdaptiveFeedback(null)).toEqual({});
    expect(parseAdaptiveFeedback(JSON.stringify({
      finance: { response: 'dismiss', at: start },
      health: { response: 'dismiss', at: start },
      agenda: { response: 'keep', at: -1 },
      pending: { response: 'edit', at: start, title: 'conteúdo privado' },
      study: { response: 'inexistente', at: start },
    }))).toEqual({ pending: { response: 'edit', at: start } });
  });
});
