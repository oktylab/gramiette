import type { EnergyConfig } from '@/config/settings/energy'
import { roundTo } from '@/domain/numbers'

interface Doubted {
  /** what the model gives; before the diary has taught much it also holds what logs leave out */
  sd: number
  /** kcal of the first guess */
  guess: number
}

// kcal; finer would look surer than it is
const RANGE_STEP = 50

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The kcal to each side of a burn that a screen shows, about two in three people lie within: how far the formula misses, and
// less as soon as the diary knows better. It only ever narrows, so no day makes an estimate look worse than the first one.
export function burnDoubt({ sd, guess }: Doubted, { guessError }: Pick<EnergyConfig, 'guessError'>): number {
  return Math.round(Math.min(sd, guess * guessError))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The same as two ends.
export function burnRange(kcal: number, doubt: number): [from: number, to: number] {
  return [roundTo(kcal - doubt, RANGE_STEP), roundTo(kcal + doubt, RANGE_STEP)]
}
