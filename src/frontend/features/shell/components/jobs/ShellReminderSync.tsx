import { useEffect } from 'react'
import { apiEngine } from '@/frontend/services/api/ApiEngine'
import { shellPhoneReminders } from '@/frontend/features/shell/services/ShellPhoneReminders'
import { EventAfterPause } from '@/frontend/services/events/EventAfterPause'
import { remindersAvailable } from '@/frontend/services/phone/phoneNotifications'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellReminderSyncProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellReminderSync(_props: ShellReminderSyncProps): null {
  useEffect(() => {
    if (!remindersAvailable()) return
    const sync = new EventAfterPause(() => void shellPhoneReminders.sync(), 1500)
    sync.soon()
    const offWrites = apiEngine.writes.subscribe(sync.soon)
    document.addEventListener('visibilitychange', sync.now)
    return () => {
      sync.stop()
      offWrites()
      document.removeEventListener('visibilitychange', sync.now)
    }
  }, [])
  return null
}
