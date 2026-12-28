import { sum } from '@/domain/numbers'
import type { Amounts } from './amounts'

export interface DailyAverage {
  food: number
  supplements: number
  /** share of the energy eaten whose food states the nutrient, 0 to 1 */
  coverage: number
}

export function dailyAverage({ foods, doses, energy }: Amounts, days: number): DailyAverage {
  const kcal = sum(energy.map((food) => food.kcal))
  const aDay = (values: number[]): number => (days ? sum(values) / days : 0)
  return {
    food: aDay(foods.map(({ value }) => value)),
    supplements: aDay(doses.map(({ value }) => value)),
    coverage: kcal > 0 ? sum(foods.map((food) => food.kcal)) / kcal : 0,
  }
}
