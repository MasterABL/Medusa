export const stretchCm = (force: number, stiffness: number) => force * 100 / stiffness;
export const curveY = (a: number, x: number, h: number) => x === h ? 0 : a * (x - h) ** 2;

export function lessonLab(topic: string) {
  if (/hooke|força elástica|molas?\b/i.test(topic)) return 'spring';
  if (/parábola|quadrática|funç[aã]o (?:do )?(?:2[º°]?|segundo) grau/i.test(topic)) return 'curve';
  return null;
}
