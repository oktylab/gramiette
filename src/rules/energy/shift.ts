import type { EnergyConfig } from '@/config/settings/energy'
import { clamp } from '@/domain/numbers'

export interface Shift {
  /** kcal a day of burn that came or went with the food, against the first guess */
  burn: number
  /** the kcal a day that the water of the body has got used to, as far as `settled` goes */
  eaten: number
  /** 0 to 1: how far the water has followed since the first day */
  settled: number
}

export const NO_SHIFT: Shift = { burn: 0, eaten: 0, settled: 0 }

type Follows = Pick<EnergyConfig, 'intakeFollow' | 'followDays' | 'startWater' | 'startWaterMost' | 'startWaterDays'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What follows the food by itself, before any tissue has changed: a little less burn (digestion, and a body that saves),
// and water that leaves with glycogen and salt. Expected beforehand, so that the first weeks of a diet are read neither as
// fat nor as a high burn. This is the next morning; everything closes in on its full size over days.
export function nextShift(shift: Shift, kcal: number, guess: number, cfg: Follows): Shift {
  return {
    burn: shift.burn + ((kcal - guess) * cfg.intakeFollow - shift.burn) / cfg.followDays,
    eaten: shift.eaten + (kcal - shift.eaten) / cfg.startWaterDays,
    settled: shift.settled + (1 - shift.settled) / cfg.startWaterDays,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The kg of water that this explains. It leaves by how much less is eaten than what held the weight before, and that is not
// the first guess: when the log misses food, or the person burns less than the formula says, a cut against the guess is
// mostly not real, and neither is its water. So the burn that the model believes in by now is what counts.
export function expectedWater(shift: Shift, burn: number, guess: number, cfg: Follows): number {
  const held = (burn - cfg.intakeFollow * guess) / (1 - cfg.intakeFollow)
  const kg = (cfg.startWater / 1000) * (shift.eaten - shift.settled * held)
  return clamp(kg, -cfg.startWaterMost, cfg.startWaterMost)
}
