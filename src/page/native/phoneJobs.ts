import { phoneStorage } from '@/page/storage/phoneStorage'
import { autoBackupAvailable, runAutoBackup, setBackupEvery } from './files/autoBackup'
import { disableHealthRead, syncReadings } from './health/healthRead'
import { isNativeApp } from './native'

// The first screens come first.
const AFTER_MS = 5000
// Kept by features that are gone; the first one held the name of a person.
const LEFT_BEHIND = ['app-off-account', 'app-shopping-done', 'app-shopping-range', 'app-expert', 'app-locale']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the app does by itself while it is open. Returns the way to stop.
export function startPhoneJobs(): () => void {
  phoneStorage.remove(...LEFT_BEHIND)
  if (!isNativeApp()) return () => undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  const soon = (): void => {
    clearTimeout(timer)
    if (document.visibilityState === 'visible') timer = setTimeout(() => void readThenBackUp(), AFTER_MS)
  }
  soon()
  document.addEventListener('visibilitychange', soon)
  window.addEventListener('online', soon)
  return () => {
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', soon)
    window.removeEventListener('online', soon)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// In this order, so that the backup holds what the scale brought.
async function readThenBackUp(): Promise<void> {
  await syncReadings()
  await runAutoBackup()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// With "erase everything" goes what the phone keeps apart from the diary. The backups in the folder stay.
export async function forgetPhone(): Promise<void> {
  if (!isNativeApp()) return
  disableHealthRead()
  // an empty app would otherwise push the good backups out, one a day
  if (autoBackupAvailable()) await setBackupEvery('off').catch(() => null)
}
