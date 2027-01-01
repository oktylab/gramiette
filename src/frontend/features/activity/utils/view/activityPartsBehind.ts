import type { ActivityPart } from '@/frontend/schemas/activityParts'
import type { ActivityHere } from '@/frontend/utils/activity/activityPath'
import { type LinePlace, metresBetween } from '@/shared/calculations/activity/line/line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const activityPartsBehind = (here: ActivityHere, parts: readonly ActivityPart[]): ActivityPart[] =>
  parts.map((part) => (part.is === 'unsure' ? behind(here, part) : part))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function behind(here: ActivityHere, part: ActivityPart): ActivityPart {
  const { places, ids, doubts, doubtM, from } = part
  const isApart = (place: LinePlace, i: number): boolean =>
    metresBetween(place, here) > here.acc + (doubts[i] || doubtM)
  const count = places.findLastIndex(isApart) + 1
  if (count === places.length) return part
  const kept = Math.max(1, count)
  return {
    ...part,
    to: ids[kept - 1] ?? from,
    places: places.slice(0, kept),
    ids: ids.slice(0, kept),
    doubts: count ? doubts.slice(0, kept) : [0],
  }
}
