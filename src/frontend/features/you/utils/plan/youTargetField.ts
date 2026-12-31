import { type YOU_PLAN_TARGETS } from '@/frontend/features/you/config/youPlan'
import type { MacroTargets } from '@/shared/schemas/energy/targets'
import { LIMITS } from '@/shared/config/energy/limits'
import { PACE } from '@/shared/config/energy/pace'
import type { AutoSpec } from '@/shared/utils/defineSettings'
import { inUnits } from '@/frontend/features/you/utils/settings/youInUnits'
import type { T } from '@/shared/i18n/language/translator'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type YouTargetField = keyof MacroTargets

export type YouMainTarget = (typeof YOU_PLAN_TARGETS.main)[number]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TargetUnit {
  unit: string
  shown: (stored: number) => number
  stored: (typed: number) => number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function targetName(field: YouTargetField, t: T): string {
  return t(`nutrient.${field === 'saturatedFat' ? 'saturated_fat' : field}`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function unitOf(field: YouTargetField, fmt: FormatFmt): TargetUnit {
  if (field === 'energy')
    return {
      unit: fmt.energyUnit,
      shown: (kcal) => Math.round(fmt.energyValue(kcal)),
      stored: (typed) => typed / fmt.energyValue(1),
    }
  if (field === 'water')
    return { unit: fmt.volumeUnit, shown: fmt.fromMl, stored: (typed) => Math.round(fmt.toMl(typed)) }
  const same = { shown: (value: number): number => value, stored: (value: number): number => value }
  if (field === 'sodium') return { unit: 'mg', ...same }
  return { unit: 'g', ...same }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function specOf(field: YouMainTarget, fmt: FormatFmt): AutoSpec {
  const auto = { kind: 'auto', default: null, min: 0, digits: 0 } as const
  if (field === 'energy') {
    const { least, most } = { least: LIMITS.leastKcal, most: PACE.own.mostKcal }
    const show = fmt.energyValue(1)
    return { ...auto, min: least, max: most, step: 50, show, unit: fmt.energyUnit, wiki: 'daily-burn' }
  }
  if (field === 'water') return inUnits({ ...auto, max: 10_000, step: 100, unit: 'ml', wiki: 'water' }, fmt)
  const wiki = { protein: 'protein', carbohydrate: 'carbohydrates', fat: 'dietary-fat' }[field]
  return { ...auto, max: 1000, step: 5, unit: 'g', wiki }
}
