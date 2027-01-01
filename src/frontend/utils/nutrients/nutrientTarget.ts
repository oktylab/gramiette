import type { NutrientCode } from '@/shared/enums/nutrients'
import type { MacroTargets } from '@/shared/schemas/energy/targets'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function nutrientTarget(targets: MacroTargets | null, code: NutrientCode): number | undefined {
  const byName: Readonly<Partial<Record<string, number>>> = { ...targets }
  return byName[code === 'saturated_fat' ? 'saturatedFat' : code]
}
