import { ACTIVITY_ENERGY, RIDING_MET } from '@/config/energy/activity'
import type { ActivityKind, Stretch } from '@/domain/activity'
import { clamp } from '@/domain/numbers'
import { KMH } from '@/domain/units'

const HOUR = 3600

const GRAVITY = 9.81

interface Gone {
  kind: ActivityKind
  stretches: Stretch[]
}

export interface Burned {
  kcal: number
  easyKcal: number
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

export const activityKcal = (gone: Gone, weightKg: number): number => burnedOn(gone, weightKg).kcal

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
function wattOfSlope(speed: number, slope: number, { factor, back, turn, evenAt }: OnSlope): number {
  const on = clamp(slope, -ACTIVITY_ENERGY.steepest, ACTIVITY_ENERGY.steepest)
  return factor * speed * on * (1 - back ** (1 - turn ** (100 * on + evenAt)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
