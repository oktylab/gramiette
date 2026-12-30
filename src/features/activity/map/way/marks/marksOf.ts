import type { ShownWay } from '@/features/activity/map/way/shownWay'
import type { Mark } from './marks'

interface Told {
  isLive: boolean
  sayTime: (seconds: number) => string
}

// Seconds from which it is told beside the line how long somebody stood: a crossing is only seen as a wider place.
const TELLS_FROM = 120

// Where it began and ended, and where somebody stood or paused: both are a place where the way went no further.
export function marksOf({ parts }: ShownWay, { isLive, sayTime }: Told): Mark[] {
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
