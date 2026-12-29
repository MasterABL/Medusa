/**
 * Google Calendar sync stores local timestamps without an explicit timezone.
 * Interpret those values as America/Sao_Paulo (BRT), while preserving timestamps
 * that already carry an offset or UTC marker.
 */
export function parseEventMinutesBrt(iso?: string | null): number | null {
  if (!iso || !iso.includes('T')) return null;
  const normalizedIso = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : `${iso}-03:00`;
  const d = new Date(normalizedIso);
  if (Number.isNaN(d.getTime())) return null;
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
  const [hh, mm] = fmt.split(':').map(Number);
  return (Number.isFinite(hh) ? hh : 0) * 60 + (Number.isFinite(mm) ? mm : 0);
}
