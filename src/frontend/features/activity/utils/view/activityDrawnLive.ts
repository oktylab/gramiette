import { ACTIVITY_LINE } from '@/frontend/features/activity/config/activityMap'
import type { Fixes, Track } from '@/shared/schemas/activity/activityTrack'
import type { ActivityShown } from '@/frontend/config/activity'
import type { ActivityKind } from '@/shared/enums/activity'
import type { MapShownWay, MapUnsure } from '@/frontend/schemas/map/mapView'
import type { MapPassed } from '@/frontend/utils/map/mapPassed'
import { rawOf } from '@/shared/calculations/activity/line/fixes'
import type { LinePlace } from '@/shared/calculations/activity/line/line'
import type { ActivityLive } from '@/frontend/utils/activity/activityLiveWay'
import type { ActivityPart } from '@/frontend/schemas/activityParts'
import { activityParts } from '@/frontend/features/activity/utils/parts/activityParts'
import { surePlaces } from '@/shared/calculations/activity/way/track'
import type { ActivityWay } from '@/shared/calculations/activity/way/way'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityGoingWay extends ActivityDrawnLive {
  motion: ActivityShown
  live: ActivityLive
  kind: ActivityKind
  date: string
  isPaused: boolean
  pause: () => void
  resume: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityDrawnLive {
  way: MapShownWay | null
  unsure: MapUnsure | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawnLive(fixes: Fixes, way: ActivityWay, isPaused: boolean): ActivityDrawnLive {
  const { track, at } = way
  const all = track && { track, at, parts: activityParts(fixes, way), raw: rawOf(fixes) }
  if (isPaused) return { way: all, unsure: null }
  if (!all || !surePlaces(fixes).at(-1)) return { way: all, unsure: unsureOf(fixes, way, []) }
  const { way: kept, tail } = tailOf(all)
  return { way: kept, unsure: unsureOf(fixes, way, tail) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function tailOf(way: MapShownWay): { way: MapShownWay; tail: MapPassed[] } {
  const { track, at, parts } = way
  const first = parts[parts.findLastIndex((part) => !isWalked(part)) + 1]
  if (!first) return { way, tail: [] }
  const newest = track.t.at(-1) ?? 0
  const cut = Math.max(
    at.findIndex((id) => id >= first.from),
    track.t.findLastIndex((t) => t <= newest - ACTIVITY_LINE.liveTailSeconds),
  )
  const from = at[cut] ?? 0
  const kept = parts.flatMap((part): ActivityPart[] => {
    if (part.is !== 'gone' || part.to <= from) return [part]
    const left = part.ids.filter((id) => id <= from).length
    return left > 1 ? [{ ...part, to: from, places: part.places.slice(0, left), ids: part.ids.slice(0, left) }] : []
  })
  const tail = track.t.flatMap((t, i): MapPassed[] =>
    i < cut ? [] : [{ t, lat: track.lat[i] ?? 0, lon: track.lon[i] ?? 0 }],
  )
  return { way: { ...way, parts: kept }, tail }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isWalked = ({ is }: ActivityPart): boolean => is === 'gone' || is === 'stop'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function unsureOf(fixes: Fixes, { track }: Pick<ActivityWay, 'track'>, tail: MapPassed[]): MapUnsure {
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
const placeAt = (line: Pick<Track, 'lat' | 'lon'> | null, i: number): LinePlace | null => {
  const [lat, lon] = [line?.lat[i], line?.lon[i]]
  return lat === undefined || lon === undefined ? null : { lat, lon }
}
