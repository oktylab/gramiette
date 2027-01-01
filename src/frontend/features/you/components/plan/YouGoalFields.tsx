import type { ReactElement, ReactNode } from 'react'
import { energyLeastWeight } from '@/frontend/utils/energy/energyLeastWeight'
import { UiSection, UiSelectRow, UiRowBox } from '@/frontend/components/ui'
import type { DeficitBlock } from '@/shared/enums/energy'
import { useApp } from '@/frontend/hooks/app/useApp'
import { isTooLightToLose } from '@/shared/calculations/energy/lowWeight'
import { YouRangeRow } from './YouRangeRow'
import { goalsOffered } from '@/frontend/utils/energy/energyGoals'
import { YouTargetWeightRow } from './YouTargetWeightRow'
import type { YouGoalDraftForm } from '@/frontend/features/you/hooks/useYouGoalDraft'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouGoalFieldsProps {
  draft: YouGoalDraftForm
  heightCm: number
  block: DeficitBlock | null
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouGoalFields({ draft, heightCm, block, children }: YouGoalFieldsProps): ReactElement {
  const { t, fmt } = useApp()
  const { goal, savedKind } = draft
  return (
    <UiSection>
      <UiRowBox id="kind">
        <UiSelectRow
          title={t('you.goal')}
          options={uiChoices(
            goalsOffered(block, savedKind).map((value) => ({ value, label: t(`you.goal.${value}`) })),
            goal.kind,
            draft.setKind,
          )}
        />
      </UiRowBox>
      <YouTargetWeightRow
        kg={goal.targetKg}
        note={
          isTooLightToLose(goal, heightCm)
            ? t('goal.weight.least.error', { v: energyLeastWeight(heightCm, fmt) })
            : undefined
        }
        onChange={draft.setWeight}
      />
      {goal.kind === 'maintain' && <YouRangeRow />}
      {children}
    </UiSection>
  )
}
