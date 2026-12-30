import { listedNutrients, type StoredOverview } from '@/config/settings/overview'
import type { NutrientCode, NutrientMap } from '@/domain/nutrients'
import { type MacroTargets, targetOf } from '@/domain/targets'

const FIRST: NutrientCode[] = ['fibre', 'sugars', 'saturated_fat', 'sodium']

const LAST: NutrientCode[] = ['energy', 'protein', 'carbohydrate', 'fat']

interface Shown {
  totals: NutrientMap
  targets: MacroTargets | null
  overview: StoredOverview
  showMicronutrients: readonly string[]
}

export function detailRows({ totals, targets, overview, showMicronutrients }: Shown): NutrientCode[] {
  const chosen = listedNutrients(overview, showMicronutrients).filter((code) => !LAST.includes(code))
  return [...new Set([...FIRST, ...chosen, ...LAST])].filter(
    (code) => totals[code] !== undefined || targetOf(targets, code),
  )
}
