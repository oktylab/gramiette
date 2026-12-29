'use client'
import type { ReactElement } from 'react'
import { pageOf } from './addresses'
import { SCREENS } from './SettingsScreen.const'

export function SettingsScreen({ page }: { page: string }): ReactElement {
  const Screen = SCREENS[pageOf(page)]
  return <Screen />
}
