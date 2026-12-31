import type { ReactElement } from 'react'
import type { SetupStepName } from '@/frontend/features/setup/config/setup'
import type { SetupChange, SetupProblem } from '@/frontend/features/setup/schemas/setupDraft'
import type { SetupAnswers } from '@/frontend/features/setup/hooks/useSetupDraft'
import { SetupBodyStep } from '@/frontend/features/setup/components/number/SetupBodyStep'
import { SetupResultStep } from '@/frontend/features/setup/components/result/SetupResultStep'
import { useApp } from '@/frontend/hooks/app/useApp'
import { SetupDayStep } from './SetupDayStep'
import { SetupGoalStep } from './SetupGoalStep'
import { SetupSexStep } from './SetupSexStep'
import { SetupTrainingStep } from './SetupTrainingStep'
import { SetupWelcomeStep } from './SetupWelcomeStep'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupStepProps {
  step: SetupStepName
  answers: SetupAnswers
  problem: SetupProblem | null
  onChange: SetupChange
  onPick: SetupChange
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SetupStep({ step, answers, problem, onChange, onPick }: SetupStepProps): ReactElement | null {
  const { user } = useApp()
  const { draft, today, block } = answers
  switch (step) {
    case 'welcome':
      return <SetupWelcomeStep />
    case 'sex':
      return <SetupSexStep draft={draft} onChange={onChange} onPick={onPick} />
    case 'day':
      return <SetupDayStep draft={draft} onPick={onPick} />
    case 'training':
      return <SetupTrainingStep draft={draft} today={today} onChange={onChange} />
    case 'goal':
      return <SetupGoalStep draft={draft} block={block} onPick={onPick} />
    case 'result':
      return <SetupResultStep answers={answers} />
    case 'birth':
    case 'height':
    case 'weight':
    case 'target':
      return (
        <SetupBodyStep
          key={`${step} ${user.unitSystem}`}
          step={step}
          draft={draft}
          problem={problem}
          onChange={onChange}
        />
      )
  }
}
