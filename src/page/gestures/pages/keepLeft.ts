import { copyOf } from './pageCopy'
import { snapshots } from './Snapshots'
import { isRoot } from './tabs'

// Keeps a page that is left as it looks now, for a step back to it. No step leads back from one tab to another, and a copy
// takes long where there is a map: the tap on the other tab would wait for it.
export function keepLeft(page: HTMLElement, path: string): void {
  const isBetweenTabs = isRoot(path) && isRoot(window.location.pathname)
  const node = isBetweenTabs ? (snapshots.get(path)?.node ?? null) : copyOf(page)
  snapshots.set({ path, node, y: window.scrollY })
}
