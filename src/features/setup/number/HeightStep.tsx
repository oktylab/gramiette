import type { ReactElement } from 'react'
import { HeightField } from '@/components/body/HeightField'
import { CM_PER_IN } from '@/domain/units'
import { bodyRanges, type Draft, type Problem, type SetDraft } from '@/features/setup/draft/draft'
import { useApp } from '@/page/app/useApp'
import { NumberStep } from './NumberStep'
import { rangeText } from './rangeText'
import { UnitChoice } from './UnitChoice'

const FEET = 12

interface HeightStepProps {
  draft: Draft
  set: SetDraft
  problem: Problem | null
}

export function HeightStep({ draft, set, problem }: HeightStepProps): ReactElement {
  const { t, user } = useApp()
  const isImperial = user.unitSystem === 'imperial'
  const { min, max } = bodyRanges().heightCm
  const cm = draft.heightCm ?? min
  const unit = isImperial ? CM_PER_IN : 1
  const title = t('setup.ask.height')
  return (
    <NumberStep
      title={title}
      field="heightCm"
      error={problem?.field === 'heightCm' ? t('setup.range.error', rangeText('heightCm', isImperial)) : undefined}
      ruler={{
        value: cm / unit,
        min: Math.ceil(min / unit),
        max: Math.floor(max / unit),
        step: 1,
        ...(isImperial && { ten: FEET }),
        show: (at) => (isImperial ? `${at / FEET}′` : `${at}`),
      }}
      onChange={(next) => set({ heightCm: next * unit })}
      under={<UnitChoice />}
    >
      <HeightField look="large" isQuiet label={title} cm={cm} onChange={(heightCm) => set({ heightCm })} />
    </NumberStep>
  )
}
