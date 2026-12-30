import type { ReactElement } from 'react'
import type { DeficitBlock } from '@/domain/energy'
import { type Draft, type SetDraft, withKind } from '@/features/setup/draft/draft'
import { useApp } from '@/page/app/useApp'
import { Choices } from './Choices'
import { ALL, PICTURES, WITHOUT_LOSING } from './GoalStep.const'
import { StepView } from './StepView'

interface GoalStepProps {
  draft: Draft
  onPick: SetDraft
  /** why losing weight is not offered */
  block: DeficitBlock | null
}

export function GoalStep({ draft, onPick, block }: GoalStepProps): ReactElement {
  const { t } = useApp()
  const offered = block ? WITHOUT_LOSING : ALL
  return (
    <StepView title={t('setup.ask.goal')}>
      <Choices
        label={t('setup.ask.goal')}
        options={offered.map((value) => ({ value, label: t(`setup.goal.${value}`), picture: PICTURES[value] }))}
        value={draft.goal}
        onChange={(next) => onPick(withKind(draft, next))}
      />
      {block && <p className="text-label-2">{t(`setup.block.${block}.why`)}</p>}
    </StepView>
  )
}
