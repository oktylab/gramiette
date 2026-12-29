import type { HistoryDay } from '@/features/progress/data/useHistory'
import { proteinFeedings } from '@/rules/energy/training'

// kcal. Below this a day was hardly written down, whatever it says.
const LEAST_OF_A_DAY = 800

export interface ProteinMeals {
  /** a day, on average */
  count: number
  goal: number
  /** g of protein that make a meal count */
  per: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How many meals of a day brought enough protein, over the days that were written down in full.
export function proteinMeals(days: HistoryDay[], weightKg: number | null, slots: number): ProteinMeals | null {
  const feedings = days.filter(isWhole).flatMap(({ mealProtein, targets }) => {
    const target = targets?.protein
    // Without a weight or a target there is no "enough".
    return weightKg || target ? [proteinFeedings(mealProtein, weightKg, target, slots)] : []
  })
  const last = feedings.at(-1)
  if (!last) return null
  const count = feedings.reduce((sum, feeding) => sum + feeding.count, 0) / feedings.length
  return { count, goal: last.goal, per: last.per }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isWhole({ logged, incomplete, partial, food }: HistoryDay): boolean {
  return logged && !incomplete && !partial.includes('protein') && (food.energy ?? 0) >= LEAST_OF_A_DAY
}
