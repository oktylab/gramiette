import { ACTIVITY_ENERGY, RIDING_MET } from '@/config/energy/activity'
import type { ActivityKind, Stretch } from '@/domain/activity'
import { clamp } from '@/domain/numbers'

export interface Gone {
  kind: ActivityKind
  stretches: Stretch[]
}

export interface Burned {
  /** above rest: what the body burns anyway in that time is in the resting burn already */
  kcal: number
  /** the part of it on foot no faster than people walk */
  easyKcal: number
  /** all the others */
  hardSeconds: number
}

interface OnFoot {
  still: number
  bySpeed: number[][]
}

interface OnSlope {
  factor: number
  back: number
  turn: number
  evenAt: number
}

const HOUR = 3600
const KMH = 3.6
const GRAVITY = 9.81

export const activityKcal = (gone: Gone, weightKg: number): number => burnedOn(gone, weightKg).kcal

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a way took, each stretch by its own speed and slope.
export function burnedOn({ kind, stretches }: Gone, weightKg: number): Burned {
  const burned = { kcal: 0, easyKcal: 0, hardSeconds: 0 }
  for (const [metres, seconds, rise] of stretches) {
    if (seconds <= 0) continue
    const speed = metres / seconds
    const slope = metres > 0 ? rise / metres : 0
    const { kcal, isEasy } = kind === 'bike' ? riding(speed, slope, weightKg) : onFoot(speed, slope, weightKg)
    const took = kcal * (seconds / HOUR)
    burned.kcal += took
    if (isEasy) burned.easyKcal += took
    else burned.hardSeconds += seconds
  }
  return burned
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// kcal an hour. People change to a run where it takes less than a walk, so the lower of the two is what it took, and nothing
// jumps where they meet: near 7.8 km/h on the level, and measured at 8.0 with a spread of 0.8; rotstein2005.
function onFoot(speed: number, slope: number, weightKg: number): { kcal: number; isEasy: boolean } {
  const { walking, walkingSlope, running, runningSlope, joulePerKcal, rest } = ACTIVITY_ENERGY
  const walk = wattOf(speed, walking) + wattOfSlope(speed, slope, walkingSlope)
  const run = wattOf(speed, running) + wattOfSlope(speed, slope, runningSlope)
  const kcal = (Math.min(walk, run) * HOUR) / joulePerKcal
  return { kcal: Math.max(0, kcal - rest) * weightKg, isEasy: walk <= run }
}

const wattOf = (speed: number, { still, bySpeed }: OnFoot): number =>
  bySpeed.reduce((watt, [factor = 0, power = 1]) => watt + factor * speed ** power, still)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Down a gentle slope the hill helps. The steeper it gets, the more the legs have to brake.
function wattOfSlope(speed: number, slope: number, { factor, back, turn, evenAt }: OnSlope): number {
  const on = clamp(slope, -ACTIVITY_ENERGY.steepest, ACTIVITY_ENERGY.steepest)
  return factor * speed * on * (1 - back ** (1 - turn ** (100 * on + evenAt)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// kcal an hour: what the speed takes on the level, and what lifts rider and bicycle. Downhill that is given back, until
// nobody has to pedal.
function riding(speed: number, slope: number, weightKg: number): { kcal: number; isEasy: boolean } {
  const { bicycleKg, joulePerKcal, pedalling, rest } = ACTIVITY_ENERGY
  const lift = ((weightKg + bicycleKg) * GRAVITY * slope * speed * HOUR) / joulePerKcal / pedalling
  return { kcal: Math.max(0, (ridingMet(speed * KMH) - rest) * weightKg + lift), isEasy: false }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ridingMet(kmh: number): number {
  const { rest } = ACTIVITY_ENERGY
  let [before, met] = [0, rest]
  for (const [speed, next] of RIDING_MET) {
    if (kmh < speed) return met + ((kmh - before) / (speed - before)) * (next - met)
    ;[before, met] = [speed, next]
  }
  return met
}
