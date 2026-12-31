import { activityMarks } from '@/frontend/features/activity/utils/view/activityMarks'
import { useMemo } from 'react'
import { durationText } from '@/frontend/utils/activity/activityText'
import { useActivityWayText } from '@/frontend/hooks/activity/useActivityWayText'
import type { MapMark, MapShownWay } from '@/frontend/schemas/map/mapView'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { MapLineShows } from '@/frontend/config/map/mapChoices'
import { levelsOf, type ActivityScale, timesOf } from '@/frontend/features/activity/utils/graph/activityLineLevels'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface LineTells {
  marks: MapMark[]
  levels: ReadonlyMap<number, number> | null
  scale: ActivityScale | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Asked {
  shows: MapLineShows
  isLive: boolean
  began: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityLineTells(way: MapShownWay | null, { shows, isLive, began }: Asked): LineTells {
  const { t, fmt } = useApp()
  const units = useActivityWayText()
  const { speedUnit } = units
  const told = useMemo(() => (way && shows !== 'plain' ? levelsOf(way, shows) : null), [way, shows])
  const say = (value: number): string =>
    shows === 'speed' ? `${units.speed(value)} ${speedUnit}` : units.height(value)
  const marks = useMemo(
    () => (way ? activityMarks(way, { isLive, sayTime: (seconds) => durationText(seconds, t) }) : []),
    [way, isLive, t],
  )
  if (!told) return { marks, levels: null, scale: way && began ? timesOf(way, began, fmt) : null }
  const { low, high, ends } = told
  const from = (low - ends[0]) / (ends[1] - ends[0])
  const isSame = say(low) === say(high)
  const bare = shows === 'speed' ? units.speed(low) : units.height(low)
  return {
    marks,
    levels: told.levels,
    scale: { low: isSame ? say(low) : bare, high: isSame ? null : say(high), from, to: 1 - from },
  }
}
