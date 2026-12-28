import {getTodayBrtIso} from './dateBrt';

export function activeWindow(dates: string[], today = getTodayBrtIso()) {
  const end = Date.parse(today + 'T12:00:00-03:00');
  return Array.from(new Set(dates)).filter(day => {
    const age = end - Date.parse(day + 'T12:00:00-03:00');
    return age >= 0 && age < 28 * 86400000;
  }).sort();
}

export function progressIndex(water:number|null, education:number|null, days:number|null, invoices:number|null) {
  if (water === null || education === null || days === null) return null;
  const base = water * 3 + education * 3 + days * 2;
  return Math.round(invoices === null ? base / 8 : (base + invoices * 2) / 10);
}

export function studyFields<T extends {aacHoras:number;updatedAt?:string;studyTimeline?:unknown}>(profile:T) {
  return {aacHoras:profile.aacHoras,updatedAt:profile.updatedAt,studyTimeline:profile.studyTimeline as T['studyTimeline']};
}

export function mergeStudyProfile<T extends {
  aacHoras: number;
  updatedAt?: string;
  studyTimeline?: unknown;
}>(local: T, remote: Partial<T> | null, editedWhileLoading: boolean) {
  const localTime = Date.parse(local.updatedAt ?? '') || 0;
  const remoteTime = Date.parse(remote?.updatedAt ?? '') || 0;
  const pending = editedWhileLoading || localTime > remoteTime;
  return {
    profile: { ...local, ...remote, ...(pending ? studyFields(local) : {}) },
    pending,
  };
}
