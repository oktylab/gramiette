export interface Weighed {
  date: string
  value: number
}

export function weightOn(weights: Weighed[], date: string): number | null {
  return (weights.findLast((weight) => weight.date <= date) ?? weights[0])?.value ?? null
}
