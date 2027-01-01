import type { ActivityChartName, ActivitySensed } from '@/frontend/features/activity/schemas/activityCharts'
import type { Headings } from '@/shared/schemas/activity/recordings'
import { activityProfile } from '@/frontend/features/activity/utils/graph/activityProfile'
import type { MapShownWay } from '@/frontend/schemas/map/mapView'
import { alongAt, metresAlong } from '@/shared/calculations/activity/line/line'
import { type KnownReading, readingsKnown } from '@/shared/calculations/activity/recording/readingsKnown'
import { pressuresFelt } from '@/shared/calculations/activity/height/pressuresFelt'
import { activityStepsHeard } from './activityStepsHeard'
import { KMH } from '@/shared/config/system/units'
import { RECORDER_SENSORS } from '@/frontend/config/recorder/recorderSensors'
import { activityHeardPlaces } from './activityHeardPlaces'
import { ACTIVITY_SENSORS } from '@/frontend/features/activity/config/activitySensors'
import type { Fixes } from '@/shared/schemas/activity/activityTrack'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityRecorded {
  fixes: Fixes
  headings: Headings
  isGrowing: boolean
  sensors: readonly string[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activitySensed(
  { fixes, headings }: ActivityRecorded,
  way: MapShownWay | null,
): Partial<Record<ActivityChartName, ActivitySensed>> {
  const track = way?.track ?? null
  const places = activityHeardPlaces(fixes)
  const heights = track ? readingsKnown(track.t, track.h) : []
  const steps = activityStepsHeard(fixes.heard)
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
    compass: { worked: [], heard: turnedOn(readingsKnown(headings.t, headings.degrees)) },
    pressure: { worked: [], heard: pressuresFelt(fixes) },
    steps: { worked: [], heard: steps.all, single: steps.single },
    ...Object.fromEntries(
      RECORDER_SENSORS.map(({ provider }) => {
        const said = places.filter((place) => place.provider === provider)
        return [provider, { worked: [], heard: said.map(({ t, acc }) => ({ t, value: acc })) }]
      }),
    ),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const valueAt = (t: number[], values: number[], at: number): number =>
  at <= (t[0] ?? 0) ? (values[0] ?? 0) : alongAt(t, values, at)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const columnsOf = (all: KnownReading[]): [t: number[], values: number[]] => [
  all.map(({ t }) => t),
  all.map(({ value }) => value),
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withStops(all: KnownReading[], way: MapShownWay | null, valueThen: (at: number) => number): KnownReading[] {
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
function turnedOn(all: KnownReading[]): KnownReading[] {
  let before = 0
  return all.map(({ t, value }) => ({ t, value: (before = nearestTurn(value, before)) }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const nearestTurn = (degrees: number, to: number): number => degrees + Math.round((to - degrees) / 360) * 360
