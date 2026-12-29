import { useCallback, useEffect, useState } from 'react'
import type { UserSettings } from '@/config/settings/app'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { errorText } from '@/page/format/errorText'
import { useHasPlugin } from '@/page/native/native'
import { askForReminders, notifyNow, type Permission, reminderPermission } from '@/page/native/nativeReminders'

// `browser`: no reminders here at all.
export type PhoneState = Permission | 'checking' | 'browser'

// Asks the phone the first time a reminder is switched on.
export type ToggleReminder = (on: boolean, settings: Partial<UserSettings>) => void

interface PhoneReminders {
  state: PhoneState
  allow: () => Promise<void>
  toggle: ToggleReminder
  test: () => void
}

// Whether the phone shows our reminders, and the way to let it.
export function usePhoneReminders(): PhoneReminders {
  const { t } = useApp()
  const save = usePrefs()
  const isPhone = useHasPlugin('LocalNotifications')
  const [permission, setPermission] = useState<Permission | 'checking'>('checking')
  const state = isPhone ? permission : 'browser'
  const tell = (error: unknown): void => toast(errorText(error, t), { bad: true })

  const check = useCallback(async () => {
    setPermission(await reminderPermission().catch(() => 'denied' as const))
  }, [])

  useEffect(() => {
    if (!isPhone) return undefined
    // also when the person comes back from the phone's settings
    const again = (): void => void check()
    again()
    document.addEventListener('visibilitychange', again)
    return () => document.removeEventListener('visibilitychange', again)
  }, [isPhone, check])

  async function allow(): Promise<void> {
    await askForReminders().catch(tell)
    await check()
  }

  async function toggle(on: boolean, settings: Partial<UserSettings>): Promise<void> {
    if (on && state === 'prompt') await allow()
    await save({ settings })
  }

  return {
    state,
    allow,
    toggle: (on, settings) => void toggle(on, settings),
    test: () => void notifyNow(t('you.remind.test.out'), t('you.remind.test.body.out')).catch(tell),
  }
}
