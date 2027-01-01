import type {
  ActivityChartName,
  ActivityReading,
  ActivitySensed,
} from '@/frontend/features/activity/schemas/activityCharts'
import type { Headings } from '@/shared/schemas/activity/recordings'
import { activityProfile } from '@/frontend/features/activity/utils/graph/activityProfile'
import type { MapShownWay } from '@/frontend/schemas/map/mapView'
import { alongAt, metresAlong, placeOn } from '@/shared/calculations/activity/line/line'
import { readingsKnown } from '@/shared/calculations/activity/recording/readingsKnown'
import { pressuresFelt } from '@/shared/calculations/activity/height/pressuresFelt'
import { KMH } from '@/shared/config/system/units'
import { ACTIVITY_SENSORS } from '@/frontend/features/activity/config/activitySensors'
import type { Fixes } from '@/shared/schemas/activity/activityTrack'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityRecorded {
  fixes: Fixes
  headings: Headings
  isGrowing: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activitySensed(
  { fixes, headings }: ActivityRecorded,
  way: MapShownWay | null,
): Record<ActivityChartName, ActivitySensed> {
  const track = way?.track ?? null
  const places = placesOf(fixes)
  const heights = track ? readingsKnown(track.t, track.h) : []
  const speeds = track ? readingsKnown(track.t, activityProfile(track).speeds) : []
  return {
    route: { worked: track ? readingsKnown(track.t, metresAlong(track)) : [], heard: [] },
    speed: {
      worked: withStops(speeds, way, () => 0),
      heard: readingsKnown(fixes.t, fixes.speed).map(({ t, value }) => ({ t, value: value * KMH })),
    },
    height: {
      worked: withStops(heights, way, (at) => valueAt(...columnsOf(heights), at)),
      heard: readingsKnown(fixes.t, fixes.h),
    },
    gps: { worked: [], heard: fixes.line ? [] : places.filter(({ place }) => !place?.isOfNetworks) },
    network: { worked: [], heard: places.filter(({ place }) => place?.isOfNetworks) },
    compass: { worked: [], heard: turnedOn(readingsKnown(headings.t, headings.degrees)) },
    pressure: { worked: [], heard: pressuresFelt(fixes) },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function placesOf(fixes: Fixes): ActivityReading[] {
  const others = new Set(fixes.networks)
  const said = fixes.heard?.places.map(({ accuracy }) => accuracy) ?? fixes.acc
  return fixes.t.flatMap((t, i) => {
    const acc = said[i]
    return typeof acc === 'number'
      ? [{ t, value: acc, place: { ...placeOn(fixes, i), acc, isOfNetworks: others.has(i) } }]
      : []
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const valueAt = (t: number[], values: number[], at: number): number =>
  at <= (t[0] ?? 0) ? (values[0] ?? 0) : alongAt(t, values, at)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const columnsOf = (all: ActivityReading[]): [t: number[], values: number[]] => [
  all.map(({ t }) => t),
  all.map(({ value }) => value),
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withStops(
  all: ActivityReading[],
  way: MapShownWay | null,
  valueThen: (at: number) => number,
): ActivityReading[] {
  if (!all.length || !way) return all
  const stood = way.parts.flatMap(({ is, began, ended }) => {
    if (is !== 'stop') return []
    const count = Math.max(1, Math.ceil((ended - began - 2) / ACTIVITY_SENSORS.stopEvery))
    return Array.from({ length: count + 1 }, (_, i) => began + 1 + (i * Math.max(0, ended - began - 2)) / count)
  })
  const known = new Set(all.map(({ t }) => t))
  const added = stood.filter((t) => !known.has(t)).map((t) => ({ t, value: valueThen(t) }))
  return [...all, ...added].sort((one, other) => one.t - other.t)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function turnedOn(all: ActivityReading[]): ActivityReading[] {
  let before = 0
  return all.map(({ t, value }) => ({ t, value: (before = nearestTurn(value, before)) }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const nearestTurn = (degrees: number, to: number): number => degrees + Math.round((to - degrees) / 360) * 360
