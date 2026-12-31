import { useCallback, useEffect, useState } from 'react'
import type { UserSettings } from '@/shared/config/settings/app'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { usePhonePlugin } from '@/frontend/hooks/phone/usePhonePlugin'
import { useApp } from '@/frontend/hooks/app/useApp'
import { apiErrorText } from '@/frontend/services/api/apiErrorText'
import {
  askForReminders,
  notifyNow,
  reminderPermission,
  type PhonePermission,
} from '@/frontend/services/phone/phoneNotifications'
import { useProfileChange } from '@/frontend/hooks/useProfileChange'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type PhoneState = PhonePermission | 'checking' | 'browser'

export type YouToggleReminder = (on: boolean, settings: Partial<UserSettings>) => void

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface PhoneReminders {
  state: PhoneState
  allow: () => Promise<void>
  toggle: YouToggleReminder
  test: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useYouPhoneReminders(): PhoneReminders {
  const { t } = useApp()
  const { mutate: save } = useProfileChange()
  const isPhone = usePhonePlugin('LocalNotifications')
  const [permission, setPermission] = useState<PhonePermission | 'checking'>('checking')
  const state = isPhone ? permission : 'browser'
  const tell = (error: unknown): void => noticeToasts.show(apiErrorText(error, t), { bad: true })

  const check = useCallback(async () => {
    setPermission(await reminderPermission().catch(() => 'denied' as const))
  }, [])

  useEffect(() => {
    if (!isPhone) return undefined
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
    save({ settings })
  }

  return {
    state,
    allow,
    toggle: (on, settings) => void toggle(on, settings),
    test: () => void notifyNow(t('you.remind.test.out'), t('you.remind.test.body.out')).catch(tell),
  }
}
