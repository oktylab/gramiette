'use client'
import type { ReactElement } from 'react'
import { pageOf } from '@/features/you/settings/pageList'
import { SettingsPage } from '@/features/you/settings/SettingsPage'
import { SCREENS } from './pages'

export function SettingsScreen({ page }: { page: string }): ReactElement {
  const id = pageOf(page)
  const Screen = SCREENS[id]
  return (
    <SettingsPage id={id}>
      <Screen />
    </SettingsPage>
  )
}
