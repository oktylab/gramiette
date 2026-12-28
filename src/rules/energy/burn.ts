import { OWN_FACTOR } from '@/config/energy/burn'
import type { EnergyConfig } from '@/config/settings/energy'
import type { RestingFormula } from '@/domain/energy'
import type { Everyday } from '@/domain/person'
import { type Body, bodyFat, bySex, composition } from './body'
import { clamp } from '@/domain/numbers'

export interface Person extends Body {
  everyday: Everyday
  trainingDays: number
  /** activity level set by hand, it wins over the two above */
  activityFactor?: number | null
  /** from a lab, it wins over every equation */
  measuredRestingKcal?: number | null
}

export interface Resting {
  kcal: number
  /** where it came from */
  formula: RestingFormula | 'measured'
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

const EQUATIONS: Record<RestingFormula, (body: Body) => number> = {
  // Mifflin and St Jeor 1990: the best general start when nothing is known about the body fat
  mifflin: (body) =>
    10 * body.weightKg + 6.25 * body.heightCm - 5 * body.age + bySex(body, (sex) => (sex === 'male' ? 5 : -161)),
  // ten Haaf 2014, from people of 18 to 35 who train: 80 % of athletes within 10 %, the others 41 to 64 % (O'Neill 2023)
  tenhaaf: (body) =>
    11.936 * body.weightKg +
    5.87728 * body.heightCm -
    8.129 * body.age +
    bySex(body, (sex) => (sex === 'male' ? 191.027 : 0)) +
    29.279,
  // Harris and Benedict 1918: right a little more often than the rest in obesity (Macena 2022)
  harris: (body) =>
    bySex(body, (sex) =>
      sex === 'male'
        ? 66.473 + 13.7516 * body.weightKg + 5.0033 * body.heightCm - 6.755 * body.age
        : 655.0955 + 9.5634 * body.weightKg + 1.8496 * body.heightCm - 4.6756 * body.age,
    ),
  // Cunningham 1980, from the lean mass
  cunningham: (body) => 500 + 22 * composition(body).leanKg,
  // Cunningham 1991, known as Katch-McArdle
  katch: (body) => 370 + 21.6 * composition(body).leanKg,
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
  if (person.measuredRestingKcal) return { kcal: Math.round(person.measuredRestingKcal), formula: 'measured' }
  const chosen = formula === 'auto' ? bestFormula(person) : formula
  return { kcal: Math.round(EQUATIONS[chosen](person)), formula: chosen }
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
  const pal = activityLevel(person, cfg)
  const base = resting.kcal * pal
  const kcal = Math.round(base + LIFE_STAGE_KCAL[person.lifeStage ?? 'none'])
  const sd = Math.round(kcal * Math.hypot(cfg.guessError, cfg.logHabit))
  const training = Math.round(base - resting.kcal * activityLevel({ ...person, trainingDays: 0 }, cfg))
  return { kcal, sd, resting, pal, training }
}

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
