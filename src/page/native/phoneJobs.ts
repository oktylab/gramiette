import { autoBackupAvailable, runAutoBackup, setBackupEvery } from '@/page/native/files/autoBackup'
import { disableHealthRead, syncReadings } from '@/page/native/health/healthRead'
import { phoneStorage } from '@/page/storage/phoneStorage'
import { isNativeApp } from './bridge'

const AFTER_MS = 5000

const LEFT_BEHIND = ['app-off-account', 'app-shopping-done', 'app-shopping-range', 'app-expert', 'app-locale']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
async function readThenBackUp(): Promise<void> {
  await syncReadings()
  await runAutoBackup()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function forgetPhone(): Promise<void> {
  if (!isNativeApp()) return
  disableHealthRead()
  if (autoBackupAvailable()) await setBackupEvery('off').catch(() => null)
}
