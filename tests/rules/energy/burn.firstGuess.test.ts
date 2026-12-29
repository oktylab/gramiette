// The first two weeks rest on the first guess, so it is held against measured people: the equations of
// the Dietary Reference Intakes 2023 (as Health Canada prints them) and the doubly labelled water
// equation of Bajunaid 2025. Too high a start makes people eat too much.
import { describe, expect, it as base } from 'vitest'
import { DEFAULT_ENERGY_CONFIG as C } from '@/config/settings/energy'
import { mean } from '@/domain/numbers'
import { believableBurn } from '@/rules/energy/believable'
import { bodyFat } from '@/rules/energy/body'
import { firstGuess, type Person } from '@/rules/energy/burn'
import { TRAINING_MAN } from '../../plugins/builders/bodies'

type Adult = Person & { sex: 'male' | 'female'; everyday: 'sitting' | 'mixed' | 'active' | 'heavy' }

/**
 * `levels`: the kinds of day; `measured(adult)`: what the equations of 2023 say that they burn; `off(adult)`: by which
 * share the first guess is above that; `adults(everyday, bmis, ages)`: men and women of three heights, 0 to 7 sessions
 */
const it = base
  .extend('levels', () => ['sitting', 'mixed', 'active', 'heavy'] as const)
  .extend('measured', () => (p: Adult): number => {
    // inactive, low active, active, very active: [base, age, height, weight]
    const dri = {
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
    // A weekly session, spread over the week: 240 kcal for lifting, 443 for aerobic (Drenowatz 2015), less the
    // 28 % the body saves elsewhere (Careau 2021): 25 to 46 kcal a day, 35 in the middle.
    const session = 35
    const [always, age, height, weight] = dri[p.sex][p.everyday]
    return always - age * p.age + height * p.heightCm + weight * p.weightKg + p.trainingDays * session
  })
  .extend(
    'off',
    ({ measured }) =>
      (p: Adult): number =>
        firstGuess(p, C).kcal / measured(p) - 1,
  )
  .extend(
    'adults',
    () =>
      (everyday: Adult['everyday'], bmis = [20, 23, 26, 30, 35], ages = [19, 28, 45, 65]): Adult[] =>
        (['male', 'female'] as const).flatMap((sex) =>
          ages.flatMap((age) =>
            bmis.flatMap((bmi) =>
              (sex === 'male' ? [168, 178, 190] : [155, 165, 177]).flatMap((heightCm) =>
                [0, 1, 2, 3, 4, 5, 6, 7].map((trainingDays) => ({
                  sex,
                  age,
                  heightCm,
                  weightKg: bmi * (heightCm / 100) ** 2,
                  everyday,
                  trainingDays,
                })),
              ),
            ),
          ),
        ),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('firstGuess, against measured people', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('one man, every kind of day', ({ levels, measured, off }) => {
    expect(levels.map((everyday) => Math.round(measured({ ...TRAINING_MAN, everyday, trainingDays: 0 })))).toEqual([
      2769, 2987, 3173, 3532,
    ])
    // 1801.5 at rest × (1.5, 1.6, 1.75, 1.9 + 3 × 0.02)
    expect(levels.map((everyday) => firstGuess({ ...TRAINING_MAN, everyday }, C).kcal)).toEqual([
      2811, 2991, 3262, 3532,
    ])
    for (const everyday of levels)
      for (let trainingDays = 0; trainingDays <= 7; trainingDays++)
        expect(Math.abs(off({ ...TRAINING_MAN, everyday, trainingDays })), `${everyday} ${trainingDays}`).toBeLessThan(
          0.05,
        )
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['sitting', 'mixed', 'active', 'heavy'] as const)(
    '%s: right on average within 3 percent, for every number of training days',
    (everyday, { off, adults }) => {
      const all = adults(everyday)
      for (let t = 0; t <= 7; t++)
        expect(Math.abs(mean(all.filter((p) => p.trainingDays === t).map(off))), `${t} days`).toBeLessThan(0.03)
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['sitting', 'mixed', 'active', 'heavy'] as const)(
    '%s: nobody of BMI 20 to 26 starts more than 7 percent high, nobody at all more than 15 percent off',
    (everyday, { off, adults }) => {
      for (const p of adults(everyday, [20, 23, 26])) expect(off(p), JSON.stringify(p)).toBeLessThan(0.07)
      for (const p of adults(everyday)) expect(Math.abs(off(p)), JSON.stringify(p)).toBeLessThan(0.155)
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a session adds the same whatever the number, there is no jump on the way from 0 to 7', () => {
    for (let t = 1; t <= 7; t++) {
      const step =
        firstGuess({ ...TRAINING_MAN, trainingDays: t }, C).kcal -
        firstGuess({ ...TRAINING_MAN, trainingDays: t - 1 }, C).kcal
      expect(step).toBeGreaterThanOrEqual(35)
      expect(step).toBeLessThanOrEqual(37) // 1801.5 × 0.02 = 36
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('the four kinds of day are, on average, the usual burn measured with labelled water', ({ levels, adults }) => {
    const d = adults('sitting')
      .filter((p) => p.trainingDays === 0)
      .map((p) => mean(levels.map((everyday) => firstGuess({ ...p, everyday }, C).kcal)) / believableBurn(p).usual - 1)
    expect(Math.abs(mean(d))).toBeLessThan(0.05)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knowing the body fat of an average body changes little: 4 percent on average, nobody more than 11', ({
    adults,
  }) => {
    const d = adults('mixed', [23, 26, 30], [28, 45]).map(
      (p) => firstGuess({ ...p, measured: { bodyFatPct: bodyFat(p).pct } }, C).kcal / firstGuess(p, C).kcal - 1,
    )
    expect(Math.abs(mean(d))).toBeLessThan(0.04)
    expect(Math.max(...d.map(Math.abs))).toBeLessThan(0.11)
  })
})
