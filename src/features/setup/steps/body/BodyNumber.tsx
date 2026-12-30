import type { ReactElement } from 'react'
import type { Draft, Problem, SetDraft } from '@/features/setup/draft/draft'
import { startOf } from '@/features/setup/draft/startOf'
import { BirthStep } from './BirthStep'
import { HeightStep } from './HeightStep'
import { WeightStep } from './WeightStep'

interface BodyNumberProps {
  step: 'birth' | 'height' | 'weight' | 'target'
  draft: Draft
  set: SetDraft
  problem: Problem | null
}

// Birth year, height, weight and the goal weight: the same question four times, begun with a usual answer.
export function BodyNumber({ step, draft, set, problem }: BodyNumberProps): ReactElement {
  const shown = { ...draft, ...startOf(step, draft) }
  if (step === 'birth') return <BirthStep draft={shown} set={set} problem={problem} />
  if (step === 'height') return <HeightStep draft={shown} set={set} problem={problem} />
  return <WeightStep key={step} isTarget={step === 'target'} draft={shown} set={set} problem={problem} />
}
