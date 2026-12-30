'use client'
import { type ReactElement, type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { ReminderSync } from '@/components/shell/jobs/ReminderSync'
import { WidgetSync } from '@/components/shell/jobs/WidgetSync'
import { profile, type User } from '@/contracts/profile'
import { translator } from '@/i18n'
import { ApiError } from '@/page/api/ApiError'
import { engine } from '@/page/api/engine'
import { ask } from '@/page/api/request'
import { applyAccent, applyTheme } from '@/page/app/look/appearance'
import { bootCover } from '@/page/app/start/boot'
import { AppContext } from '@/page/app/useApp'
import { setDayStart } from '@/page/format/days'
import { makeFormat } from '@/page/format/makeFormat'
import { looks } from '@/page/wait/LookMemory'
import { StartFailed } from './StartFailed'
import { Starting } from './Starting'

if (typeof window !== 'undefined') engine.start()

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

interface Profile {
  user: User | null
  setUser: (user: User) => void
  failed: ApiError | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useProfile(): Profile {
  const [user, setShown] = useState<User | null>(null)
  const [failed, setFailed] = useState<ApiError | null>(null)
  const setUser = useCallback((next: User): void => {
    setDayStart(next.settings.dayStartHour)
    setShown(next)
  }, [])
  useEffect(() => {
    ask(profile.get, {})
      .then(async ({ user: found }) => {
        await looks.load(found.locale)
        return found
      })
      .then(setUser, (error: unknown) =>
        setFailed(error instanceof ApiError ? error : new ApiError(0, 'unreachable', String(error))),
      )
  }, [setUser])
  return { user, setUser, failed }
}
