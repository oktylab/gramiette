import { useEffect } from 'react'
import { writes } from '@/page/api/request'
import { AfterPause } from '@/page/app/AfterPause'
import { remindersAvailable, syncReminders } from '@/page/native/nativeReminders'

const REMINDER_PAUSE_MS = 1500

export function ReminderSync(): null {
  useEffect(() => {
    if (!remindersAvailable()) return
    const sync = new AfterPause(() => void syncReminders(), REMINDER_PAUSE_MS)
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
