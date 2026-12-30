import type { Reading } from '@/contracts/readings'

export function weightBefore(weights: Reading[], date: string): number | null {
  return (weights.findLast((one) => one.date <= date) ?? weights[0])?.value ?? null
}
