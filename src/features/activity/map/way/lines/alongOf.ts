import { metresBetween } from '@/rules/activity/distance'
import type { Part } from '@/rules/activity/partsOf'

// For each place of the way, by its number, how much of the way was behind somebody there, from 0 to 1.
export function alongOf(parts: Part[]): ReadonlyMap<number, number> {
  const gone = new Map<number, number>()
  let metres = 0
  for (const { is, places, ids } of parts) {
    const [first, last] = [places[0], places.at(-1)]
    // the zigzag of a phone that was not sure is not how far somebody went
    const step = is === 'unsure' && first && last ? metresBetween(first, last) / places.length : null
    for (const [i, place] of places.entries()) {
      const before = places[i - 1]
      if (before) metres += step ?? metresBetween(before, place)
      gone.set(ids[i] ?? 0, metres)
    }
  }
  return new Map([...gone].map(([id, far]) => [id, metres ? far / metres : 0]))
}
