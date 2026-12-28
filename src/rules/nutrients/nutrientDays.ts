import { eachDate } from '@/domain/days'
import { hundredths, sum } from '@/domain/numbers'
import type { NutrientCode } from '@/domain/nutrients'
import { amountsOf, amountsOn, type Logged } from './amounts'
import type { Range } from './finishedDays'

export interface NutrientDay {
  date: string
  logged: boolean
  finished: boolean
  /** null when no food of the day states it: unknown, not zero */
  food: number | null
  supplements: number
  /** some of the day's food does not state it, so the day is a minimum */
  partial: boolean
}

export function nutrientDays(
  code: NutrientCode,
  logged: Logged,
  finished: Set<string>,
  { from, to }: Range,
): NutrientDay[] {
  const amounts = amountsOf(code, logged)
  return eachDate(from, to).map((date) => {
    const { foods, doses, energy } = amountsOn(new Set([date]), amounts)
    return {
      date,
      logged: energy.length > 0,
      finished: finished.has(date),
      food: foods.length ? hundredths(sum(foods.map(({ value }) => value))) : null,
      supplements: hundredths(sum(doses.map(({ value }) => value))),
      partial: foods.length < energy.length,
    }
  })
}
