import type { ReactElement } from 'react'
import type { Draft, Problem, SetDraft } from '@/features/setup/draft/draft'
import type { useSetup } from '@/features/setup/draft/useSetup'
import { BodyNumber } from '@/features/setup/number/BodyNumber'
import { ResultStep } from '@/features/setup/result/ResultStep'
import { useApp } from '@/page/app/useApp'
import { DayStep } from './DayStep'
import { GoalStep } from './GoalStep'
import { SexStep } from './SexStep'
import { TrainingStep } from './TrainingStep'
import type { Step } from './useSteps'
import { WelcomeStep } from './WelcomeStep'

interface SetupStepProps {
  step: Step
  draft: Draft
  problem: Problem | null
  set: SetDraft
  onPick: SetDraft
  setup: ReturnType<typeof useSetup>
}

export function SetupStep({ step, draft, problem, set, onPick, setup }: SetupStepProps): ReactElement | null {
  const { user } = useApp()
  const { result, goal, paceProblem, today, block } = setup
  switch (step) {
    case 'welcome':
      return <WelcomeStep />
    case 'sex':
      return <SexStep draft={draft} set={set} onPick={onPick} />
    case 'day':
      return <DayStep draft={draft} onPick={onPick} />
    case 'training':
      return <TrainingStep draft={draft} set={set} />
    case 'goal':
      return <GoalStep draft={draft} onPick={onPick} block={block} />
    case 'result':
      return (
        result && (
          <ResultStep draft={draft} set={setup.set} result={result} goal={goal} problem={paceProblem} today={today} />
        )
      )
    case 'birth':
    case 'height':
    case 'weight':
    case 'target':
      return <BodyNumber key={`${step} ${user.unitSystem}`} step={step} draft={draft} set={set} problem={problem} />
  }
}
