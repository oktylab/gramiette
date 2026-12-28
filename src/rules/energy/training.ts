import { clamp } from '@/domain/numbers'

// A meal feeds the muscles from 0.4 g of protein per kg of body weight on (Schoenfeld and Aragon 2018), and from 20 g.
const G_PER_KG = 0.4
const LEAST_G = 20
const FEEDINGS_A_DAY = 4
// Of somebody with neither a weight nor a target.
const USUAL_G = 25

interface Feedings {
  /** from how many grams on a meal counts */
  per: number
  count: number
  goal: number
}

// A nudge and no rule: more in one meal is not lost (Trommelen 2023). With fewer meals in the diary the goal is as many.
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
