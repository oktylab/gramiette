import type { ReactElement } from 'react'
import type { DeficitBlock } from '@/domain/energy'
import type { GoalKind } from '@/domain/goals'
import { type Draft, type SetDraft, withKind } from '@/features/setup/draft/draft'
import { useApp } from '@/page/app/useApp'
import { Choices } from './Choices'
import { StepView } from './StepView'

const ALL: GoalKind[] = ['lose', 'maintain', 'gain', 'recomp']

const WITHOUT_LOSING: GoalKind[] = ['maintain', 'gain']

const GOAL_PICTURES: Record<GoalKind, string> = {
  lose: 'lose',
  maintain: 'hold',
  gain: 'gain',
  recomp: 'muscle',
}

interface GoalStepProps {
  draft: Draft
  onPick: SetDraft
  block: DeficitBlock | null
}

export function GoalStep({ draft, onPick, block }: GoalStepProps): ReactElement {
  const { t } = useApp()
  const offered = block ? WITHOUT_LOSING : ALL
  return (
    <StepView title={t('setup.ask.goal')}>
      <Choices
        label={t('setup.ask.goal')}
        options={offered.map((value) => ({ value, label: t(`setup.goal.${value}`), picture: GOAL_PICTURES[value] }))}
        value={draft.goal}
        onChange={(next) => onPick(withKind(draft, next))}
      />
      {block && <p className="text-label-2">{t(`setup.block.${block}.why`)}</p>}
    </StepView>
  )
}
