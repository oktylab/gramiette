import { heightText } from '@/components/body/heightText'
import { leastWeight } from '@/components/energy/leastWeight'
import { kgToLb } from '@/domain/units'
import { type BodyField, bodyRanges, type Draft, isTooLight } from '@/features/setup/draft/draft'
import type { App } from '@/page/app/useApp'
import { leastHealthyKg, SAME_WEIGHT } from '@/rules/energy/plan/goal'

interface Range {
  min: number
  max: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function goalWeightError(
  draft: Pick<Draft, 'goal' | 'weightKg' | 'targetKg' | 'heightCm'>,
  { t, fmt, user }: Pick<App, 't' | 'fmt' | 'user'>,
): string | undefined {
  const { goal, weightKg, targetKg, heightCm } = draft
  if (targetKg === null || weightKg === null) return undefined
  const { min, max } = bodyRanges().weightKg
  if (targetKg < min || targetKg > max)
    return t('setup.range.error', rangeText('weightKg', user.unitSystem === 'imperial'))
  if (heightCm && isTooLight(draft)) return t('goal.weight.least.error', { v: leastWeight(heightCm, fmt) })
  const isLosing = goal === 'lose'
  const nearest = fmt.weightValue(isLosing ? weightKg - SAME_WEIGHT : weightKg + SAME_WEIGHT) * 10
  const shown = (isLosing ? Math.floor(nearest) : Math.ceil(nearest)) / 10
  return t(isLosing ? 'goal.most.error' : 'goal.least.error', {
    v: `${fmt.num(shown, 1)} ${fmt.weightUnit}`,
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function targetRange({ goal, weightKg, heightCm }: Draft): Range {
  const ranges = bodyRanges()
  const now = weightKg ?? ranges.weightKg.min
  if (goal === 'gain') return { min: now + SAME_WEIGHT, max: ranges.weightKg.max }
  const most = now - SAME_WEIGHT
  const least = Math.max(ranges.weightKg.min, leastHealthyKg(heightCm ?? ranges.heightCm.min))
  return { min: Math.min(least, most - 1), max: most }
}
