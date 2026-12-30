import type { Place } from '@/rules/activity/distance'
import { evened } from './evened'

// Those that are behind something, without crumbs.
export function placesOf(rows: Place[][], isBehind: Uint8Array, over: number): ReadonlySet<Place> {
  let first = 0
  const found = rows.flatMap((row) => {
    const isHidden = evened(isBehind.subarray(first, first + row.length), over)
    first += row.length
    return row.filter((_, i) => isHidden[i])
  })
  return new Set(found)
}
