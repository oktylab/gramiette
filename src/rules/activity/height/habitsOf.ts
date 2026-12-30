import { BY_MAP, BY_SATELLITES, HEIGHT } from '@/config/height'
import { clamp, mean, median } from '@/domain/numbers'
import { squared } from '@/rules/activity/smooth/believing'
import { type HeightSaid, type Rise, risesOver } from './heightSaid'

const MIDDLE_TO_SPREAD = 1.4826

export interface Habits {
  steep: number
  wanders: number
}

interface Over {
  rises: number
  way: number
  wandering: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function habitsOf(groups: HeightSaid[], mapOff: number): Habits {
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
  const varies = (low.rises * high.wandering - high.rises * low.wandering) / total
  const wandering = (low.way * high.rises - high.way * low.rises) / total
  return {
    steep: felt ?? clamp(Math.sqrt(Math.max(0, varies)), steepLeast, steepMost),
    wanders: clamp(Math.sqrt(Math.max(0, wandering)), wandersLeast, wandersMost),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function wayOver(metres: number): number {
  const far = metres / HEIGHT.steepFor
  return 2 * squared(HEIGHT.steepFor) * (far - 1 + Math.exp(-far))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function overOf(rises: Rise[], metres: number): Over | null {
  const known = rises.filter(({ satellites }) => satellites !== null)
  if (!known.length) return null
  const shaking = 2 * squared(BY_SATELLITES.shakes)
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
  const wrong = 2 * squared(off) * (1 - Math.exp(-HEIGHT.read.long / BY_MAP.offFor))
  const varies = (mean(known.map(squared)) - wrong) / wayOver(HEIGHT.read.long)
  return clamp(Math.sqrt(Math.max(0, varies)), HEIGHT.steepLeast, HEIGHT.steepMost)
}

const spreadOf = (values: number[]): number => squared(MIDDLE_TO_SPREAD * median(values.map(Math.abs)))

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
