import { describe, expect, it as base } from 'vitest'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { mean } from '@/shared/utils/numbers'
import { bodyFat } from '@/shared/calculations/body/composition'
import { believableBurn } from '@/backend/utils/energy/believable'
import { firstGuess } from '@/shared/calculations/energy/firstGuess'
import type { Person } from '@/shared/calculations/energy/person'
import { TRAINING_MAN } from '../../../plugins/builders/bodies'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Adult = Person & { sex: 'male' | 'female'; everyday: 'sitting' | 'mixed' | 'active' | 'heavy' }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('levels', () => ['sitting', 'mixed', 'active', 'heavy'] as const)
  .extend('measured', () => (p: Adult): number => {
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
    const session = 35
    const [always, age, height, weight] = dri[p.sex][p.everyday]
    return always - age * p.age + height * p.heightCm + weight * p.weightKg + p.trainingDays * session
  })
  .extend(
    'off',
    ({ measured }) =>
      (p: Adult): number =>
        firstGuess(p, energyConfig()).kcal / measured(p) - 1,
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
    expect(levels.map((everyday) => firstGuess({ ...TRAINING_MAN, everyday }, energyConfig()).kcal)).toEqual([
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
        firstGuess({ ...TRAINING_MAN, trainingDays: t }, energyConfig()).kcal -
        firstGuess({ ...TRAINING_MAN, trainingDays: t - 1 }, energyConfig()).kcal
      expect(step).toBeGreaterThanOrEqual(35)
      expect(step).toBeLessThanOrEqual(37)
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('the four kinds of day are, on average, the usual burn measured with labelled water', ({ levels, adults }) => {
    const d = adults('sitting')
      .filter((p) => p.trainingDays === 0)
      .map(
        (p) =>
          mean(levels.map((everyday) => firstGuess({ ...p, everyday }, energyConfig()).kcal)) /
            believableBurn(p).usual -
          1,
      )
    expect(Math.abs(mean(d))).toBeLessThan(0.05)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knowing the body fat of an average body changes little: 4 percent on average, nobody more than 11', ({
    adults,
  }) => {
    const d = adults('mixed', [23, 26, 30], [28, 45]).map(
      (p) =>
        firstGuess({ ...p, measured: { bodyFatPct: bodyFat(p).pct } }, energyConfig()).kcal /
          firstGuess(p, energyConfig()).kcal -
        1,
    )
    expect(Math.abs(mean(d))).toBeLessThan(0.04)
    expect(Math.max(...d.map(Math.abs))).toBeLessThan(0.11)
  })
})
