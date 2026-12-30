import { useMemo } from 'react'
import { durationText, useWay } from '@/components/activity'
import { useApp } from '@/page/app/useApp'
import type { LineShows } from '@/page/map/choices'
import { levelsOf } from './levelsOf'
import type { Scale } from './LineScale'
import { timesOf } from './timesOf'
import type { Mark } from '@/features/activity/map/way/marks/marks'
import { marksOf } from '@/features/activity/map/way/marks/marksOf'
import type { ShownWay } from '@/features/activity/map/way/shownWay'

interface LineTells {
  marks: Mark[]
  levels: ReadonlyMap<number, number> | null
  scale: Scale | null
}

interface Asked {
  shows: LineShows
  isLive: boolean
  /** when it was gone, once it is over: the plain line is read by it */
  began: number | null
}

// What the way says in words and in ink, in what the person measures in.
export function useLineTells(way: ShownWay | null, { shows, isLive, began }: Asked): LineTells {
  const { t, fmt } = useApp()
  const units = useWay()
  const { speedUnit } = units
  const told = useMemo(() => (way && shows !== 'plain' ? levelsOf(way, shows) : null), [way, shows])
  const say = (value: number): string =>
    shows === 'speed' ? `${units.speed(value)} ${speedUnit}` : units.height(value)
  const marks = useMemo(
    () => (way ? marksOf(way, { isLive, sayTime: (seconds) => durationText(seconds, t) }) : []),
    [way, isLive, t],
  )
  if (!told) return { marks, levels: null, scale: way && began ? timesOf(way, began, fmt) : null }
  const { low, high, ends } = told
  const from = (low - ends[0]) / (ends[1] - ends[0])
  const isSame = say(low) === say(high)
  // both ends are counted in the same, so the first one says only its number
  const bare = shows === 'speed' ? units.speed(low) : units.height(low)
  return {
    marks,
    levels: told.levels,
    scale: { low: isSame ? say(low) : bare, high: isSame ? null : say(high), from, to: 1 - from },
  }
}
