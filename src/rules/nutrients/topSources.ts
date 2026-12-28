import { hundredths, sum } from '@/domain/numbers'
import type { Amounts } from './amounts'

export interface Source {
  name: string
  /** of all that was eaten and taken, 0 to 1 */
  share: number
}

const SHOWN = 3

export function topSources({ foods, doses }: Amounts): Source[] {
  const all = [...foods, ...doses]
  const total = sum(all.map(({ value }) => value))
  const valueOf = new Map<string, number>()
  for (const { name, value } of all) if (value > 0) valueOf.set(name, (valueOf.get(name) ?? 0) + value)
  return [...valueOf]
    .sort(([, a], [, b]) => b - a)
    .slice(0, SHOWN)
    .map(([name, value]) => ({ name, share: hundredths(value / total) }))
}
