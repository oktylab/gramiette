import { BY_MAP } from '@/config/height'
import { clamp, mean } from '@/domain/numbers'
import type { HeightSaid } from './HeightSaid'
import { risesOver } from './risesOver'

// By how many metres a map is wrong. It does not say so, and some have the roofs of a city in them. But where it rises and
// nobody else does, it is wrong, and by how much it rises too much on average tells the rest. Null with nothing to hold it
// against.
export function mapOffOf(groups: HeightSaid[]): number | null {
  const { over, offFor, offLeast, offMost } = BY_MAP
  const tooMuch = risesOver(groups, over).flatMap(({ air, satellites, map }) => {
    const other = air ?? satellites
    return map === null || other === null ? [] : [map * (map - other)]
  })
  if (!tooMuch.length) return null
  // two places so far apart are wrong mostly each for itself, so half of it is of one
  const alone = 2 * (1 - Math.exp(-over / offFor))
  return clamp(Math.sqrt(Math.max(0, mean(tooMuch) / alone)), offLeast, offMost)
}
