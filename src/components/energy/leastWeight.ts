import type { Fmt } from '@/page/format/makeFormat'
import { leastHealthyKg } from '@/rules/energy/plan/goal'

const TENTHS = 10

export function leastWeight(heightCm: number, fmt: Fmt): string {
  return `${fmt.num(Math.ceil(fmt.weightValue(leastHealthyKg(heightCm)) * TENTHS) / TENTHS, 1)} ${fmt.weightUnit}`
}
