import type { ReactElement } from 'react'
import { WeightField } from '@/components/body/WeightField'
import { kgToLb, lbToKg } from '@/domain/units'
import { bodyRanges, type Draft, type Problem, type SetDraft } from '@/features/setup/draft/draft'
import { useApp } from '@/page/app/useApp'
import { HALF } from './BodyNumber.const'
import { goalWeightError } from './goalWeightError'
import { NumberStep } from './NumberStep'
import { rangeText } from './rangeText'
import { targetRange } from './targetRange'
import { UnitChoice } from './UnitChoice'

interface WeightStepProps {
  /** the weight they want, not the one they have */
  isTarget: boolean
  draft: Draft
  set: SetDraft
  problem: Problem | null
}

export function WeightStep({ isTarget, draft, set, problem }: WeightStepProps): ReactElement {
  const app = useApp()
  const { t, user } = app
  const isImperial = user.unitSystem === 'imperial'
  const field = isTarget ? 'targetKg' : 'weightKg'
  const usual = bodyRanges().weightKg
  const { min, max } = isTarget ? targetRange(draft) : usual
  const kg = draft[field] ?? usual.min
  const title = t(isTarget ? 'setup.ask.target' : 'setup.ask.weight')
  const inUnit = (one: number): number => (isImperial ? kgToLb(one) : one)
  const step = isImperial ? 1 : HALF
  const put = (next: number | null): void => set({ [field]: next })
  function problemText(): string | undefined {
    return isTarget ? goalWeightError(draft, app) : t('setup.range.error', rangeText('weightKg', isImperial))
  }
  return (
    <NumberStep
      title={title}
      field={field}
      error={problem?.field === field ? problemText() : undefined}
      ruler={{
        value: inUnit(kg),
        min: Math.ceil(inUnit(min) / step) * step,
        max: Math.floor(inUnit(max) / step) * step,
        step,
        show: String,
      }}
      onChange={(next) => put(isImperial ? lbToKg(next) : next)}
      under={isTarget ? undefined : <UnitChoice />}
    >
      <WeightField look="large" label={title} kg={kg} onChange={put} />
    </NumberStep>
  )
}
