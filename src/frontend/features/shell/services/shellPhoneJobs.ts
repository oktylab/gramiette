import { EventAfterPause } from '@/frontend/services/events/EventAfterPause'
import { isNativeApp } from '@/frontend/services/phone/phoneBridge'
import { phoneScale } from '@/frontend/services/phone/PhoneScale'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function shellPhoneJobs(): () => void {
  if (!isNativeApp()) return () => undefined
  const jobs = new EventAfterPause(() => void phoneScale.sync(), 5000)
  const soon = (): void => (document.visibilityState === 'visible' ? jobs.soon() : jobs.stop())
  soon()
  document.addEventListener('visibilitychange', soon)
  window.addEventListener('online', soon)
  return () => {
    jobs.stop()
    document.removeEventListener('visibilitychange', soon)
    window.removeEventListener('online', soon)
  }
}
