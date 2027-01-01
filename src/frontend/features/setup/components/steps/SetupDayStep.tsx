import type { ReactElement } from 'react'
import { EVERYDAY } from '@/shared/enums/person'
import { BODY_DAY_PICTURES } from '@/frontend/config/body'
import type { SetupChange, SetupDraft } from '@/frontend/features/setup/schemas/setupDraft'
import { useApp } from '@/frontend/hooks/app/useApp'
import { SetupChoices } from './SetupChoices'
import { SetupStepView } from './SetupStepView'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupDayStepProps {
  draft: SetupDraft
  onChange: SetupChange
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SetupDayStep({ draft, onChange }: SetupDayStepProps): ReactElement {
  const { t } = useApp()
  return (
    <SetupStepView title={t('setup.ask.day')}>
      <SetupChoices
        label={t('setup.ask.day')}
        options={EVERYDAY.map((value) => ({
          value,
          label: t(`activity.${value}`),
          picture: BODY_DAY_PICTURES[value],
        }))}
        value={draft.activityFactor === null ? draft.everyday : null}
        onChange={(everyday) => onChange({ everyday, activityFactor: null })}
      />
    </SetupStepView>
  )
}
