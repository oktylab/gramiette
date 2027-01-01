import { LOGGING } from '@/shared/config/energy/logging'
import type { ListedDay } from '@/shared/schemas/diary/days'
import type { NutrientHistory } from '@/shared/schemas/nutrients/nutrients'
import type { DayRange } from '@/shared/schemas/profile/fields'
import { addDays, eachDate } from '@/shared/utils/days'
import { hundredths, square, sum } from '@/shared/utils/numbers'
import type { NutrientCode } from '@/shared/enums/nutrients'
import { countedDays, type EatenDay } from '@/backend/utils/diary/countedDays'
import { lowDays } from '@/backend/utils/energy/lowDays'
import { type Amounts, amountsOf, amountsOn, type EatenFood } from './eatenAmounts'
import { JUDGING } from '@/shared/config/nutrients/nutrients'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withRunUp({ from, to }: DayRange): DayRange {
  return { from: addDays(from, -LOGGING.usualDays), to }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function finishedDays(
  { eaten, said }: { eaten: EatenDay[]; said: ListedDay[] },
  { from, today }: { from: string; today: string },
  lowDayShare: number,
  targetOn: (date: string) => number | undefined,
): Set<string> {
  const { counted, unsaid } = countedDays(eaten, said, today)
  const low = new Set(lowDays(counted, unsaid, lowDayShare, targetOn).map(({ date }) => date))
  return new Set([...counted.keys()].filter((date) => date >= from && !low.has(date)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function nutrientDays(
  code: NutrientCode,
  logged: EatenFood[],
  finished: Set<string>,
  { from, to }: DayRange,
): NutrientHistory['days'] {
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
