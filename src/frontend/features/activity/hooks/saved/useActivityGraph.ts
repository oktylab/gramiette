import { useMemo } from 'react'
import { useActivityClock } from './useActivityClock'
import { ACTIVITY_GRAPH } from '@/frontend/features/activity/config/activityGraph'
import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import { levelsOf } from '@/frontend/features/activity/utils/graph/activityLineLevels'
import {
  type ActivityGraphLine,
  heightAlong,
  speedAlong,
} from '@/frontend/features/activity/utils/graph/activityGraphLine'
import { activityProfile } from '@/frontend/features/activity/utils/graph/activityProfile'
import { barsOver } from '@/frontend/features/activity/utils/parts/activityWayBars'
import { useActivityWayText } from '@/frontend/hooks/activity/useActivityWayText'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useAppStoredValue } from '@/frontend/hooks/app/useAppStoredValue'
import { storageValues } from '@/frontend/services/storage/StorageValues'
import { MAP_LINE_SHOWS, type MapLineShows } from '@/frontend/config/map/mapChoices'
import type { Activity } from '@/shared/schemas/activity/activities'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityGraphed {
  item: Pick<Activity, 'distanceM' | 'seconds'>
  way: ActivitySavedWay
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityGraphShown {
  line: ActivityGraphLine
  shows: MapLineShows
  offered: MapLineShows[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityGraph({ item, way }: ActivityGraphed): ActivityGraphShown {
  const { t } = useApp()
  const units = useActivityWayText()
  const clock = useActivityClock(way)
  const chosen = useAppStoredValue(storageValues.map).line
  const { track, at, parts } = way
  const profile = useMemo(() => activityProfile(track), [track])
  const offered = MAP_LINE_SHOWS.filter((line) => line !== 'height' || profile.heights)
  const shows = offered.includes(chosen) ? chosen : 'plain'
  const levels = useMemo(() => (shows === 'plain' ? null : levelsOf(way, shows)), [way, shows])

  function lineOver(): ActivityGraphLine {
    if (levels) {
      const gone = { metres: item.distanceM, seconds: item.seconds, profile, levels, t, way: units }
      return shows === 'speed' ? speedAlong(gone) : heightAlong(gone)
    }
    const { along } = profile
    const { t: xs } = track
    return {
      xs,
      bars: barsOver({ track, along, parts }, xs[0] ?? 0, xs.at(-1) ?? 0, ACTIVITY_GRAPH.bars),
      say: (i) => {
        const { value, unit } = units.far(along[i] ?? 0)
        return `${clock(at[i] ?? 0)}, ${value} ${unit}`
      },
      sayAll: clock(at[0] ?? 0, at.at(-1)),
    }
  }
  return { line: lineOver(), shows, offered }
}
