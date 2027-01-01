import { PROGRESS_PROTEIN_MEALS } from '@/frontend/features/progress/config/progress'
import { clamp } from '@/shared/utils/numbers'
import type { HistoryDay } from '@/shared/schemas/diary/history'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ProgressProteinMeals {
  count: number
  goal: number
  per: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function progressProteinMeals(
  days: HistoryDay[],
  weightKg: number | null,
  slots: number,
): ProgressProteinMeals | null {
  const feedings = days.filter(isWhole).flatMap(({ mealProtein, targets }) => {
    const target = targets?.protein
    return weightKg || target ? [proteinFeedings(mealProtein, weightKg, target, slots)] : []
  })
  const last = feedings.at(-1)
  if (!last) return null
  const count = feedings.reduce((sum, feeding) => sum + feeding.count, 0) / feedings.length
  return { count, goal: last.goal, per: last.per }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function proteinFeedings(
  mealProtein: number[],
  weightKg: number | null,
  proteinTarget?: number,
  meals: number = PROGRESS_PROTEIN_MEALS.aDay,
): ProgressProteinMeals {
  const wanted = weightKg
    ? weightKg * PROGRESS_PROTEIN_MEALS.gPerKg
    : (proteinTarget ?? 0) / PROGRESS_PROTEIN_MEALS.aDay
  const per = wanted ? Math.max(PROGRESS_PROTEIN_MEALS.leastG, Math.round(wanted)) : PROGRESS_PROTEIN_MEALS.usualG
  return { per, count: mealProtein.filter((g) => g >= per).length, goal: clamp(meals, 1, PROGRESS_PROTEIN_MEALS.aDay) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isWhole({ logged, incomplete, partial, food }: HistoryDay): boolean {
  return logged && !incomplete && !partial.includes('protein') && (food.energy ?? 0) >= 800
}
