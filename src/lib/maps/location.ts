export function recent(timestamp?:string, now = Date.now()) {
  const age = now - Date.parse(timestamp || '');
  return age >= 0 && age <= 15 * 60000;
}

export function validOrigin(point?: {latitude:number;longitude:number;updated_at?:string} | null) {
  return !!point && Number.isFinite(point.latitude) && Math.abs(point.latitude)<=90 &&
    Number.isFinite(point.longitude) && Math.abs(point.longitude)<=180 && recent(point.updated_at);
}
