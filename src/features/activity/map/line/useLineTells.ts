import { useMemo } from 'react'
import { durationText, useWay } from '@/components/activity'
import { useApp } from '@/page/app/useApp'
import type { LineShows } from '@/page/map/choices'
import { levelsOf } from './levelsOf'
import type { Mark } from '@/features/activity/map/way/marks/marks'
import { marksOf } from '@/features/activity/map/way/marks/marksOf'
import type { ShownWay } from '@/features/activity/map/way/shownWay'

interface LineTells {
  marks: Mark[]
  levels: ReadonlyMap<number, number> | null
  /** what the faintest and the fullest ink stand for */
  scale: { low: string; high: string } | null
}

// What the way says in words and in ink, in what the person measures in.
export function useLineTells(way: ShownWay | null, shows: LineShows, isLive: boolean): LineTells {
  const { t } = useApp()
  const units = useWay()
  const { speedUnit } = units
  const told = useMemo(() => (way && shows !== 'plain' ? levelsOf(way, shows) : null), [way, shows])
  const say = (value: number): string =>
    shows === 'speed' ? `${units.speed(value)} ${speedUnit}` : units.height(value)
  const marks = useMemo(
    () => (way ? marksOf(way, { isLive, sayTime: (seconds) => durationText(seconds, t) }) : []),
    [way, isLive, t],
  )
  if (!told) return { marks, levels: null, scale: null }
  const low = shows === 'speed' ? units.speed(told.low) : units.height(told.low)
  return { marks, levels: told.levels, scale: { low, high: say(told.high) } }
}
