export interface Weighed {
  date: string
  value: number
}

// Of a day: the last weigh-in before it or on it, and before the first one that first one. The oldest stand first.
export function weightOn(weights: Weighed[], date: string): number | null {
  return (weights.findLast((weight) => weight.date <= date) ?? weights[0])?.value ?? null
}
