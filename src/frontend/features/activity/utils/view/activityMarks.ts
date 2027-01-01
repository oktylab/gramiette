import type { MapMark, MapShownWay } from '@/frontend/schemas/map/mapView'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Told {
  isLive: boolean
  sayTime: (seconds: number) => string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityMarks({ parts }: MapShownWay, { isLive, sayTime }: Told): MapMark[] {
  const [first, last] = [parts.find(({ places }) => places.length), parts.findLast(({ places }) => places.length)]
  const [begin, end] = [first?.places[0], last?.places.at(-1)]
  const stands = parts.flatMap(({ is, isJump, isSaid, from, to, began, ended, places }): MapMark[] => {
    const [place] = places
    const isStand = is === 'stop' || (is === 'break' && !isJump && !isSaid)
    if (!place || !isStand) return []
    const took = ended - began
    return [{ is: 'stop', place, id: Math.round((from + to) / 2), text: took < 120 ? null : sayTime(took), took }]
  })
  return [
    ...(begin && first ? [{ is: 'start' as const, place: begin, id: first.from, text: null, took: 0 }] : []),
    ...stands,
    ...(end && last && !isLive ? [{ is: 'end' as const, place: end, id: last.to, text: null, took: 0 }] : []),
  ]
}
