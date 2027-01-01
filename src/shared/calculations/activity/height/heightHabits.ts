import type { HeightHabits } from '@/shared/calculations/activity/sources/heightSource'
import { BY_MAP, BY_SATELLITES, HEIGHT } from '@/shared/config/activity/height'
import { clamp, mean, median, square } from '@/shared/utils/numbers'
import { type HeightSaid, type Rise, risesOver } from './heightSaid'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Over {
  rises: number
  way: number
  wandering: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function habitsOf(groups: HeightSaid[], mapOff: number): Omit<HeightHabits, 'mapOff'> {
  const { short, long } = HEIGHT.read
  const [near, far] = [risesOver(groups, short), risesOver(groups, long)]
  const [low, high] = [overOf(near, short), overOf(far, long)]
  const { steepLeast, steepMost, steep } = HEIGHT
  const { wandersLeast, wandersMost } = BY_SATELLITES
  const felt = steepBy(far, ({ air }) => air, 0) ?? steepBy(far, ({ map }) => map, mapOff)
  const isFelt = groups.some(({ air }) => air !== null)
  if (isFelt || !low || !high) return { steep: felt ?? steep, wanders: BY_SATELLITES.wanders }
  const total = low.way * high.wandering - high.way * low.wandering
  if (!total) return { steep: felt ?? steep, wanders: BY_SATELLITES.wanders }
  const wandering = (low.way * high.rises - high.way * low.rises) / total
  const wanders = clamp(Math.sqrt(Math.max(0, wandering)), wandersLeast, wandersMost)
  const varies = (high.rises - square(wanders) * high.wandering) / high.way
  return { steep: felt ?? clamp(Math.sqrt(Math.max(0, varies)), steepLeast, steepMost), wanders }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapOffOf(groups: HeightSaid[]): number | null {
  const { over, offFor, offLeast, offMost } = BY_MAP
  const tooMuch = risesOver(groups, over).flatMap(({ air, satellites, map }) => {
    const other = air ?? satellites
    return map === null || other === null ? [] : [map * (map - other)]
  })
  if (!tooMuch.length) return null
  const alone = 2 * (1 - Math.exp(-over / offFor))
  return clamp(Math.sqrt(Math.max(0, mean(tooMuch) / alone)), offLeast, offMost)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function wayOver(metres: number): number {
  const far = metres / HEIGHT.steepFor
  return 2 * square(HEIGHT.steepFor) * (far - 1 + Math.exp(-far))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function overOf(rises: Rise[], metres: number): Over | null {
  const known = rises.filter(({ satellites }) => satellites !== null)
  if (!known.length) return null
  const shaking = 2 * square(BY_SATELLITES.shakes)
  return {
    rises: Math.max(0, spreadOf(known.map(({ satellites }) => satellites ?? 0)) - shaking),
    way: wayOver(metres),
    wandering: mean(known.map(({ seconds }) => 2 * (1 - Math.exp(-seconds / BY_SATELLITES.wandersFor)))),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function steepBy(rises: Rise[], by: (rise: Rise) => number | null, off: number): number | null {
  const known = rises.flatMap((rise) => by(rise) ?? [])
  if (!known.length) return null
  const wrong = 2 * square(off) * (1 - Math.exp(-HEIGHT.read.long / BY_MAP.offFor))
  const varies = (mean(known.map(square)) - wrong) / wayOver(HEIGHT.read.long)
  return clamp(Math.sqrt(Math.max(0, varies)), HEIGHT.steepLeast, HEIGHT.steepMost)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const spreadOf = (values: number[]): number => square(HEIGHT.middleToSpread * median(values.map(Math.abs)))
