import { NUTRIENT_CODES, type NutrientMap } from '@/domain/nutrients'

// A nutrient a day does not have counts as none of it.
export function meanOfDays(days: NutrientMap[]): NutrientMap {
  const mean: NutrientMap = {}
  for (const code of NUTRIENT_CODES) {
    const known = days.flatMap((day) => day[code] ?? [])
    if (known.length === 0) continue
    const sum = known.reduce((total, value) => total + value, 0)
    // an average is not more exact than whole kcal and one decimal of the rest
    mean[code] = roundedNutrient(code, sum / days.length)
  }
  return mean
}

export const roundedNutrient = (code: string, value: number): number =>
  code === 'energy' ? Math.round(value) : Math.round(value * 10) / 10
