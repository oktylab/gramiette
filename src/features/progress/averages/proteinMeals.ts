import type { HistoryDay } from '@/features/progress/history/useHistory'
import { proteinFeedings } from '@/rules/energy/targets/feedings'

const LEAST_OF_A_DAY = 800

export interface ProteinMeals {
  count: number
  goal: number
  per: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function proteinMeals(days: HistoryDay[], weightKg: number | null, slots: number): ProteinMeals | null {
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
function isWhole({ logged, incomplete, partial, food }: HistoryDay): boolean {
  return logged && !incomplete && !partial.includes('protein') && (food.energy ?? 0) >= LEAST_OF_A_DAY
}
