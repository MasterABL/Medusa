import { describe, expect, it } from 'vitest';
import {
  createPrayerRequest, EMPTY_STUDY_CONTINUITY, organizePrayers, readingNoteKey, savePassageNote,
} from '../studyContinuity';

describe('continuidade da leitura', () => {
  const place = { passageId: 'salmo-23', verse: 4 };
  const otherPassage = { passageId: 'filipenses-4', verse: 4 };

  it('mantém anotações distintas para versículos de mesmo número', () => {
    const first = savePassageNote({ ...EMPTY_STUDY_CONTINUITY, place }, place, ' Primeira nota ');
    const second = savePassageNote(first, otherPassage, 'Outra passagem');
    expect(second.place).toEqual(place);
    expect(second.notes).toEqual({
      [readingNoteKey(place)]: 'Primeira nota',
      [readingNoteKey(otherPassage)]: 'Outra passagem',
    });
    expect(EMPTY_STUDY_CONTINUITY.notes).toEqual({});
  });

  it('edita e remove só a anotação selecionada', () => {
    const state = savePassageNote(savePassageNote(EMPTY_STUDY_CONTINUITY, otherPassage, 'Outra'), place, 'Original');
    const edited = savePassageNote(state, place, 'Revisada');
    expect(edited.notes[readingNoteKey(place)]).toBe('Revisada');
    expect(state.notes[readingNoteKey(place)]).toBe('Original');
    expect(savePassageNote(edited, place, '  ').notes).toEqual({ [readingNoteKey(otherPassage)]: 'Outra' });
  });
});

describe('pedidos de oração', () => {
  it('registra a categoria e permite omitir o lembrete', () => {
    expect(createPrayerRequest('1', ' Família reunida ', 'Família', '')).toEqual({
      id: '1', text: 'Família reunida', category: 'Família', remindOn: null, answered: false,
    });
  });

  it.each(['2026-02-29', '2026-04-31', '2026-1-01', '01/01/2026', '2026-13-01'])(
    'rejeita a data inválida %s', (date) => {
      expect(createPrayerRequest('1', 'Pedido', 'Outros', date)).toBeNull();
    },
  );

  it('rejeita categoria desconhecida ou texto em branco e aceita data bissexta', () => {
    expect(createPrayerRequest('1', 'Pedido', 'Desconhecida', '')).toBeNull();
    expect(createPrayerRequest('1', '  ', 'Pessoal', '')).toBeNull();
    expect(createPrayerRequest('1', 'Pedido', 'Pessoal', '2028-02-29')?.remindOn).toBe('2028-02-29');
  });

  it('organiza pedidos em aberto e atendidos e só lembra dos pedidos abertos na data escolhida ou depois', () => {
    const prior = createPrayerRequest('1', 'Anterior', 'Pessoal', '2026-12-28')!;
    const today = createPrayerRequest('2', 'Hoje', 'Outros', '2026-12-29')!;
    const later = createPrayerRequest('3', 'Futuro', 'Comunidade', '2027-01-01')!;
    const noDate = createPrayerRequest('4', 'Sem data', 'Família', '')!;
    const answered = { ...today, id: '5', answered: true };
    expect(organizePrayers([prior, today, later, noDate, answered], '2026-12-29')).toEqual({
      open: [prior, today, later, noDate],
      answered: [answered],
      reminders: [prior, today],
    });
  });
});
