import type { Reading } from '@/contracts/readings'

// What somebody weighed on a day or last before it, from where the next number is close.
export function weightBefore(weights: Reading[], date: string): number | null {
  return (weights.findLast((one) => one.date <= date) ?? weights[0])?.value ?? null
}
