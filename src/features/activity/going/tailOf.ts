import type { Passed } from '@/features/activity/map/way/passed'
import type { ShownWay } from '@/features/activity/map/way/shownWay'
import type { Part } from '@/rules/activity/partsOf'

// Seconds at the end of the line that may still change: a little more than `DRAWN.hold`.
const TAIL_S = 17

const isWalked = ({ is }: Part): boolean => is === 'gone' || is === 'stop'

// The way without its last seconds, and those apart: they go over into what is known better each second, and the dot is still
// on its way there.
export function tailOf(way: ShownWay): { way: ShownWay; tail: Passed[] } {
  const { track, at, parts } = way
  const first = parts[parts.findLastIndex((part) => !isWalked(part)) + 1]
  if (!first) return { way, tail: [] }
  const newest = track.t.at(-1) ?? 0
  const cut = Math.max(
    at.findIndex((id) => id >= first.from),
    track.t.findLastIndex((t) => t <= newest - TAIL_S),
  )
  const from = at[cut] ?? 0
  const kept = parts.flatMap((part): Part[] => {
    if (part.is !== 'gone' || part.to <= from) return [part]
    const left = part.ids.filter((id) => id <= from).length
    return left > 1 ? [{ ...part, to: from, places: part.places.slice(0, left), ids: part.ids.slice(0, left) }] : []
  })
  const tail = track.t.flatMap((t, i): Passed[] =>
    i < cut ? [] : [{ t, lat: track.lat[i] ?? 0, lon: track.lon[i] ?? 0 }],
  )
  return { way: { ...way, parts: kept }, tail }
}
