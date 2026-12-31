import type { ActivityPart } from '@/frontend/schemas/activityParts'
import { metresBetween } from '@/shared/calculations/activity/line/line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityAlong(parts: readonly ActivityPart[]): ReadonlyMap<number, number> {
  const gone = new Map<number, number>()
  let metres = 0
  for (const { is, places, ids } of parts) {
    const [first, last] = [places[0], places.at(-1)]
    const step = is === 'unsure' && first && last ? metresBetween(first, last) / places.length : null
    for (const [i, place] of places.entries()) {
      const before = places[i - 1]
      if (before) metres += step ?? metresBetween(before, place)
      gone.set(ids[i] ?? 0, metres)
    }
  }
  return new Map([...gone].map(([id, far]) => [id, metres ? far / metres : 0]))
}
