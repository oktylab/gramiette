import { useEffect, useRef } from 'react'
import type { ProfileInput } from '@/contracts/profile'
import { LOCALE_IDS } from '@/domain/locales'
import { deviceLocale } from '@/i18n/locales'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/usePrefs'

// The United States, Liberia and Myanmar.
const IN_FEET_AND_POUNDS = /-(US|LR|MM)\b/i

// The first start speaks the language of the phone and measures as its country does.
export function usePhonePrefs(isFirstStart: boolean): void {
  const { user } = useApp()
  const changePrefs = usePrefs()
  const isDone = useRef(false)
  useEffect(() => {
    if (isDone.current || !isFirstStart) return
    isDone.current = true
    const change: ProfileInput = {}
    const locale = LOCALE_IDS.find((id) => id === deviceLocale())
    if (locale && locale !== user.locale) change.locale = locale
    if (user.unitSystem === 'metric' && IN_FEET_AND_POUNDS.test(navigator.language)) change.unitSystem = 'imperial'
    if (Object.keys(change).length) void changePrefs(change)
  }, [isFirstStart, user, changePrefs])
}
