import { describe, expect, it as base } from 'vitest'
import { believableBurn } from '@/backend/utils/energy/believable'
import { bodyFat } from '@/shared/calculations/body/composition'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { firstGuess } from '@/shared/calculations/energy/firstGuess'
import type { Person } from '@/shared/calculations/energy/person'
import { TRAINING_MAN } from '../../../plugins/builders/bodies'
import { average } from '../../../plugins/builders/average'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Adult = Person & { sex: 'male' | 'female'; everyday: 'sitting' | 'mixed' | 'active' | 'heavy' }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('levels', () => ['sitting', 'mixed', 'active', 'heavy'] as const)
  .extend('trainings', () => [0, 1, 2, 3, 4, 5, 6, 7])
  .extend(
    'guess',
    () =>
      (adult: Person): number =>
        firstGuess(adult, energyConfig()).kcal,
  )
  .extend('measured', () => (adult: Adult): number => {
    const dietaryReferenceIntakes2023 = {
      male: {
        sitting: [753.07, 10.83, 6.5, 14.1],
        mixed: [581.47, 10.83, 8.3, 14.94],
        active: [1004.82, 10.83, 6.52, 15.91],
        heavy: [-517.88, 10.83, 15.61, 19.11],
      },
      female: {
        sitting: [584.9, 7.01, 5.72, 11.71],
        mixed: [575.77, 7.01, 6.6, 12.14],
        active: [710.25, 7.01, 6.54, 12.34],
        heavy: [511.83, 7.01, 9.07, 12.56],
      },
    } as const
    const session = 35
    const [always, age, height, weight] = dietaryReferenceIntakes2023[adult.sex][adult.everyday]
    const { heightCm, weightKg, trainingDays } = adult
    return always - age * adult.age + height * heightCm + weight * weightKg + trainingDays * session
  })
  .extend(
    'off',
    ({ guess, measured }) =>
      (adult: Adult): number =>
        guess(adult) / measured(adult) - 1,
  )
  .extend(
    'adults',
    ({ trainings }) =>
      (everyday: Adult['everyday'], bmis = [20, 23, 26, 30, 35], ages = [19, 28, 45, 65]): Adult[] => {
        const heights = { male: [168, 178, 190], female: [155, 165, 177] }
        return (['male', 'female'] as const).flatMap((sex) =>
          ages.flatMap((age) =>
            bmis.flatMap((bmi) =>
              heights[sex].flatMap((heightCm) => {
                const weightKg = bmi * (heightCm / 100) ** 2
                return trainings.map((trainingDays) => ({ sex, age, heightCm, weightKg, everyday, trainingDays }))
              }),
            ),
          ),
        )
      },
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the first guess, against people who were measured', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('meets one man on every kind of day, and each training adds the same', ({
    levels,
    trainings,
    guess,
    measured,
    off,
  }) => {
    const atRest = levels.map((everyday) => Math.round(measured({ ...TRAINING_MAN, everyday, trainingDays: 0 })))
    expect(atRest).toEqual([2769, 2987, 3173, 3532])
    expect(levels.map((everyday) => guess({ ...TRAINING_MAN, everyday }))).toEqual([2811, 2991, 3262, 3532])
    for (const everyday of levels)
      for (const trainingDays of trainings) {
        const man = { ...TRAINING_MAN, everyday, trainingDays }
        expect(Math.abs(off(man)), `${everyday}, ${trainingDays} trainings`).toBeLessThan(0.05)
      }
    const guesses = trainings.map((trainingDays) => guess({ ...TRAINING_MAN, trainingDays }))
    const steps = guesses.slice(1).map((kcal, i) => kcal - (guesses[i] ?? NaN))
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(35)
    expect(Math.max(...steps)).toBeLessThanOrEqual(37)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is right within 3 % on average, and far off for nobody', ({ levels, trainings, off, adults }) => {
    for (const everyday of levels) {
      const all = adults(everyday)
      for (const times of trainings) {
        const offs = all.filter(({ trainingDays }) => trainingDays === times).map(off)
        expect.soft(Math.abs(average(offs)), `${everyday}, ${times} trainings`).toBeLessThan(0.03)
      }
      const slim = adults(everyday, [20, 23, 26]).map(off)
      expect.soft(Math.max(...slim), `${everyday}, nobody slim starts high`).toBeLessThan(0.07)
      expect.soft(Math.max(...all.map(off).map(Math.abs)), `${everyday}, anybody`).toBeLessThan(0.155)
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the usual burn of labelled water over all kinds of day, and moves little with a known body fat', ({
    levels,
    guess,
    adults,
  }) => {
    const resting = adults('sitting').filter(({ trainingDays }) => trainingDays === 0)
    const overLevels = resting.map((adult) => {
      const kcal = average(levels.map((everyday) => guess({ ...adult, everyday })))
      return kcal / believableBurn(adult).usual - 1
    })
    expect(Math.abs(average(overLevels))).toBeLessThan(0.05)
    const withFat = adults('mixed', [23, 26, 30], [28, 45]).map((adult) => {
      const known = { ...adult, measured: { bodyFatPct: bodyFat(adult).pct } }
      return guess(known) / guess(adult) - 1
    })
    expect(Math.abs(average(withFat))).toBeLessThan(0.04)
    expect(Math.max(...withFat.map(Math.abs))).toBeLessThan(0.11)
  })
})
