import { inUnits } from '@/components/settings/registry'
import { LIMITS } from '@/config/energy/limits'
import type { AutoSpec } from '@/config/settings/define'
import { OWN_PACE } from '@/config/goals'
import type { MacroTargets } from '@/domain/targets'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'

export type TargetField = keyof MacroTargets

export const MAIN_TARGETS = ['energy', 'protein', 'carbohydrate', 'fat', 'water'] as const
export const MORE_TARGETS = ['fibre', 'sugars', 'saturatedFat', 'sodium'] as const
export type MainTarget = (typeof MAIN_TARGETS)[number]

export interface TargetUnit {
  unit: string
  digits: 4 | 5
  shown: (stored: number) => number
  stored: (typed: number) => number
}

const same = (value: number): number => value

export const targetName = (field: TargetField, t: T): string =>
  t(`nutrient.${field === 'saturatedFat' ? 'saturated_fat' : field}`)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Energy and drinks are typed in the person's units, the rest in g and mg.
export function unitOf(field: TargetField, fmt: Fmt): TargetUnit {
  if (field === 'energy')
    return {
      unit: fmt.energyUnit,
      digits: 5,
      shown: (kcal) => Math.round(fmt.energyValue(kcal)),
      stored: (typed) => typed / fmt.energyValue(1),
    }
  if (field === 'water')
    return { unit: fmt.volumeUnit, digits: 5, shown: fmt.fromMl, stored: (typed) => Math.round(fmt.toMl(typed)) }
  if (field === 'sodium') return { unit: 'mg', digits: 5, shown: same, stored: same }
  return { unit: 'g', digits: 4, shown: same, stored: same }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The most and the step of each number that a sheet changes, in the person's units.
export function specOf(field: MainTarget, fmt: Fmt): AutoSpec {
  const auto = { kind: 'auto', default: null, min: 0, digits: 0 } as const
  if (field === 'energy') {
    const { least, most } = { least: LIMITS.leastKcal, most: OWN_PACE.mostKcal }
    const show = fmt.energyValue(1)
    return { ...auto, min: least, max: most, step: 50, show, unit: fmt.energyUnit, wiki: 'daily-burn' }
  }
  if (field === 'water') return inUnits({ ...auto, max: 10_000, step: 100, unit: 'ml', wiki: 'water' }, fmt)
  const wiki = { protein: 'protein', carbohydrate: 'carbohydrates', fat: 'dietary-fat' }[field]
  return { ...auto, max: 1000, step: 5, unit: 'g', wiki }
}
