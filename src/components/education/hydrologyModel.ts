/** Balanço simplificado de uma chuva curta, sem evaporação ou armazenamento. */
export function rainfallPartition(rainMm: number, infiltrationCapacityMm: number) {
  if (!Number.isFinite(rainMm) || !Number.isFinite(infiltrationCapacityMm) || rainMm < 0 || infiltrationCapacityMm < 0) return null;
  const infiltration = Math.min(rainMm, infiltrationCapacityMm);
  return { infiltration, runoff: rainMm - infiltration };
}
