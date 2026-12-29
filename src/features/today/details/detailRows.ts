import { listedNutrients, type StoredOverview } from '@/config/overviewLayout'
import type { NutrientCode, NutrientMap } from '@/domain/nutrients'
import type { MacroTargets } from '@/domain/targets'
import { targetOf } from '@/features/today/overview/targetOf'

interface Shown {
  totals: NutrientMap
  targets: MacroTargets | null
  overview: StoredOverview
  showMicronutrients: readonly string[]
}

const FIRST: NutrientCode[] = ['fibre', 'sugars', 'saturated_fat', 'sodium']
// The card the details open from shows them already.
const LAST: NutrientCode[] = ['energy', 'protein', 'carbohydrate', 'fat']

// Each nutrient once, and none that is neither in the food nor a goal.
export function detailRows({ totals, targets, overview, showMicronutrients }: Shown): NutrientCode[] {
  const chosen = listedNutrients(overview, showMicronutrients).filter((code) => !LAST.includes(code))
  return [...new Set([...FIRST, ...chosen, ...LAST])].filter(
    (code) => totals[code] !== undefined || targetOf(targets, code),
  )
}
