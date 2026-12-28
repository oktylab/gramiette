import type { ReactElement } from 'react'
import { SettingsPage } from '@/features/you/SettingsPage'
import { Appearance } from './Appearance'
import { LanguageAndUnits } from './LanguageAndUnits'

export function GeneralPage(): ReactElement {
  return (
    <SettingsPage id="general">
      <Appearance />
      <LanguageAndUnits />
    </SettingsPage>
  )
}
