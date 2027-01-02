export function contourRadius(elevation: number) {
  if (!Number.isFinite(elevation) || elevation <= 0.18 || elevation > 4.98) return null;
  return Math.sqrt(-Math.log((elevation - 0.18) / 4.8));
}
export function contourLevels(interval: number) {
  if (!Number.isFinite(interval) || interval < 0.25 || interval > 2) return [];
  return Array.from({length: Math.floor(4.98 / interval)}, (_,i) => {
    const elevation = (i+1)*interval;
    return { elevation, radius: contourRadius(elevation)! };
  });
}
