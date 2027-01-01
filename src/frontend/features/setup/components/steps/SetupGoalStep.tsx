import type { ReactElement } from 'react'
import type { DeficitBlock } from '@/shared/enums/energy'
import { SETUP_GOAL_PICTURES } from '@/frontend/features/setup/config/setup'
import type { SetupChange, SetupDraft } from '@/frontend/features/setup/schemas/setupDraft'
import { draftWithKind } from '@/frontend/features/setup/utils/setupDraft'
import { useApp } from '@/frontend/hooks/app/useApp'
import { goalsOffered } from '@/frontend/utils/energy/energyGoals'
import { SetupChoices } from './SetupChoices'
import { SetupStepView } from './SetupStepView'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupGoalStepProps {
  draft: SetupDraft
  block: DeficitBlock | null
  onChange: SetupChange
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SetupGoalStep({ draft, block, onChange }: SetupGoalStepProps): ReactElement {
  const { t } = useApp()
  return (
    <SetupStepView title={t('setup.ask.goal')}>
      <SetupChoices
        label={t('setup.ask.goal')}
        options={goalsOffered(block).map((value) => ({
          value,
          label: t(`setup.goal.${value}`),
          picture: SETUP_GOAL_PICTURES[value],
        }))}
        value={draft.goal}
        onChange={(next) => onChange(draftWithKind(draft, next))}
      />
      {block && <p className="text-label-2">{t(`setup.block.${block}.why`)}</p>}
    </SetupStepView>
  )
}
