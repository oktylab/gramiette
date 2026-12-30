import type { ReactElement } from 'react'
import { SettingsPage } from '@/features/you/SettingsPage'
import { LanguageAndUnits } from './LanguageAndUnits'

export function GeneralPage(): ReactElement {
  return (
    <SettingsPage id="general">
      <LanguageAndUnits />
    </SettingsPage>
  )
}
