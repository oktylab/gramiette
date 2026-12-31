import type { ReactElement } from 'react'
import { UiChoice } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'
import { useProfileChange } from '@/frontend/hooks/useProfileChange'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupUnitChoiceProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SetupUnitChoice(_props: SetupUnitChoiceProps): ReactElement {
  const { t, user } = useApp()
  const { mutate: change } = useProfileChange()
  return (
    <div className="w-[min(100%,230px)]">
      <UiChoice
        label={t('setup.units')}
        options={uiChoices(
          [
            { value: 'metric', label: t('setup.units.metric') },
            { value: 'imperial', label: t('setup.units.imperial') },
          ],
          user.unitSystem,
          (unitSystem) => change({ unitSystem }),
        )}
      />
    </div>
  )
}
