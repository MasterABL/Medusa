export interface ReadingPlace {
  passageId: string;
  verse: number;
}

export const PRAYER_CATEGORIES = ['Pessoal', 'Família', 'Comunidade', 'Outros'] as const;
export type PrayerCategory = typeof PRAYER_CATEGORIES[number];

export interface PrayerRequest {
  id: string;
  text: string;
  category: PrayerCategory;
  remindOn: string | null;
  answered: boolean;
}

export interface StudyContinuity {
  place: ReadingPlace | null;
  notes: Record<string, string>;
  prayers: PrayerRequest[];
}

export const EMPTY_STUDY_CONTINUITY: StudyContinuity = { place: null, notes: {}, prayers: [] };

export function readingNoteKey({ passageId, verse }: ReadingPlace) {
  return JSON.stringify([passageId, verse]);
}

export function savePassageNote(state: StudyContinuity, place: ReadingPlace, text: string) {
  const notes = { ...state.notes };
  const key = readingNoteKey(place);
  if (text.trim()) notes[key] = text.trim();
  else delete notes[key];
  return { ...state, notes };
}

export function createPrayerRequest(id: string, text: string, category: string, remindOn: string): PrayerRequest | null {
  const prayerCategory = PRAYER_CATEGORIES.find((item) => item === category);
  if (!text.trim() || !prayerCategory) return null;
  if (remindOn) {
    const date = new Date(`${remindOn}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(remindOn) || !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== remindOn) return null;
  }
  return { id, text: text.trim(), category: prayerCategory, remindOn: remindOn || null, answered: false };
}

export function organizePrayers(prayers: PrayerRequest[], today: string) {
  return {
    open: prayers.filter((prayer) => !prayer.answered),
    answered: prayers.filter((prayer) => prayer.answered),
    reminders: prayers.filter((prayer) => !prayer.answered && prayer.remindOn !== null && prayer.remindOn <= today),
  };
}
