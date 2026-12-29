import { OWN_FACTOR } from '@/config/energy/burn'
import type { EnergyConfig } from '@/config/settings/energy'
import { clamp, hundredths, roundTo } from '@/domain/numbers'
import { EVERYDAY, type Everyday } from '@/domain/person'
import { firstGuess, type Person } from './burn'

// What one level comes to for a person.
export interface ActivityLevel {
  everyday: Everyday
  /** × resting energy */
  factor: number
  /** kcal a day */
  kcal: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Every level without training, which stands beside them.
export function activityLevels(person: Person, cfg: EnergyConfig): ActivityLevel[] {
  return EVERYDAY.map((everyday) => {
    const { pal, kcal } = firstGuess(
      { ...person, everyday, trainingDays: 0, recordedKcal: null, activityFactor: null },
      cfg,
    )
    return { everyday, factor: pal, kcal }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The nearest factor that can be set by hand.
export function ownFactor(typed: number): number {
  const { min, max, step } = OWN_FACTOR
  return clamp(hundredths(roundTo(typed, step)), min, max)
}
