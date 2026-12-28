import type { NutrientCode } from '@/domain/nutrients'
import type { MacroTargets } from '@/domain/targets'

type Targets = Readonly<Partial<Record<string, number>>>

// The targets have one name of their own: saturatedFat.
export function targetOf(targets: MacroTargets | null, code: NutrientCode): number | undefined {
  const byName: Targets = { ...targets }
  return byName[code === 'saturated_fat' ? 'saturatedFat' : code]
}
