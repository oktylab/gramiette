import { OWN_FACTOR } from '@/config/energy/burn'
import type { EnergyConfig } from '@/config/settings/energy'
import { clamp, hundredths, roundTo } from '@/domain/numbers'
import { type Everyday, EVERYDAY } from '@/domain/person'
import { firstGuess } from './firstGuess'
import type { Person } from './person'

export interface ActivityLevel {
  everyday: Everyday
  factor: number
  kcal: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
export function ownFactor(typed: number): number {
  const { min, max, step } = OWN_FACTOR
  return clamp(hundredths(roundTo(typed, step)), min, max)
}
