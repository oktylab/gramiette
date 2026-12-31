import type { ReactElement } from 'react'
import { EVERYDAY } from '@/shared/enums/person'
import { SETUP_DAY_PICTURES } from '@/frontend/features/setup/config/setup'
import type { SetupChange, SetupDraft } from '@/frontend/features/setup/schemas/setupDraft'
import { useApp } from '@/frontend/hooks/app/useApp'
import { SetupChoices } from './SetupChoices'
import { SetupStepView } from './SetupStepView'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupDayStepProps {
  draft: SetupDraft
  onPick: SetupChange
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SetupDayStep({ draft, onPick }: SetupDayStepProps): ReactElement {
  const { t } = useApp()
  return (
    <SetupStepView title={t('setup.ask.day')}>
      <SetupChoices
        label={t('setup.ask.day')}
        options={EVERYDAY.map((value) => ({
          value,
          label: t(`activity.${value}`),
          picture: SETUP_DAY_PICTURES[value],
        }))}
        value={draft.activityFactor === null ? draft.everyday : null}
        onChange={(everyday) => onPick({ everyday, activityFactor: null })}
      />
    </SetupStepView>
  )
}
