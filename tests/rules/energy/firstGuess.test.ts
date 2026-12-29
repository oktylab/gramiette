// The first two weeks rest on the first guess, so it is held against measured people: the equations of
// the Dietary Reference Intakes 2023 (as Health Canada prints them) and the doubly labelled water
// equation of Bajunaid 2025. Too high a start makes people eat too much.
import { describe, expect, it } from 'vitest'
import { DEFAULT_ENERGY_CONFIG as C } from '@/config/settings/energy'
import { believableBurn } from '@/rules/energy/believable'
import { bodyFat } from '@/rules/energy/body'
import { firstGuess, type Person } from '@/rules/energy/burn'

const DAYS = ['sitting', 'mixed', 'active', 'heavy'] as const
// inactive, low active, active, very active: [base, age, height, weight]
const DRI = {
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
const SESSION = 35

type Adult = Person & { sex: 'male' | 'female'; everyday: (typeof DAYS)[number] }

const dri = (p: Adult): number => {
  const [base, age, height, weight] = DRI[p.sex][p.everyday]
  return base - age * p.age + height * p.heightCm + weight * p.weightKg + p.trainingDays * SESSION
}
const off = (p: Adult): number => firstGuess(p, C).kcal / dri(p) - 1
const mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / v.length

const adults = (everyday: Adult['everyday'], bmis = [20, 23, 26, 30, 35], ages = [19, 28, 45, 65]): Adult[] =>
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
  )

describe('the first guess against measured people', () => {
  const man: Adult = { sex: 'male', age: 28, heightCm: 178, weightKg: 82.4, everyday: 'mixed', trainingDays: 3 }
  it('one man, every kind of day', () => {
    expect(DAYS.map((everyday) => Math.round(dri({ ...man, everyday, trainingDays: 0 })))).toEqual([
      2769, 2987, 3173, 3532,
    ])
    // 1801.5 at rest × (1.5, 1.6, 1.75, 1.9 + 3 × 0.02)
    expect(DAYS.map((everyday) => firstGuess({ ...man, everyday }, C).kcal)).toEqual([2811, 2991, 3262, 3532])
    for (const everyday of DAYS)
      for (let trainingDays = 0; trainingDays <= 7; trainingDays++)
        expect(Math.abs(off({ ...man, everyday, trainingDays })), `${everyday} ${trainingDays}`).toBeLessThan(0.05)
  })
  it('takes what was recorded in place of the training days, but not of a factor set by hand', () => {
    // 1802 at rest, a whole number, × 1.6 = 2883
    const recorded = firstGuess({ ...man, recordedKcal: 150 }, C)
    expect(recorded).toMatchObject({ kcal: 3033, training: 150 })
    expect(firstGuess({ ...man, recordedKcal: 0 }, C)).toMatchObject({ kcal: 2883, training: 0 })
    const byHand = { ...man, activityFactor: 1.7 }
    expect(firstGuess({ ...byHand, recordedKcal: 150 }, C)).toEqual(firstGuess(byHand, C))
  })
  it.each(DAYS)('%s: right on average within 3 percent, for every number of training days', (everyday) => {
    const all = adults(everyday)
    for (let t = 0; t <= 7; t++)
      expect(Math.abs(mean(all.filter((p) => p.trainingDays === t).map(off))), `${t} days`).toBeLessThan(0.03)
  })
  it.each(DAYS)(
    '%s: nobody of BMI 20 to 26 starts more than 7 percent high, nobody at all more than 15 percent off',
    (everyday) => {
      for (const p of adults(everyday, [20, 23, 26])) expect(off(p), JSON.stringify(p)).toBeLessThan(0.07)
      for (const p of adults(everyday)) expect(Math.abs(off(p)), JSON.stringify(p)).toBeLessThan(0.155)
    },
  )
  it('a session adds the same whatever the number, there is no jump on the way from 0 to 7', () => {
    for (let t = 1; t <= 7; t++) {
      const step = firstGuess({ ...man, trainingDays: t }, C).kcal - firstGuess({ ...man, trainingDays: t - 1 }, C).kcal
      expect(step).toBeGreaterThanOrEqual(35)
      expect(step).toBeLessThanOrEqual(37) // 1801.5 × 0.02 = 36
    }
  })
  it('the four kinds of day are, on average, the usual burn measured with labelled water', () => {
    const d = adults('sitting')
      .filter((p) => p.trainingDays === 0)
      .map((p) => mean(DAYS.map((everyday) => firstGuess({ ...p, everyday }, C).kcal)) / believableBurn(p).usual - 1)
    expect(Math.abs(mean(d))).toBeLessThan(0.05)
  })
  it('knowing the body fat of an average body changes little: 4 percent on average, nobody more than 11', () => {
    const d = adults('mixed', [23, 26, 30], [28, 45]).map(
      (p) => firstGuess({ ...p, measured: { bodyFatPct: bodyFat(p).pct } }, C).kcal / firstGuess(p, C).kcal - 1,
    )
    expect(Math.abs(mean(d))).toBeLessThan(0.04)
    expect(Math.max(...d.map(Math.abs))).toBeLessThan(0.11)
  })
})
