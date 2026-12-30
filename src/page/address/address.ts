import { pageHistory } from '@/page/gestures/pages/PageHistory'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a screen shows (a day, a meal, a view) lives in its address, so Back and a reload keep it. It is changed here
// only: Next skips a write that carries its own state (`history.state`), and the screen would never hear of it.
export function setAddress(url: string | URL): void {
  window.history.replaceState(null, '', url)
  pageHistory.changes.tell()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Changes these parts of the query only; null takes one out.
export function setQuery(parts: Record<string, string | null>): void {
  const url = new URL(window.location.href)
  for (const [name, value] of Object.entries(parts)) {
    if (value === null) url.searchParams.delete(name)
    else url.searchParams.set(name, value)
  }
  setAddress(url)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Opens a page of the app over this one. It is on the screen with the next frame, whatever else the phone is doing: the
// router of Next would ask for a file first, and lets everything else go before it.
export function openPage(href: string): void {
  window.history.pushState(null, '', href)
  pageHistory.changes.tell()
}
