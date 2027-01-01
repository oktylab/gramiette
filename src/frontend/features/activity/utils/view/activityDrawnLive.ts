import { ACTIVITY_LINE } from '@/frontend/features/activity/config/activityMap'
import type { ActivityShown } from '@/frontend/config/activity'
import type { MapShownWay, MapUnsure } from '@/frontend/schemas/map/mapView'
import type { MapPassed } from '@/frontend/utils/map/mapPassed'
import type { Headings } from '@/shared/schemas/activity/recordings'
import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import type { RawPlace } from '@/shared/calculations/activity/line/fixes'
import type { ActivityNow } from '@/frontend/utils/activity/activityNow'
import type { ActivityPart } from '@/frontend/schemas/activityParts'
import type { ActivityPath } from '@/frontend/utils/activity/activityPath'
import { activityPartsBehind } from './activityPartsBehind'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityGoingWay extends ActivityDrawnLive {
  id: string
  motion: ActivityShown
  live: ActivityNow
  date: string
  startedAt: string
  path: ActivityPath
  fixes: Fixes
  headings: () => Headings
  sensors: readonly string[]
  now: number
  isPaused: boolean
  pause: () => void
  resume: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityDrawnLive {
  way: MapShownWay | null
  raw: RawPlace[]
  unsure: MapUnsure | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawnLive(
  { way: whole, raw, heard, here, isSettling }: ActivityPath,
  { motion, acc: off }: { motion: ActivityShown; acc: number | null },
): ActivityDrawnLive {
  const way = whole && here ? { ...whole, parts: activityPartsBehind(here, whole.parts) } : whole
  if (motion === 'paused') return { way, raw, unsure: null }
  const unsure = { acc: heard === 'now' ? off : null, isSettling, place: isSettling ? here : null, tail: [] }
  if (isSettling || heard === 'never' || !way) return { way, raw, unsure }
  const { way: kept, tail } = tailOf(way)
  return { way: kept, raw, unsure: { ...unsure, tail } }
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
