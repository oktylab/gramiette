import type { MapFine } from '@/config/mapFine'
import { mean } from '@/domain/numbers'
import type { Place } from '@/rules/activity/distance'
import { type Field, fieldOf, type Round } from './fieldOf'
import { outlineOf } from './outlineOf'

export interface Ground {
  /** metres east and north of this place */
  origin: Place
  /** how far each place around it is from its edge */
  field: Field
  /** the lines around it, holes included */
  outlines: Place[][]
}

interface Doubtful {
  places: Place[]
  /** metres the phone may have been off at each of them; 0 where that is not known */
  doubts: number[]
}

const METRES_PER_DEGREE = 111_320
// how many places to either side the middle of the way, and how unsure it was, is taken over
const OVER = 12
// The next circle comes after so much of the last one: their edges are one line for the eye.
const NEXT = 0.12

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The ground somebody was on while the phone was not sure: around the middle of what it said, as wide as it was unsure. What
// lies over something else is one ground with it.
export function groundOf(stretches: Doubtful[], { areaMelt }: MapFine): Ground[] {
  const origin = stretches.find(({ places }) => places.length)?.places[0]
  if (!origin) return []
  const east = METRES_PER_DEGREE * Math.cos((origin.lat * Math.PI) / 180)
  const placeAt = ({ x, y }: { x: number; y: number }): Place => ({
    lat: origin.lat + y / METRES_PER_DEGREE,
    lon: origin.lon + x / east,
  })
  const rounds = stretches.flatMap(({ places, doubts }) => {
    const known = doubts.filter(Boolean)
    if (!known.length) return []
    // twice, so that the edge has no bump for each place the phone was wrong about
    const smooth = (values: number[]): number[] => evened(evened(values))
    const xs = smooth(places.map(({ lon }) => (lon - origin.lon) * east))
    const ys = smooth(places.map(({ lat }) => (lat - origin.lat) * METRES_PER_DEGREE))
    const rs = smooth(doubts.map((doubt) => doubt || mean(known)))
    return thinned(rs.map((r, i) => ({ x: xs[i] ?? 0, y: ys[i] ?? 0, r })))
  })
  return grouped(rounds).map((group) => {
    const field = fieldOf(group, areaMelt / 100)
    return { origin, field, outlines: outlineOf(field).map((outline) => outline.map(placeAt)) }
  })
}

// Each with those around it, fewer of them near an end, so that both ends stay where they are.
const evened = (values: number[]): number[] =>
  values.map((_, i) => {
    const over = Math.min(OVER, i, values.length - 1 - i)
    return mean(values.slice(i - over, i + over + 1))
  })

const farOf = (one: Round, other: Round): number => Math.hypot(one.x - other.x, one.y - other.y)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function thinned(rounds: Round[]): Round[] {
  const kept: Round[] = []
  for (const [i, one] of rounds.entries()) {
    const last = kept.at(-1)
    if (!last || i === rounds.length - 1 || farOf(one, last) >= one.r * NEXT) kept.push(one)
  }
  return kept
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Those that reach each other, also over others.
function grouped(rounds: Round[]): Round[][] {
  let groups: Round[][] = []
  for (const one of rounds) {
    const isNear = (group: Round[]): boolean => group.some((other) => farOf(one, other) < one.r + other.r)
    const near = groups.filter(isNear)
    groups = [...groups.filter((group) => !near.includes(group)), [...near.flat(), one]]
  }
  return groups
}
