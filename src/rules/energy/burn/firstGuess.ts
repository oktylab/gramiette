import { OWN_FACTOR } from '@/config/energy/burn'
import type { EnergyConfig } from '@/config/settings/energy'
import { RESTING_FIGURES, type RestingFigure, type RestingFormula, type RestingTerm } from '@/domain/energy'
import { clamp, roundTo, sum } from '@/domain/numbers'
import type { Everyday } from '@/domain/person'
import { type Body, bodyFat, bySex, composition } from '@/rules/body/composition'
import type { Person } from './person'

const LIFE_STAGE_KCAL = {
  none: 0,
  pregnant1: 0,
  pregnant2: 340,
  pregnant3: 452,
  lactating1: 400,
  lactating2: 380,
} as const

const RANGE_STEP = 50

interface Resting {
  kcal: number
  formula: RestingFormula | 'measured'
  terms: RestingTerm[]
  plus: number
}

export interface FirstGuess {
  kcal: number
  sd: number
  resting: Resting
  pal: number
  training: number
}

type Equation = Partial<Record<RestingFigure, number>> & { plus: number }

interface Doubted {
  sd: number
  guess: number
}

const EQUATIONS: Record<RestingFormula, (body: Body) => Equation> = {
  mifflin: (body) => ({
    weightKg: 10,
    heightCm: 6.25,
    age: -5,
    plus: bySex(body, (sex) => (sex === 'male' ? 5 : -161)),
  }),
  tenhaaf: (body) => ({
    weightKg: 11.936,
    heightCm: 5.87728,
    age: -8.129,
    plus: bySex(body, (sex) => (sex === 'male' ? 191.027 : 0)) + 29.279,
  }),
  harris: (body) => {
    const either = (male: number, female: number): number => bySex(body, (sex) => (sex === 'male' ? male : female))
    return {
      weightKg: either(13.7516, 9.5634),
      heightCm: either(5.0033, 1.8496),
      age: either(-6.755, -4.6756),
      plus: either(66.473, 655.0955),
    }
  },
  cunningham: () => ({ leanKg: 22, plus: 500 }),
  katch: () => ({ leanKg: 21.6, plus: 370 }),
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function restingEnergy(person: Person, formula: RestingFormula | 'auto' = 'auto'): Resting {
  if (person.measuredRestingKcal)
    return { kcal: Math.round(person.measuredRestingKcal), formula: 'measured', terms: [], plus: 0 }
  const chosen = formula === 'auto' ? bestFormula(person) : formula
  const { plus, ...factors } = EQUATIONS[chosen](person)
  const figures = { ...person, leanKg: composition(person).leanKg }
  const terms = RESTING_FIGURES.flatMap((of) => {
    const factor = factors[of]
    return factor === undefined ? [] : [{ of, factor, value: figures[of] }]
  })
  const kcal = plus + sum(terms.map(({ factor, value }) => factor * value))
  return { kcal: Math.round(kcal), formula: chosen, terms, plus }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function bestFormula(person: Person): RestingFormula {
  return bodyFat(person).source === 'bmi' ? 'mifflin' : 'katch'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityLevel(
  { everyday, trainingDays, activityFactor }: Pick<Person, 'everyday' | 'trainingDays' | 'activityFactor'>,
  cfg: Pick<EnergyConfig, 'palLying' | 'palSitting' | 'palMixed' | 'palActive' | 'palHeavy' | 'palTraining'>,
): number {
  if (activityFactor) return activityFactor
  const levels: Record<Everyday, number> = {
    lying: cfg.palLying,
    sitting: cfg.palSitting,
    mixed: cfg.palMixed,
    active: cfg.palActive,
    heavy: cfg.palHeavy,
  }
  return Math.min(OWN_FACTOR.max, levels[everyday] + cfg.palTraining * clamp(trainingDays, 0, 7))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function firstGuess(person: Person, cfg: EnergyConfig): FirstGuess {
  const resting = restingEnergy(person, cfg.resting)
  const still = resting.kcal * activityLevel({ ...person, trainingDays: 0 }, cfg)
  const most = resting.kcal * OWN_FACTOR.max
  const base = isRecorded(person)
    ? Math.min(most, still + person.recordedKcal)
    : resting.kcal * activityLevel(person, cfg)
  const pal = base / resting.kcal
  const kcal = Math.round(base + LIFE_STAGE_KCAL[person.lifeStage ?? 'none'])
  const sd = Math.round(kcal * Math.hypot(cfg.guessError, cfg.logHabit))
  const training = Math.round(base - still)
  return { kcal, sd, resting, pal, training }
}

const isRecorded = (person: Person): person is Person & { recordedKcal: number } =>
  !person.activityFactor && typeof person.recordedKcal === 'number'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function burnDoubt({ sd, guess }: Doubted, { guessError }: Pick<EnergyConfig, 'guessError'>): number {
  return Math.round(Math.min(sd, guess * guessError))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function burnRange(kcal: number, doubt: number): [from: number, to: number] {
  return [roundTo(kcal - doubt, RANGE_STEP), roundTo(kcal + doubt, RANGE_STEP)]
}
