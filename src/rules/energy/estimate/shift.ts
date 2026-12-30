import type { EnergyConfig } from '@/config/settings/energy'
import { clamp } from '@/domain/numbers'

export const NO_SHIFT: Shift = { burn: 0, eaten: 0, settled: 0 }

export interface Shift {
  burn: number
  eaten: number
  settled: number
}

type Follows = Pick<EnergyConfig, 'intakeFollow' | 'followDays' | 'startWater' | 'startWaterMost' | 'startWaterDays'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function nextShift(shift: Shift, kcal: number, guess: number, cfg: Follows): Shift {
  return {
    burn: shift.burn + ((kcal - guess) * cfg.intakeFollow - shift.burn) / cfg.followDays,
    eaten: shift.eaten + (kcal - shift.eaten) / cfg.startWaterDays,
    settled: shift.settled + (1 - shift.settled) / cfg.startWaterDays,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function expectedWater(shift: Shift, burn: number, guess: number, cfg: Follows): number {
  const held = (burn - cfg.intakeFollow * guess) / (1 - cfg.intakeFollow)
  const kg = (cfg.startWater / 1000) * (shift.eaten - shift.settled * held)
  return clamp(kg, -cfg.startWaterMost, cfg.startWaterMost)
}
