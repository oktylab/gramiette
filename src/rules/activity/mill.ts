import { ACTIVITY_ENERGY } from '@/config/energy/activity'
import type { MillLeg } from '@/domain/activity'
import { sum } from '@/domain/numbers'

interface Part {
  metres: number
  /** 1 is 45 degrees */
  slope: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How far the belt went and how high it would have led, from the speeds that were set.
export function measureMill(legs: MillLeg[], seconds: number): { metres: number; climb: number } {
  const parts = partsOf(legs, seconds)
  return {
    metres: sum(parts.map(({ metres }) => metres)),
    climb: sum(parts.map(({ metres, slope }) => metres * slope)),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function millSlopes(legs: MillLeg[], seconds: number): { walked: Part[]; run: Part[] } {
  const parts = partsOf(legs, seconds)
  const isRun = ({ kmh }: MillLeg): boolean => kmh >= ACTIVITY_ENERGY.runsFrom
  return { walked: parts.filter((leg) => !isRun(leg)), run: parts.filter(isRun) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function partsOf(legs: MillLeg[], seconds: number): (MillLeg & Part)[] {
  return legs.map((leg, i) => {
    const until = Math.min(seconds, legs[i + 1]?.at ?? seconds)
    const lasted = Math.max(0, until - leg.at)
    return { ...leg, metres: (leg.kmh / 3.6) * lasted, slope: leg.slope / 100 }
  })
}

// Seconds in which another tap still belongs to the same change.
const SAME_CHANGE = 20

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The speeds with a new one. Several taps after each other are one change, and not a step of a second each.
export function changeLeg(legs: MillLeg[], leg: MillLeg): MillLeg[] {
  const before = legs.at(-1)
  if (!before || leg.at - before.at >= SAME_CHANGE) return [...legs, leg]
  return [...legs.slice(0, -1), { ...leg, at: before.at }]
}
