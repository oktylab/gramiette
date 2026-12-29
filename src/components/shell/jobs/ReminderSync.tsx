import { useEffect } from 'react'
import { writes } from '@/page/api/request'
import { AfterPause } from '@/page/app/AfterPause'
import { remindersAvailable, syncReminders } from '@/page/native/nativeReminders'
import { PAUSE_MS } from './ReminderSync.const'

// Plans the reminders of the phone again when the app opens, comes back or goes away, and after a change.
export function ReminderSync(): null {
  useEffect(() => {
    if (!remindersAvailable()) return
    const sync = new AfterPause(() => void syncReminders(), PAUSE_MS)
    sync.soon()
    const offWrites = writes.subscribe(sync.soon)
    document.addEventListener('visibilitychange', sync.now)
    return () => {
      sync.stop()
      offWrites()
      document.removeEventListener('visibilitychange', sync.now)
    }
  }, [])
  return null
}
