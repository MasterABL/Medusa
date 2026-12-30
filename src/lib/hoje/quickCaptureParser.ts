import { getTodayBrtIso } from '@/lib/dateBrt';

export type QuickCapture =
  | { kind: 'task'; title: string; dueDate: string | null }
  | { kind: 'appointment'; title: string; date: string | null; startTime: string | null }
  | { kind: 'idea'; title: string };

const PREFIX = /^(ideia|tarefa|compromisso)(?=\s|:|$)\s*:?\s*/i;
const DATE_PATTERN = String.raw`(?:depois de amanh[ãa]|amanh[ãa]|hoje|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4})`;
const TIME_PATTERN = String.raw`\d{1,2}(?:h[ \t]*(?:\d{2})?|:\d{2}| horas?(?: e \d{1,2}(?: minutos?)?)?)`;
const SCHEDULE = String.raw`(?:(?<date>${DATE_PATTERN})(?:\s+(?:[àa]s\s+)?(?<time>${TIME_PATTERN}))?|(?<timeOnly>${TIME_PATTERN}))`;
const SUFFIX = new RegExp(String.raw`(?:^|\s+)(?:(?:[àa]s|para|em)\s+)?${SCHEDULE}[.!]?$`, 'i');
const LEADING = new RegExp(String.raw`^${SCHEDULE}(?=\s|[,;]|$)[,;]?\s*`, 'i');

function parseDate(token: string, now: Date): string | null {
  const word = token.toLowerCase().replace('ã', 'a');
  if (word === 'hoje') return getTodayBrtIso(now);
  if (word === 'amanha' || word === 'depois de amanha') {
    const day = new Date(`${getTodayBrtIso(now)}T00:00:00Z`);
    day.setUTCDate(day.getUTCDate() + (word === 'amanha' ? 1 : 2));
    return day.toISOString().slice(0, 10);
  }

  const [day, month, year] = token.split('/');
  const iso = year ? `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}` : token;
  const date = new Date(`${iso}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : null;
}

function parseTime(token: string): string | null {
  const [hour, minute = '0'] = token.match(/\d+/g) ?? [];
  if (!hour || Number(hour) > 23 || Number(minute) > 59) return null;
  return `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`;
}

export function parseQuickCapture(input: string, now: Date): QuickCapture | null {
  const text = input.trim().replace(/\s+/g, ' ');
  const prefix = text.match(PREFIX);
  const explicitKind = prefix?.[1].toLowerCase();
  const content = text.slice(prefix?.[0].length ?? 0).trim();
  if (!content) return null;
  if (explicitKind === 'ideia') return { kind: 'idea', title: content };

  const trailing = content.match(SUFFIX);
  const beforeTrailing = trailing ? content.slice(0, trailing.index).trim() : content;
  const leading = trailing?.groups?.date ? null : beforeTrailing.match(LEADING);
  const leadingDate = leading?.groups?.date && !leading.groups.time ? leading.groups.date : undefined;
  const dateToken = trailing ? trailing.groups?.date ?? leadingDate : leading?.groups?.date;
  const timeToken = trailing
    ? trailing.groups?.time ?? trailing.groups?.timeOnly
    : leading?.groups?.time ?? leading?.groups?.timeOnly;
  const date = dateToken ? parseDate(dateToken, now) : null;
  const startTime = timeToken ? parseTime(timeToken) : null;
  const title = beforeTrailing.slice(!trailing || leadingDate ? leading?.[0].length ?? 0 : 0);
  const valid = (!dateToken || date !== null) && (!timeToken || startTime !== null)
    && !(timeToken && trailing && /\bpor$/i.test(title));
  if (explicitKind === 'compromisso' || (explicitKind !== 'tarefa' && valid && startTime)) {
    return { kind: 'appointment', title: valid ? title : content, date: valid ? date : null, startTime: valid ? startTime : null };
  }
  return { kind: 'task', title: valid && date && !timeToken && title ? title : content, dueDate: valid ? date : null };
}
