import { activityMarks } from '@/frontend/features/activity/utils/view/activityMarks'
import { useMemo } from 'react'
import { activityHoldLevels } from '@/frontend/features/activity/utils/view/activityHoldLevels'
import { durationText } from '@/frontend/utils/activity/activityText'
import { useActivityWayText } from '@/frontend/hooks/activity/useActivityWayText'
import type { MapAgain, MapMark, MapShownWay } from '@/frontend/schemas/map/mapView'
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
  again: MapAgain | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityLineTells(way: MapShownWay | null, { shows, isLive, began, again }: Asked): LineTells {
  const { t, fmt } = useApp()
  const units = useActivityWayText()
  const { speedUnit } = units
  const [read, count] = [again?.whole ?? way, again?.along.size]
  const told = useMemo(() => (read && shows !== 'plain' ? levelsOf(read, shows) : null), [read, shows])
  const levels = useMemo(() => told && (count ? activityHoldLevels(told.levels, count) : told.levels), [told, count])
  const say = (value: number): string =>
    shows === 'speed' ? `${units.speed(value)} ${speedUnit}` : units.height(value)
  const marks = useMemo(
    () => (way ? activityMarks(way, { isLive, sayTime: (seconds) => durationText(seconds, t) }) : []),
    [way, isLive, t],
  )
  if (!told || !levels) return { marks, levels: null, scale: way && began ? timesOf(way, began, fmt) : null }
  const { low, high, ends } = told
  const from = (low - ends[0]) / (ends[1] - ends[0])
  const isSame = say(low) === say(high)
  const bare = shows === 'speed' ? units.speed(low) : units.height(low)
  return {
    marks,
    levels,
    scale: { low: isSame ? say(low) : bare, high: isSame ? null : say(high), from, to: 1 - from },
  }
}
