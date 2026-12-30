import { clamp } from '@/domain/numbers'

const G_PER_KG = 0.4

const LEAST_G = 20

const FEEDINGS_A_DAY = 4

const USUAL_G = 25

interface Feedings {
  per: number
  count: number
  goal: number
}

export function proteinFeedings(
  mealProtein: number[],
  weightKg: number | null,
  proteinTarget?: number,
  meals = FEEDINGS_A_DAY,
): Feedings {
  const wanted = weightKg ? weightKg * G_PER_KG : (proteinTarget ?? 0) / FEEDINGS_A_DAY
  const per = wanted ? Math.max(LEAST_G, Math.round(wanted)) : USUAL_G
  return { per, count: mealProtein.filter((g) => g >= per).length, goal: clamp(meals, 1, FEEDINGS_A_DAY) }
}
