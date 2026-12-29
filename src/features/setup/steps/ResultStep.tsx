import type { ReactElement } from 'react'
import { MacroSplit } from './MacroSplit'
import { PacePicker } from '@/components/goal/PacePicker'
import { Card, Section } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { isMoving } from '@/rules/energy/goal'
import type { SavedGoal } from '@/rules/energy/ownPace'
import type { Suggestion } from '@/rules/energy/suggest'
import type { OwnPaceProblem } from '@/rules/energy/ownPaceProblem'
import type { Draft, SetDraft } from '@/features/setup/draft/draft'
import { wayOf, withPace } from '@/features/setup/draft/draftPace'
import { StepView } from './StepView'
import { WhyInfo } from './WhyInfo'

interface ResultStepProps {
  draft: Draft
  set: SetDraft
  result: Suggestion
  goal: SavedGoal | null
  problem: OwnPaceProblem | null
  today: string
}

// The first target of a day with its macros, and the pace where there is one to choose.
export function ResultStep({ draft, set, result, goal, problem, today }: ResultStepProps): ReactElement {
  const { t, fmt } = useApp()
  const { targets } = result
  const { targetKg, weightKg } = draft
  return (
    <StepView title={t('setup.result')}>
      <Card>
        <div className="mb-6 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="big">{fmt.energyNum(targets.energy)}</div>
            <div className="muted mt-1.5">{t('setup.result.perDay', { unit: fmt.energyUnit })}</div>
          </div>
          <WhyInfo result={result} />
        </div>
        <MacroSplit targets={targets} />
      </Card>
      {goal && isMoving(goal.kind) && (
        <Section className="mt-4">
          <PacePicker
            goal={goal}
            way={wayOf(result, today)}
            problem={problem}
            leftKg={targetKg && weightKg && targetKg - weightKg}
            today={today}
            onChoose={(pace) => set(withPace(draft, pace, result.plan.kgPerWeek))}
            onSet={(own) => set({ pace: 'custom', own, typed: own })}
          />
        </Section>
      )}
    </StepView>
  )
}
