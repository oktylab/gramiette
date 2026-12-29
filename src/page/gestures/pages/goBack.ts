import { pageHistory } from './PageHistory'

interface Router {
  back: () => void
  replace: (href: string) => void
}

// Back to where the person came from. A page that was opened directly goes up to its parent instead of leaving the app,
// and takes its place, so that Back does not return to it.
export function goBack(router: Router, parent = '/'): void {
  if (pageHistory.canGoBack()) return router.back()
  pageHistory.expectBack()
  router.replace(parent)
}
