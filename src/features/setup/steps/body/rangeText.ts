import { heightText } from '@/components/body/heightText'
import { kgToLb } from '@/domain/units'
import { type BodyField, bodyRanges } from '@/features/setup/draft/draft'

// What a field can hold, in the units of the person. The unit stands after the second number where that is enough.
export function rangeText(field: Exclude<BodyField, 'sex'>, isImperial: boolean): { min: string; max: string } {
  const { min, max } = bodyRanges()[field]
  if (field === 'heightCm') {
    return { min: isImperial ? heightText(min, true) : `${min}`, max: heightText(max, isImperial) }
  }
  if (field === 'birthYear') return { min: `${min}`, max: `${max}` }
  return isImperial
    ? { min: `${Math.round(kgToLb(min))}`, max: `${Math.round(kgToLb(max))} lb` }
    : { min: `${min}`, max: `${max} kg` }
}
