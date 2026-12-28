import { square, sum } from '@/domain/numbers'
import type { Amounts } from './amounts'
import { JUDGING } from './referenceData'

// How much the person's own days differ, as a share of the average (SD / mean). Null until there are enough days.
export function variation({ foods, doses }: Amounts, days: number, average: number): number | null {
  if (days < JUDGING.steadyDays || average <= 0) return null
  const valueOn = new Map<string, number>()
  for (const { date, value } of [...foods, ...doses]) valueOn.set(date, (valueOn.get(date) ?? 0) + value)
  const spread = sum([...valueOn.values()].map((value) => square(value - average)))
  const daysWithout = (days - valueOn.size) * square(average)
  return Math.sqrt((spread + daysWithout) / (days - 1)) / average
}
