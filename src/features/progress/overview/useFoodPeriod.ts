import { useStoredChoice } from '@/page/storage/useStoredChoice'

export const FOOD_PERIODS = ['7', '30', '90', '365'] as const
export type FoodPeriod = (typeof FOOD_PERIODS)[number]

// Energy and the average day share it.
export function useFoodPeriod(): [FoodPeriod, (period: FoodPeriod) => void] {
  return useStoredChoice('app-energy-period', FOOD_PERIODS, '30')
}
