import { sum } from '@/domain/numbers'
import type { Amounts } from './amounts'

export interface DailyAverage {
  average: number
  /** share of the energy eaten whose food states the nutrient, 0 to 1 */
  coverage: number
}

export function dailyAverage({ foods, energy }: Amounts, days: number): DailyAverage {
  const kcal = sum(energy.map((food) => food.kcal))
  return {
    average: days ? sum(foods.map(({ value }) => value)) / days : 0,
    coverage: kcal > 0 ? sum(foods.map((food) => food.kcal)) / kcal : 0,
  }
}
