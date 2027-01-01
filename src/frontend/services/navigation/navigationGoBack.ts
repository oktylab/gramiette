import { setAddress } from '@/frontend/services/navigation/navigationOpenPage'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { navigationLayers } from './NavigationLayers'
import { navigationPageHistory } from './NavigationPageHistory'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function goBack(parent = '/'): void {
  if (navigationPageHistory.canGoBack()) return window.history.back()
  navigationPageHistory.expectBack()
  setAddress(parent)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function toRoot(root: string): void {
  navigationLayers.closeLeft()
  if (root !== '/' && navigationPageHistory.backPath(null) === root) window.history.back()
  else setAddress(root)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function goHome(date: string): void {
  navigationLayers.closeLeft()
  const home = date === clockCalendar.localISO() ? '/' : `/?date=${date}`
  if (window.location.pathname === '/') return setAddress(home)
  const steps = navigationPageHistory.stepsBackTo('/')
  if (steps === null) {
    navigationPageHistory.expectBack()
    return setAddress(home)
  }
  window.addEventListener('popstate', () => setAddress(home), { once: true })
  window.history.go(-steps)
}
