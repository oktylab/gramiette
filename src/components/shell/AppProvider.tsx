'use client'
import { type ReactNode, useEffect, useMemo } from 'react'
import { translator } from '@/i18n'
import { engine } from '@/page/api/engine'
import { applyAccent, applyTheme } from '@/page/app/appearance'
import { bootBar } from '@/page/app/bootBar'
import { AppContext } from '@/page/app/useApp'
import { makeFormat } from '@/page/format/format'
import { ReminderSync } from './ReminderSync'
import { StartFailed } from './StartFailed'
import { Starting } from './Starting'
import { useProfile } from './useProfile'
import { WidgetSync } from './WidgetSync'

// With the page, so that the first screen does not wait for one after the other.
if (typeof window !== 'undefined') engine.start()

// The person, their language and how they read numbers, for every screen.
export function AppProvider({ children }: { children: ReactNode }): ReactNode {
  const { user, setUser, failed } = useProfile()

  useEffect(() => {
    if (!user) return
    applyTheme(user.theme)
    applyAccent(user.settings.accent)
    document.documentElement.lang = user.locale
  }, [user])

  const app = useMemo(() => {
    if (!user) return null
    const { locale, energyUnit, unitSystem, settings } = user
    const { weekStart, glassSmall, glassLarge } = settings
    const glasses: [number | null, number | null] = [glassSmall, glassLarge]
    const fmt = makeFormat({ locale, energyUnit, unitSystem, weekStart, glasses })
    return { user, setUser, t: translator(locale), fmt }
  }, [user, setUser])

  useEffect(() => {
    if (app || failed) bootBar.leave()
  }, [app, failed])

  if (!app) return failed ? <StartFailed error={failed} /> : <Starting />
  return (
    <AppContext.Provider value={app}>
      <ReminderSync />
      <WidgetSync />
      {children}
    </AppContext.Provider>
  )
}
