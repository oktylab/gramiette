import type { Shown } from '@/components/activity/motion/looks'
import type { ActivityKind, Fixes, Track } from '@/domain/activity'
import type { ShownWay, Unsure } from '@/map/mapView'
import type { Passed } from '@/map/way/Glide'
import { rawOf } from '@/rules/activity/line/fixes'
import type { Place } from '@/rules/activity/line/line'
import type { Live } from '@/rules/activity/liveWay'
import type { Part } from '@/rules/activity/parts/Judge'
import { partsOf } from '@/rules/activity/parts/partsOf'
import { surePlaces } from '@/rules/activity/way/trackOf'
import type { Way } from '@/rules/activity/way/wayOf'

const TAIL_S = 17

export interface GoingWay extends DrawnLive {
  motion: Shown
  live: Live
  kind: ActivityKind
  date: string
  isPaused: boolean
  pause: () => void
  resume: () => void
}

export interface DrawnLive {
  way: ShownWay | null
  unsure: Unsure | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawnLive(fixes: Fixes, way: Way, isPaused: boolean): DrawnLive {
  const { track, at } = way
  const all = track && { track, at, parts: partsOf(fixes, way), raw: rawOf(fixes) }
  if (isPaused) return { way: all, unsure: null }
  if (!all || !surePlaces(fixes).at(-1)) return { way: all, unsure: unsureOf(fixes, way, []) }
  const { way: kept, tail } = tailOf(all)
  return { way: kept, unsure: unsureOf(fixes, way, tail) }
}

const isWalked = ({ is }: Part): boolean => is === 'gone' || is === 'stop'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function unsureOf(fixes: Fixes, { track }: Pick<Way, 'track'>, tail: Passed[]): Unsure {
  const isSure = surePlaces(fixes)
  if (isSure.at(-1)) return { isSettling: false, places: [], doubts: [], tail }
  const last = track ? placeAt(track, track.t.length - 1) : placeAt(fixes, isSure.indexOf(true))
  const since = track?.t.at(-1) ?? -1
  const loose = fixes.t.flatMap((t, i) => (t > since ? (placeAt(fixes, i) ?? []) : []))
  const doubts = fixes.t.flatMap((t, i) => (t > since ? (fixes.acc[i] ?? 0) : []))
  return { isSettling: true, places: last ? [last, ...loose] : loose, doubts: last ? [0, ...doubts] : doubts, tail: [] }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const placeAt = (line: Pick<Track, 'lat' | 'lon'> | null, i: number): Place | null => {
  const [lat, lon] = [line?.lat[i], line?.lon[i]]
  return lat === undefined || lon === undefined ? null : { lat, lon }
}
