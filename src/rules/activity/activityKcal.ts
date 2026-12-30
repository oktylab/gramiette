import { SLOPES } from '@/config/activity'
import { ACTIVITY_ENERGY, RIDING_MET } from '@/config/energy/activity'
import type { ActivityKind } from '@/domain/activity'
import { sum } from '@/domain/numbers'

export interface Gone {
  kind: ActivityKind
  /** on the move */
  seconds: number
  distanceM: number
  climbM: number | null
  bySlope: number[]
}

const HOUR = 3600
const GRAVITY = 9.81

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a way took above rest, in kcal: what the body burns anyway in that time is in the resting burn already.
export function activityKcal(gone: Gone, weightKg: number): number {
  const { kind, seconds, bySlope } = gone
  if (kind !== 'cycle') {
    const equation = kind === 'run' ? ACTIVITY_ENERGY.running : ACTIVITY_ENERGY.walking
    return overSlopes(bySlope, equation) * weightKg
  }
  return (ridingMet(gone) - 1) * weightKg * (seconds / HOUR) + pedalledUp(gone, weightKg)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// kcal for each kg.
function overSlopes(bySlope: number[], equation: number[]): number {
  const flat = (bySlope.length - 1) / 2
  const joule = bySlope.map((metres, i) => metres * costAt(((i - flat) * SLOPES.step) / 100, equation))
  return sum(joule) / ACTIVITY_ENERGY.joulePerKcal
}

const costAt = (slope: number, equation: number[]): number =>
  equation.reduce((cost, factor) => cost * slope + factor, 0)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ridingMet({ seconds, distanceM }: Gone): number {
  const kmh = seconds ? (distanceM / seconds) * 3.6 : 0
  // slower than the slowest that was measured takes as much as that
  let [before, met] = [0, RIDING_MET[0]?.[1] ?? 1]
  for (const [speed, next] of RIDING_MET) {
    if (kmh < speed) return met + ((kmh - before) / (speed - before)) * (next - met)
    ;[before, met] = [speed, next]
  }
  return met
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The figures by speed are for the level. What comes back downhill is lost to the brakes and the wind.
function pedalledUp({ climbM }: Gone, weightKg: number): number {
  if (!climbM) return 0
  const { bicycleKg, joulePerKcal, pedalling } = ACTIVITY_ENERGY
  return ((weightKg + bicycleKg) * GRAVITY * climbM) / joulePerKcal / pedalling
}
