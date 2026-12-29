import { setAddress } from './address'
import { pageHistory } from './PageHistory'

interface Router {
  back: () => void
  replace: (href: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Back to where the person came from. A page that was opened directly goes up to its parent instead of leaving the app,
// and takes its place, so that Back does not return to it.
export function goBack(router: Router, parent = '/'): void {
  if (pageHistory.canGoBack()) return router.back()
  pageHistory.expectBack()
  router.replace(parent)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// From something that was opened on a tab to the tab itself: back to it where it was opened from there, so that Back does
// not have to pass it twice.
export function toRoot(router: Pick<Router, 'back'>, root: string): void {
  if (root !== '/' && pageHistory.backPath(null) === root) router.back()
  else setAddress(root)
}
