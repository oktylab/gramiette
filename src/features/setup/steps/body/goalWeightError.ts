import type { App } from '@/page/app/useApp'
import { leastWeight } from '@/components/goal/leastWeight'
import { SAME_WEIGHT } from '@/rules/energy/goal'
import { bodyRanges, type Draft, isTooLight } from '@/features/setup/draft/draft'
import { rangeText } from './rangeText'

// What a goal weight can be, once it cannot be the one that was typed.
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
  // to the safe side, so that the number named is one that is taken
  const isLosing = goal === 'lose'
  const nearest = fmt.weightValue(isLosing ? weightKg - SAME_WEIGHT : weightKg + SAME_WEIGHT) * 10
  const shown = (isLosing ? Math.floor(nearest) : Math.ceil(nearest)) / 10
  return t(isLosing ? 'goal.most.error' : 'goal.least.error', {
    v: `${fmt.num(shown, 1)} ${fmt.weightUnit}`,
  })
}
