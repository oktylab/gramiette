import { useEffect, useRef } from 'react'
import type { ProfileInput } from '@/shared/schemas/profile/profile'
import { deviceLocale } from '@/shared/utils/locales'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useProfileChange } from '@/frontend/hooks/useProfileChange'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useSetupPhonePrefs(isFirstStart: boolean): void {
  const { user } = useApp()
  const { mutate } = useProfileChange()
  const isDone = useRef(false)
  useEffect(() => {
    if (isDone.current || !isFirstStart) return
    isDone.current = true
    const change: ProfileInput = {}
    const locale = deviceLocale()
    const hasFeetAndPounds = /-(US|LR|MM)\b/i.test(navigator.language)
    if (locale !== user.locale) change.locale = locale
    if (user.unitSystem === 'metric' && hasFeetAndPounds) change.unitSystem = 'imperial'
    if (Object.keys(change).length) mutate(change)
  }, [isFirstStart, user, mutate])
}
