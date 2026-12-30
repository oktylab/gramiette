import { BY_MAP, BY_SATELLITES, HEIGHT } from '@/config/height'
import { clamp, mean, median } from '@/domain/numbers'
import { squared } from '@/rules/activity/smooth/believing'
import type { HeightSaid } from './HeightSaid'
import { type Rise, risesOver } from './risesOver'

// Of numbers that lie around 0 as chance has it, half are closer than the spread divided by this.
const MIDDLE_TO_SPREAD = 1.4826

export interface Habits {
  /** how steep the way usually is, as a share */
  steep: number
  /** metres by which satellites wander around the true height */
  wanders: number
}

interface Over {
  /** of the rises over so many metres, the mean of their squares */
  rises: number
  /** how much of it is the way, for each unit of its steepness squared, and how much the wandering */
  way: number
  wandering: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What this way and this phone are like. A hill and wandering satellites look the same at one length, but over a longer
// piece a hill grows much more than the wandering does: two lengths, and two unknown numbers.
export function habitsOf(groups: HeightSaid[], mapOff: number): Habits {
  const { short, long } = HEIGHT.read
  const [near, far] = [risesOver(groups, short), risesOver(groups, long)]
  const [low, high] = [overOf(near, short), overOf(far, long)]
  const { steepLeast, steepMost, steep } = HEIGHT
  const { wandersLeast, wandersMost } = BY_SATELLITES
  const felt = steepBy(far, ({ air }) => air, 0) ?? steepBy(far, ({ map }) => map, mapOff)
  // beside the air they only have to say how high all of it lies
  const isFelt = groups.some(({ air }) => air !== null)
  if (isFelt || !low || !high) return { steep: felt ?? steep, wanders: BY_SATELLITES.wanders }
  const total = low.way * high.wandering - high.way * low.wandering
  // places that all have the same time wander nowhere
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
// How much higher or lower somebody is after so many metres on a way as steep as 1, squared.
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
// By somebody whose own error is known. Null when they say nothing.
function steepBy(rises: Rise[], by: (rise: Rise) => number | null, off: number): number | null {
  const known = rises.flatMap((rise) => by(rise) ?? [])
  if (!known.length) return null
  const wrong = 2 * squared(off) * (1 - Math.exp(-HEIGHT.read.long / BY_MAP.offFor))
  const varies = (mean(known.map(squared)) - wrong) / wayOver(HEIGHT.read.long)
  return clamp(Math.sqrt(Math.max(0, varies)), HEIGHT.steepLeast, HEIGHT.steepMost)
}

// The square of the spread, read from the middle one: a few that are far off would decide on all of it.
const spreadOf = (values: number[]): number => squared(MIDDLE_TO_SPREAD * median(values.map(Math.abs)))
