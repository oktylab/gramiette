import type { Stretch } from '@/features/activity/map/way/lines/wayLines'
import type { Part } from '@/rules/activity/partsOf'

// The part that most of a stretch is.
export function partAt(parts: Part[], { from, to }: Stretch): Part | null {
  let [best, most]: [Part | null, number] = [null, -1]
  for (const part of parts) {
    const shared = Math.min(to, part.to) - Math.max(from, part.from)
    if (shared > most) [best, most] = [part, shared]
  }
  return best
}
