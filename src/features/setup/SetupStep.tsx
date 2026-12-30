import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import type { Draft, Problem, SetDraft } from './draft/draft'
import { BodyNumber } from '@/features/setup/steps/body/BodyNumber'
import { DayStep } from './steps/DayStep'
import { GoalStep } from './steps/GoalStep'
import { ResultStep } from './steps/ResultStep'
import { SexStep } from './steps/SexStep'
import { TrainingStep } from './steps/TrainingStep'
import { WelcomeStep } from './steps/WelcomeStep'
import type { useSetup } from './useSetup'
import type { Step } from './useSteps'

interface SetupStepProps {
  step: Step
  draft: Draft
  problem: Problem | null
  set: SetDraft
  /** an answer that goes on by itself */
  onPick: SetDraft
  setup: ReturnType<typeof useSetup>
}

// The question of one step.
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
