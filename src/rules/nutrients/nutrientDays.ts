import { addDays, eachDate } from '@/domain/days'
import { hundredths, square, sum } from '@/domain/numbers'
import type { NutrientCode } from '@/domain/nutrients'
import { countedDays, type EatenDay, type SaidDay } from '@/rules/days/countedDays'
import { lowDays } from '@/rules/energy/estimate/lowDays'
import { type Amounts, amountsOf, amountsOn, type LoggedFood } from './eatenAmounts'
import { JUDGING } from './referenceData'

const RUN_UP = 14

interface DailyAverage {
  average: number
  coverage: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function dailyAverage({ foods, energy }: Amounts, days: number): DailyAverage {
  const kcal = sum(energy.map((food) => food.kcal))
  return {
    average: days ? sum(foods.map(({ value }) => value)) / days : 0,
    coverage: kcal > 0 ? sum(foods.map((food) => food.kcal)) / kcal : 0,
  }
}

export interface Range {
  from: string
  to: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withRunUp({ from, to }: Range): Range {
  return { from: addDays(from, -RUN_UP), to }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function finishedDays(
  { eaten, said }: { eaten: EatenDay[]; said: SaidDay[] },
  { from, today }: { from: string; today: string },
  lowDayShare: number,
  targetOn: (date: string) => number | undefined,
): Set<string> {
  const { counted, unsaid } = countedDays(eaten, said, today)
  const low = new Set(lowDays(counted, unsaid, lowDayShare, targetOn).map(({ date }) => date))
  return new Set([...counted.keys()].filter((date) => date >= from && !low.has(date)))
}

interface NutrientDay {
  date: string
  logged: boolean
  finished: boolean
  amount: number | null
  partial: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function nutrientDays(
  code: NutrientCode,
  logged: LoggedFood[],
  finished: Set<string>,
  { from, to }: Range,
): NutrientDay[] {
  const amounts = amountsOf(code, logged)
  return eachDate(from, to).map((date) => {
    const { foods, energy } = amountsOn(new Set([date]), amounts)
    return {
      date,
      logged: energy.length > 0,
      finished: finished.has(date),
      amount: foods.length ? hundredths(sum(foods.map(({ value }) => value))) : null,
      partial: foods.length < energy.length,
    }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function variation({ foods }: Amounts, days: number, average: number): number | null {
  if (days < JUDGING.steadyDays || average <= 0) return null
  const valueOn = new Map<string, number>()
  for (const { date, value } of foods) valueOn.set(date, (valueOn.get(date) ?? 0) + value)
  const spread = sum([...valueOn.values()].map((value) => square(value - average)))
  const daysWithout = (days - valueOn.size) * square(average)
  return Math.sqrt((spread + daysWithout) / (days - 1)) / average
}
