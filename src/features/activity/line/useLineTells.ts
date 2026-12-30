import { useMemo } from 'react'
import { durationText } from '@/components/activity/activityText'
import { useWay } from '@/components/activity/useWay'
import type { Mark, ShownWay } from '@/map/mapView'
import { useApp } from '@/page/app/useApp'
import type { LineShows } from '@/page/atlas/choices'
import { levelsOf, timesOf } from './levelsOf'
import type { Scale } from './LineScale'

const TELLS_FROM = 120

interface LineTells {
  marks: Mark[]
  levels: ReadonlyMap<number, number> | null
  scale: Scale | null
}

interface Asked {
  shows: LineShows
  isLive: boolean
  began: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
  const bare = shows === 'speed' ? units.speed(low) : units.height(low)
  return {
    marks,
    levels: told.levels,
    scale: { low: isSame ? say(low) : bare, high: isSame ? null : say(high), from, to: 1 - from },
  }
}

interface Told {
  isLive: boolean
  sayTime: (seconds: number) => string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function marksOf({ parts }: ShownWay, { isLive, sayTime }: Told): Mark[] {
  const [first, last] = [parts.find(({ places }) => places.length), parts.findLast(({ places }) => places.length)]
  const [begin, end] = [first?.places[0], last?.places.at(-1)]
  const stands = parts.flatMap(({ is, isJump, isSaid, from, to, began, ended, places }): Mark[] => {
    const [place] = places
    const isStand = is === 'stop' || (is === 'break' && !isJump && !isSaid)
    if (!place || !isStand) return []
    const took = ended - began
    return [
      { is: 'stop', place, id: Math.round((from + to) / 2), text: took < TELLS_FROM ? null : sayTime(took), took },
    ]
  })
  return [
    ...(begin && first ? [{ is: 'start' as const, place: begin, id: first.from, text: null, took: 0 }] : []),
    ...stands,
    ...(end && last && !isLive ? [{ is: 'end' as const, place: end, id: last.to, text: null, took: 0 }] : []),
  ]
}
