import { MACRO_CODES, type NutrientCode } from '@/shared/enums/nutrients'
import type { MacroTargets } from '@/shared/schemas/energy/targets'
import type { NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'
import { listedNutrients, type StoredOverview } from '@/shared/utils/overview'
import { nutrientTarget } from '@/frontend/utils/nutrients/nutrientTarget'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayAsked {
  totals: NutrientMap
  targets: MacroTargets | null
  overview: StoredOverview
  showMicronutrients: readonly string[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function todayDetailRows({ totals, targets, overview, showMicronutrients }: TodayAsked): NutrientCode[] {
  const last: NutrientCode[] = ['energy', ...MACRO_CODES]
  const chosen = listedNutrients(overview, showMicronutrients).filter((code) => !last.includes(code))
  const codes = new Set<NutrientCode>(['fibre', 'sugars', 'saturated_fat', 'sodium', ...chosen, ...last])
  return [...codes].filter((code) => totals[code] !== undefined || nutrientTarget(targets, code))
}
