import { ACTIVITY_GRAPH } from '@/frontend/features/activity/config/activityGraph'
import type { Track } from '@/shared/schemas/activity/activityTrack'
import { KMH } from '@/shared/config/system/units'
import { metresAlong } from '@/shared/calculations/activity/line/line'
import { movingSeconds } from '@/shared/calculations/activity/line/measureTrack'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityProfile {
  along: number[]
  heights: number[] | null
  speeds: number[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityProfile(track: Track): ActivityProfile {
  const along = metresAlong(track)
  const moving = movingSeconds(track, along)
  const last = along.length - 1
  const { evenPlaces } = ACTIVITY_GRAPH
  const speeds = along.map((_, i) => {
    const [from, to] = [Math.max(0, i - evenPlaces), Math.min(last, i + evenPlaces)]
    const took = (moving[to] ?? 0) - (moving[from] ?? 0)
    return took > 0 ? (((along[to] ?? 0) - (along[from] ?? 0)) / took) * KMH : 0
  })
  return {
    along,
    heights: track.h.some((height) => height !== null) ? track.h.map((height) => height ?? 0) : null,
    speeds,
  }
}
