import type { FoundItem } from './FoundItem'

// Those that the app does not have yet, by their ids.
export const newIn = (items: FoundItem[]): Set<string> =>
  new Set(items.filter(({ is }) => is === 'new').map(({ id }) => id))
