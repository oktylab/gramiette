import { setAddress } from '@/page/address/address'
import { pageHistory } from './PageHistory'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Back to where the person came from. A page that was opened directly goes up to its parent instead of leaving the app,
// and takes its place, so that Back does not return to it.
export function goBack(parent = '/'): void {
  if (pageHistory.canGoBack()) return window.history.back()
  pageHistory.expectBack()
  setAddress(parent)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// From something that was opened on a tab to the tab itself: back to it where it was opened from there, so that Back does
// not have to pass it twice.
export function toRoot(root: string): void {
  if (root !== '/' && pageHistory.backPath(null) === root) window.history.back()
  else setAddress(root)
}
