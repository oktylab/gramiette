import { useApp } from '@/page/app/useApp'
import { WHY } from './NotAllowed.const'
import { usePhoneReminders } from './usePhoneReminders'

// Why no reminder can come, in words; null when they can, or when the phone is still to be asked.
export function useNotAllowed(): string | null {
  const { t } = useApp()
  const { state } = usePhoneReminders()
  return state === 'denied' || state === 'browser' ? t(WHY[state]) : null
}
