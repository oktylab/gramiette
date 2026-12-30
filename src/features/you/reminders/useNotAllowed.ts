import { useApp } from '@/page/app/useApp'
import { usePhoneReminders } from './usePhoneReminders'
import { WHY } from './whyNot'

export function useNotAllowed(): string | null {
  const { t } = useApp()
  const { state } = usePhoneReminders()
  return state === 'denied' || state === 'browser' ? t(WHY[state]) : null
}
