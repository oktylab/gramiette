import { localISO } from '@/page/format/days'
import { setAddress } from './address'
import { pageHistory } from './PageHistory'

// A task that is done ends on Today, at the day it was for. It goes back there where it can, so that Back does not lead
// into the task again.
export function goHome(router: { replace: (href: string) => void }, date: string): void {
  const home = date === localISO() ? '/' : `/?date=${date}`
  const steps = pageHistory.stepsBackTo('/')
  if (steps === null) {
    pageHistory.expectBack()
    return router.replace(home)
  }
  window.addEventListener('popstate', () => setAddress(home), { once: true })
  window.history.go(-steps)
}
