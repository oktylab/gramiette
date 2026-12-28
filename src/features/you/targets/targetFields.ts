import type { MacroTargets } from '@/domain/targets'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'

export type TargetField = keyof MacroTargets

export const MAIN_TARGETS = ['energy', 'protein', 'carbohydrate', 'fat'] as const
export const MORE_TARGETS = ['fibre', 'sugars', 'saturatedFat', 'sodium', 'water'] as const

export interface TargetUnit {
  unit: string
  digits: 4 | 5
  shown: (stored: number) => number
  stored: (typed: number) => number
}

const same = (value: number): number => value

export const targetName = (field: TargetField, t: T): string =>
  t(`nutrient.${field === 'saturatedFat' ? 'saturated_fat' : field}`)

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
