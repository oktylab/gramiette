import type { UserSettings } from '@/config/settings/app'
import type { Fact } from '@/domain/energy'
import type { Everyday, LifeStage, Sex } from '@/domain/person'
import type { Body } from './body'
import type { Person } from './burn'
import { trainingsAWeek } from './dayTargets'

export interface PersonFacts {
  sex: Sex | null
  calcAs: 'male' | 'female' | null
  birthYear: number | null
  heightCm: number | null
  lifeStage: LifeStage
  everyday: Everyday | null
  trainingDays: number | null
  activityFactor: number | null
  measuredRestingKcal: number | null
  settings: Pick<UserSettings, 'dayTargets'>
}

export function personOf(
  facts: PersonFacts,
  weightKg: number | null,
  today: string,
  measured: Body['measured'] = {},
): { person: Person | null; missing: Fact[] } {
  const { sex, calcAs, birthYear, heightCm, lifeStage, everyday, activityFactor, measuredRestingKcal } = facts
  if (!sex || !birthYear || !heightCm || !weightKg) {
    const known: [Fact, unknown][] = [
      ['sex', sex],
      ['birthYear', birthYear],
      ['heightCm', heightCm],
      ['weight', weightKg],
    ]
    return { person: null, missing: known.filter(([, value]) => !value).map(([fact]) => fact) }
  }
  return {
    missing: [],
    person: {
      sex,
      calcAs,
      age: Number(today.slice(0, 4)) - birthYear,
      heightCm,
      weightKg,
      lifeStage,
      everyday: everyday ?? 'sitting',
      trainingDays: trainingsAWeek(facts),
      activityFactor,
      measuredRestingKcal,
      measured,
    },
  }
}
