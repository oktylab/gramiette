import type { ReactElement } from 'react'
import { UiSection, UiSwitchRow } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useAppStoredValue } from '@/frontend/hooks/app/useAppStoredValue'
import { storageValues } from '@/frontend/services/storage/StorageValues'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouDeveloperPageProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouDeveloperPage(_props: YouDeveloperPageProps): ReactElement {
  const { t } = useApp()
  const { isOn } = useAppStoredValue(storageValues.logPanel)
  return (
    <UiSection>
      <UiSwitchRow
        id="panel"
        title={t('you.developer.panel')}
        isOn={isOn}
        onChange={(isShown) => storageValues.logPanel.change({ isOn: isShown })}
      />
    </UiSection>
  )
}
