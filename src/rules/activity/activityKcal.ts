import { SLOPES } from '@/config/activity'
import { ACTIVITY_ENERGY, MET, MET_BY_SPEED } from '@/config/energy/activity'
import type { ActivityDetail, ActivityKind } from '@/domain/activity'
import { sum } from '@/domain/numbers'
import { millSlopes } from './mill'

export interface Done {
  kind: ActivityKind
  seconds: number
  distanceM: number | null
  climbM: number | null
  detail: ActivityDetail
}

const HOUR = 3600
const GRAVITY = 9.81

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the activity took above rest, in kcal: what the body burns anyway in that time is in the resting burn already.
export function activityKcal(done: Done, weightKg: number): number {
  const { kind, detail } = done
  if (detail.way === 'route' && detail.bySlope.length && (kind === 'walk' || kind === 'hike' || kind === 'run')) {
    const equation = kind === 'run' ? ACTIVITY_ENERGY.running : ACTIVITY_ENERGY.walking
    return overSlopes(detail.bySlope, equation) * weightKg
  }
  if (detail.way === 'mill') {
    const { walked, run } = millSlopes(detail.legs, done.seconds)
    const joule = [...walked.map(costOf(ACTIVITY_ENERGY.walking)), ...run.map(costOf(ACTIVITY_ENERGY.running))]
    return (sum(joule) / ACTIVITY_ENERGY.joulePerKcal) * weightKg
  }
  // resting between two rounds is rest
  const seconds = detail.way === 'rounds' && detail.rounds.length ? sum(detail.rounds) : done.seconds
  const above = Math.max(0, metOf(done) - 1)
  return above * weightKg * (seconds / HOUR) + pedalledUp(done, weightKg)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// kcal for each kg.
function overSlopes(bySlope: number[], equation: number[]): number {
  const flat = (bySlope.length - 1) / 2
  const joule = bySlope.map((metres, i) => metres * costAt(((i - flat) * SLOPES.step) / 100, equation))
  return sum(joule) / ACTIVITY_ENERGY.joulePerKcal
}

const costOf =
  (equation: number[]) =>
  ({ metres, slope }: { metres: number; slope: number }): number =>
    metres * costAt(slope, equation)

const costAt = (slope: number, equation: number[]): number =>
  equation.reduce((cost, factor) => cost * slope + factor, 0)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function metOf({ kind, seconds, distanceM }: Done): number {
  const speeds = MET_BY_SPEED[kind]
  const [slowest] = speeds ?? []
  if (!speeds || !slowest || !distanceM || !seconds) return MET[kind]
  const kmh = (distanceM / seconds) * 3.6
  let [before, met] = slowest
  for (const [speed, next] of speeds) {
    if (kmh < speed) return speed === before ? met : met + ((kmh - before) / (speed - before)) * (next - met)
    ;[before, met] = [speed, next]
  }
  return met
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The figures by speed are for the level. What comes back downhill is lost to the brakes and the wind.
function pedalledUp({ kind, climbM }: Done, weightKg: number): number {
  if (kind !== 'cycle' || !climbM) return 0
  const { bicycleKg, joulePerKcal, pedalling } = ACTIVITY_ENERGY
  return ((weightKg + bicycleKg) * GRAVITY * climbM) / joulePerKcal / pedalling
}
