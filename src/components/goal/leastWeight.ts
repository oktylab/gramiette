import type { Fmt } from '@/page/format/format'
import { leastHealthyKg } from '@/rules/energy/goal'

// The lightest goal weight for a height, to the safe side, so that the number named is one that is taken.
export function leastWeight(heightCm: number, fmt: Fmt): string {
  return `${fmt.num(Math.ceil(fmt.weightValue(leastHealthyKg(heightCm)) * 10) / 10, 1)} ${fmt.weightUnit}`
}
