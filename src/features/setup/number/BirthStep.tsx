import type { ReactElement } from 'react'
import { NumberField } from '@/components/ui'
import { bodyRanges, type Draft, type Problem, type SetDraft } from '@/features/setup/draft/draft'
import { useApp } from '@/page/app/useApp'
import { NumberStep } from './NumberStep'
import { rangeText } from './rangeText'

interface BirthStepProps {
  draft: Draft
  set: SetDraft
  problem: Problem | null
}

export function BirthStep({ draft, set, problem }: BirthStepProps): ReactElement {
  const { t } = useApp()
  const range = bodyRanges().birthYear
  const year = draft.birthYear ?? range.min
  const title = t('setup.ask.birth')
  const put = (birthYear: number | null): void => set({ birthYear })
  return (
    <NumberStep
      title={title}
      field="birthYear"
      error={problem?.field === 'birthYear' ? t('setup.range.error', rangeText('birthYear', false)) : undefined}
      ruler={{ value: year, ...range, step: 1, show: String }}
      onChange={put}
    >
      <NumberField look="large" label={title} value={year} onChange={put} />
    </NumberStep>
  )
}
