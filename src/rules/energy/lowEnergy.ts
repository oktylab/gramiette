import type { EnergyConfig } from '@/config/settings/energy'
import { type Body, bySex, composition } from './body'

// Judged on two weeks, never on one day or on a target; our judgement, like the days that have to be logged.
export const LOW_ENERGY_DAYS = 14
const LOGGED_AT_LEAST = 10

// kcal of a session on the day it is done, measured by armband on lifting days (Drenowatz 2015).
const SESSION_KCAL = 240

export interface Eaten {
  /** mean of the fully logged days */
  kcal: number
  days: number
}

// What is left for the body after training. Only lean people are asked: a planned deficit with fat to spare is not this.
export function eatsTooLittle(
  body: Body & { trainingDays: number },
  eaten: Eaten | null,
  cfg: Pick<EnergyConfig, 'lowEnergyMale' | 'lowEnergyFemale'>,
): boolean {
  if (!eaten || eaten.days < LOGGED_AT_LEAST) return false
  const { fat, leanKg } = composition(body)
  if (fat.pct >= bySex(body, (sex) => (sex === 'male' ? 15 : 25))) return false
  // hormones suffered under 30 in women (Loucks 2003); for men nobody ever set a line, 25 is a careful guess
  const least = bySex(body, (sex) => (sex === 'male' ? cfg.lowEnergyMale : cfg.lowEnergyFemale))
  return (eaten.kcal - (body.trainingDays * SESSION_KCAL) / 7) / leanKg < least
}
