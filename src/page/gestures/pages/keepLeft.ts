import { copyOf } from './hold'
import { snapshots } from './Snapshots'
import { isRoot } from './tabs'

export function keepLeft(page: HTMLElement, path: string): void {
  const isBetweenTabs = isRoot(path) && isRoot(window.location.pathname)
  const node = isBetweenTabs ? (snapshots.get(path)?.node ?? null) : copyOf(page)
  snapshots.set({ path, node, y: window.scrollY })
}
