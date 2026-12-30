import type { ReactElement } from 'react'
import { type Draft, type Problem, type SetDraft, startOf } from '@/features/setup/draft/draft'
import { BirthStep } from './BirthStep'
import { HeightStep } from './HeightStep'
import { WeightStep } from './WeightStep'

interface BodyNumberProps {
  step: 'birth' | 'height' | 'weight' | 'target'
  draft: Draft
  set: SetDraft
  problem: Problem | null
}

export function BodyNumber({ step, draft, set, problem }: BodyNumberProps): ReactElement {
  const shown = { ...draft, ...startOf(step, draft) }
  if (step === 'birth') return <BirthStep draft={shown} set={set} problem={problem} />
  if (step === 'height') return <HeightStep draft={shown} set={set} problem={problem} />
  return <WeightStep key={step} isTarget={step === 'target'} draft={shown} set={set} problem={problem} />
}
