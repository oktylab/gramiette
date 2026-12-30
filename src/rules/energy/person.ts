import type { Fact } from '@/domain/energy'
import type { Everyday, LifeStage, Sex } from '@/domain/person'
import type { Body } from './body'
import type { Person } from './burn'
import type { Recorded } from './recordedBurn'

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
}

// What the diary shows, beside what was said.
interface Observed {
  measured?: Body['measured']
  recorded?: Recorded | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function personOf(
  facts: PersonFacts,
  weightKg: number | null,
  today: string,
  { measured = {}, recorded = null }: Observed = {},
): { person: Person | null; missing: Fact[] } {
  const { sex, calcAs, birthYear, heightCm, lifeStage, everyday, trainingDays, activityFactor, measuredRestingKcal } =
    facts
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
      ...trainingOf(everyday ?? 'sitting', trainingDays ?? 0, recorded),
      activityFactor,
      measuredRestingKcal,
      measured,
    },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What was recorded in place of what was said, as soon as it is enough. A day on the feet has its walking in it already, so
// only who sits or lies most of the day gets them on top.
function trainingOf(
  everyday: Everyday,
  trainingDays: number,
  recorded: Recorded | null,
): Pick<Person, 'trainingDays' | 'recordedKcal'> {
  if (!recorded?.isEnough) return { trainingDays }
  const isStill = everyday === 'lying' || everyday === 'sitting'
  const kcal = isStill ? recorded.kcal : recorded.kcal - recorded.easyKcal
  return { trainingDays: recorded.trainingDays, recordedKcal: kcal }
}
