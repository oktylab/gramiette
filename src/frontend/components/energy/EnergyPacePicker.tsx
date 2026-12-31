import type { ReactElement } from 'react'
import { UiSegRow } from '@/frontend/components/ui'
import { PACE_CHOICES, type PaceChoice } from '@/shared/enums/goals'
import type { OwnPace } from '@/shared/schemas/energy/goals'
import { useApp } from '@/frontend/hooks/app/useApp'
import { paceChoiceOf } from '@/frontend/utils/energy/energyOwnPace'
import type { EnergyPaceShown } from '@/frontend/utils/energy/energyPaceWay'
import { EnergyPaceFields } from './EnergyPaceFields'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface EnergyPacePickerProps extends EnergyPaceShown {
  hasKcal?: boolean
  isShort?: boolean
  onPick: (pace: PaceChoice) => void
  onChange: (own: OwnPace) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function EnergyPacePicker({
  hasKcal = true,
  isShort = false,
  onPick,
  onChange,
  ...shown
}: EnergyPacePickerProps): ReactElement {
  const { t } = useApp()
  const choice = paceChoiceOf(shown.goal)
  return (
    <>
      <UiSegRow
        id="pace"
        title={t('goal.pace')}
        options={uiChoices(
          PACE_CHOICES.map((value) => ({ value, label: t(`goal.pace.${value}`) })),
          choice,
          onPick,
        )}
        canRepeat
      />
      {(!isShort || choice === 'custom') && (
        <div>
          <EnergyPaceFields {...shown} hasKcal={hasKcal} onChange={onChange} />
        </div>
      )}
    </>
  )
}
