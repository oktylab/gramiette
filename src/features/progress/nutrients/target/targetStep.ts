export function targetStep(standard: number): number {
  if (standard >= 500) return 50
  if (standard >= 50) return 5
  return standard >= 10 ? 1 : 0.1
}
