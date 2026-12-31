import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'
import { translator } from '@/shared/i18n/language/translator'
import type { App } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { applyAccent, applyTheme } from '@/frontend/services/look/lookAppearance'
import { shellStartCover } from '@/frontend/features/shell/services/ShellStartCover'
import { makeFormat } from '@/frontend/utils/format/formatMakeFormat'
import { profileQueries } from '@/frontend/queries/profileQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellApp {
  app: App | null
  failed: unknown
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useShellApp(): ShellApp {
  const { data, error } = useQuery(profileQueries.get())
  const user = data?.item
  const failed = user ? null : error

  useEffect(() => {
    if (!user) return
    applyTheme(user.theme)
    applyAccent(user.settings.accent)
    document.documentElement.lang = user.locale
  }, [user])

  const app = useMemo(() => {
    if (!user) return null
    clockCalendar.setDayStart(user.settings.dayStartHour)
    const { locale, energyUnit, unitSystem, settings } = user
    const { weekStart, glassSmall, glassLarge } = settings
    const fmt = makeFormat({ locale, energyUnit, unitSystem, weekStart, glasses: [glassSmall, glassLarge] })
    return { user, t: translator(locale), fmt }
  }, [user])

  useEffect(() => {
    if (app || error) shellStartCover.leave()
  }, [app, error])

  return { app, failed }
}
