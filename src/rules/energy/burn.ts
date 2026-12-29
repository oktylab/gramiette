import { OWN_FACTOR } from '@/config/energy/burn'
import type { EnergyConfig } from '@/config/settings/energy'
import { RESTING_FIGURES, type RestingFigure, type RestingFormula, type RestingTerm } from '@/domain/energy'
import type { Everyday } from '@/domain/person'
import { type Body, bodyFat, bySex, composition } from './body'
import { clamp, sum } from '@/domain/numbers'

export interface Person extends Body {
  everyday: Everyday
  trainingDays: number
  /** kcal a day that activities add, from what was recorded; it wins over the training days */
  recordedKcal?: number | null
  /** activity level set by hand, it wins over the two above */
  activityFactor?: number | null
  /** from a lab, it wins over every equation */
  measuredRestingKcal?: number | null
}

export interface Resting {
  kcal: number
  /** where it came from */
  formula: RestingFormula | 'measured'
  /** the sum it comes from; none for one from a lab */
  terms: RestingTerm[]
  plus: number
}

export interface FirstGuess {
  kcal: number
  /** one standard deviation, kcal */
  sd: number
  resting: Resting
  /** activity level: the burn as a multiple of the resting energy */
  pal: number
  /** kcal of the guess that training adds, 0 with a factor set by hand */
  training: number
}

// What an equation multiplies, and what it adds in the end.
type Equation = Partial<Record<RestingFigure, number>> & { plus: number }

const EQUATIONS: Record<RestingFormula, (body: Body) => Equation> = {
  // Mifflin and St Jeor 1990: the best general start when nothing is known about the body fat
  mifflin: (body) => ({
    weightKg: 10,
    heightCm: 6.25,
    age: -5,
    plus: bySex(body, (sex) => (sex === 'male' ? 5 : -161)),
  }),
  // ten Haaf 2014, from people of 18 to 35 who train: 80 % of athletes within 10 %, the others 41 to 64 % (O'Neill 2023)
  tenhaaf: (body) => ({
    weightKg: 11.936,
    heightCm: 5.87728,
    age: -8.129,
    plus: bySex(body, (sex) => (sex === 'male' ? 191.027 : 0)) + 29.279,
  }),
  // Harris and Benedict 1918: right a little more often than the rest in obesity (Macena 2022)
  harris: (body) => {
    const either = (male: number, female: number): number => bySex(body, (sex) => (sex === 'male' ? male : female))
    return {
      weightKg: either(13.7516, 9.5634),
      heightCm: either(5.0033, 1.8496),
      age: either(-6.755, -4.6756),
      plus: either(66.473, 655.0955),
    }
  },
  // Cunningham 1980, from the lean mass
  cunningham: () => ({ leanKg: 22, plus: 500 }),
  // Cunningham 1991, known as Katch-McArdle
  katch: () => ({ leanKg: 21.6, plus: 370 }),
}

// Extra kcal a day. Breastfeeding: 2023 DRI, first and second half year. Pregnancy: the values of 2005; the edition of 2023
// has equations of its own, not needed where no deficit is ever planned.
const LIFE_STAGE_KCAL = {
  none: 0,
  pregnant1: 0,
  pregnant2: 340,
  pregnant3: 452,
  lactating1: 400,
  lactating2: 380,
} as const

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
// From the lean mass when more than BMI is known about the body fat. No equation for athletes by itself: the activity
// levels are set against Mifflin with training in them, so it would count training twice. Ten Haaf stays a choice for who
// trains as much as the people it was made with, about five sessions and nine hours a week.
function bestFormula(person: Person): RestingFormula {
  return bodyFat(person).source === 'bmi' ? 'mifflin' : 'katch'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The daily burn over the resting energy. Sedentary and light lives measure 1.40 to 1.69, active ones 1.70 to 1.99
// (Westerterp 2013); the four steps from sitting on are set so that the result meets the 2023 DRI.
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
// What a person burns, before their own data takes over.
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

// A factor set by hand has all of the day in it already.
const isRecorded = (person: Person): person is Person & { recordedKcal: number } =>
  !person.activityFactor && typeof person.recordedKcal === 'number'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The energy in a kg of weight change at this body fat (Forbes, Hall 2008): lean people lose more lean, which holds less.
export function kcalPerKg(
  fatKg: number,
  gaining: boolean,
  { fatKcal, leanKcal, forbes, buildKcal }: Pick<EnergyConfig, 'fatKcal' | 'leanKcal' | 'forbes' | 'buildKcal'>,
): number {
  const fat = Math.max(3, fatKg)
  return (fatKcal * fat + leanKcal * forbes) / (fat + forbes) + (gaining ? buildKcal : 0)
}
