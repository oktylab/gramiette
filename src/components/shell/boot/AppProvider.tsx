'use client'
import { type ReactElement, type ReactNode, useEffect, useMemo } from 'react'
import { translator } from '@/i18n'
import { engine } from '@/page/api/engine'
import { applyAccent, applyTheme } from '@/page/app/look/appearance'
import { bootCover } from '@/page/app/start/bootCover'
import { AppContext } from '@/page/app/AppContext'
import { makeFormat } from '@/page/format/format'
import { ReminderSync } from '@/components/shell/jobs/ReminderSync'
import { StartFailed } from './StartFailed'
import { Starting } from './Starting'
import { useProfile } from './useProfile'
import { WidgetSync } from '@/components/shell/jobs/WidgetSync'

// With the page, so that the first screen does not wait for one after the other.
if (typeof window !== 'undefined') engine.start()

// The person, their language and how they read numbers, for every screen.
export function AppProvider({ children }: { children: ReactNode }): ReactElement {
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
    if (app || failed) bootCover.leave()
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
