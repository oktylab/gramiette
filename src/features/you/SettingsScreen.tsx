'use client'
import type { ReactElement } from 'react'
import { pageOf } from './addresses'
import { SettingsPage } from './SettingsPage'
import { SCREENS } from './SettingsScreen.const'

export function SettingsScreen({ page }: { page: string }): ReactElement {
  const id = pageOf(page)
  const Screen = SCREENS[id]
  return (
    <SettingsPage id={id}>
      <Screen />
    </SettingsPage>
  )
}
