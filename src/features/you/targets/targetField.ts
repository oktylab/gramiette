import { LIMITS } from '@/config/energy/limits'
import { OWN_PACE } from '@/config/goals'
import type { AutoSpec } from '@/config/settings/define'
import type { MacroTargets } from '@/domain/targets'
import { inUnits } from '@/features/you/setting/inUnits'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/makeFormat'

export const MAIN_TARGETS = ['energy', 'protein', 'carbohydrate', 'fat', 'water'] as const

export const MORE_TARGETS = ['fibre', 'sugars', 'saturatedFat', 'sodium'] as const

export type TargetField = keyof MacroTargets

export type MainTarget = (typeof MAIN_TARGETS)[number]

interface TargetUnit {
  unit: string
  shown: (stored: number) => number
  stored: (typed: number) => number
}

const same = (value: number): number => value

export const targetName = (field: TargetField, t: T): string =>
  t(`nutrient.${field === 'saturatedFat' ? 'saturated_fat' : field}`)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function unitOf(field: TargetField, fmt: Fmt): TargetUnit {
  if (field === 'energy')
    return {
      unit: fmt.energyUnit,
      shown: (kcal) => Math.round(fmt.energyValue(kcal)),
      stored: (typed) => typed / fmt.energyValue(1),
    }
  if (field === 'water')
    return { unit: fmt.volumeUnit, shown: fmt.fromMl, stored: (typed) => Math.round(fmt.toMl(typed)) }
  if (field === 'sodium') return { unit: 'mg', shown: same, stored: same }
  return { unit: 'g', shown: same, stored: same }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
