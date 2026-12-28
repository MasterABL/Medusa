/**
 * Fonte única de data/hora em Horário de Brasília (America/Sao_Paulo).
 * Elimina o bug silencioso das 21h00–23h59 onde `new Date().toISOString().slice(0, 10)`
 * já virava para o dia seguinte em UTC.
 */

const BRT_TZ = 'America/Sao_Paulo';

export function getTodayBrtIso(now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: BRT_TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    const shifted = new Date(now.getTime() - 3 * 3600 * 1000);
    return shifted.toISOString().slice(0, 10);
  }
}

export function getTodayBrtDate(now: Date = new Date()): Date {
  return new Date(`${getTodayBrtIso(now)}T12:00:00`);
}

export function getNowBrtDate(now: Date = new Date()): Date {
  const parts = getNowBrtParts(now);
  return new Date(`${parts.todayIso}T${parts.hhmm}:00`);
}

export function getNowBrtParts(now: Date = new Date()): {
  todayIso: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  hhmm: string;
  dayOfWeek: number; // 0=Dom ... 6=Sab
  currentMonthYm: string;
} {
  const todayIso = getTodayBrtIso(now);
  const [y, m, d] = todayIso.split('-').map(Number);

  let hour = 12;
  let minute = 0;
  try {
    const parts = new Intl.DateTimeFormat('pt-BR', {
      timeZone: BRT_TZ,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);
    hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '12') % 24;
    minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  } catch {
    const shifted = new Date(now.getTime() - 3 * 3600 * 1000);
    hour = shifted.getUTCHours();
    minute = shifted.getUTCMinutes();
  }

  const dayOfWeek = new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay();
  const hhmm = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  return {
    todayIso,
    year: y,
    month: m,
    day: d,
    hour,
    minute,
    hhmm,
    dayOfWeek,
    currentMonthYm: todayIso.slice(0, 7),
  };
}

/**
 * Regra única de mês financeiro padrão compartilhada entre Finanças, Hoje, Progresso e Android:
 * Em Dez/2026 a partir do dia 20, já foca o planejamento de Jan/2027.
 */
export function getDefaultFinanceReferenceMonth(now: Date = new Date()): string {
  const { year, month, day, currentMonthYm } = getNowBrtParts(now);
  if (year === 2026 && month === 12 && day >= 20) {
    return '2027-01';
  }
  return currentMonthYm;
}

export function formatYmShortPt(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  const names = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const label = names[(m || 1) - 1] || 'Mês';
  return `${label}/${String(y || 2027).slice(-2)}`;
}
