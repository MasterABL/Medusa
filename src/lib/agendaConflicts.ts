// Half-open intervals. Back-to-back commitments do not overlap.
export function nextConflict(events: { start: number; end: number; title: string }[], now: number) {
  const timed = events.filter(e => e.end > now && e.end > e.start).sort((a,b) => a.start - b.start);
  for (let i=1; i<timed.length; i++) {
    const a = timed[i-1], b = timed[i];
    if (a.end > b.start) return { first:a.title, second:b.title };
  }
  return null;
}
