import type { LineMoment, LinePlaced } from '@/shared/calculations/activity/sources/lineSource'
import { LIVE } from '@/shared/config/activity/activity'
import { SMOOTH } from '@/shared/config/activity/smooth'
import type { KnownReading } from '@/shared/calculations/activity/recording/readingsKnown'
import type { Place } from './places'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const lostAfter = ({ isRough }: Pick<Place, 'isRough'>): number =>
  isRough ? LIVE.roughLostAfter : SMOOTH.lostAfter

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function lineMoments(places: LinePlaced[], headings: KnownReading[]): LineMoment[] {
  const [first] = places
  const felt = headings.slice(headings.findIndex(({ t }) => t >= (first?.t ?? Infinity)))
  const moments: LineMoment[] = []
  let [k, isAngleKnown] = [0, false]
  for (const [i, place] of places.entries()) {
    const before = places[i - 1]
    const isFollowed = !!before && place.t - before.t <= lostAfter(before)
    for (let next = felt[k]; next && next.t < place.t; next = felt[++k])
      if (isFollowed && isAngleKnown)
        moments.push({ t: next.t, heading: next.value, isRough: before.isRough, place: null })
    const heading = felt[k]?.t === place.t ? (felt[k++]?.value ?? null) : null
    isAngleKnown ||= !place.isRough
    moments.push({ t: place.t, isRough: place.isRough, place, heading: isAngleKnown ? heading : null })
  }
  return moments
}
