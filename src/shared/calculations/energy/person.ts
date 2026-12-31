import { yearOf } from '@/shared/utils/days'
import type { Fact } from '@/shared/enums/energy'
import type { Everyday, LifeStage, Sex } from '@/shared/enums/person'
import type { Body } from '@/shared/calculations/body/composition'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Person extends Body {
  everyday: Everyday
  trainingDays: number
  recordedKcal?: number | null
  activityFactor?: number | null
  measuredRestingKcal?: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface PersonBasics {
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Observed {
  measured?: Body['measured']
  recorded?: RecordedBurn | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface RecordedBurn {
  kcal: number
  easyKcal: number
  trainingDays: number
  isEnough: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function personOf(
  facts: PersonBasics,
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
      age: yearOf(today) - birthYear,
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
function trainingOf(
  everyday: Everyday,
  trainingDays: number,
  recorded: RecordedBurn | null,
): Pick<Person, 'trainingDays' | 'recordedKcal'> {
  if (!recorded?.isEnough) return { trainingDays }
  const isStill = everyday === 'lying' || everyday === 'sitting'
  const kcal = isStill ? recorded.kcal : recorded.kcal - recorded.easyKcal
  return { trainingDays: recorded.trainingDays, recordedKcal: kcal }
}
