import { readFileSync, globSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { DEFAULT_ENERGY_CONFIG } from '@/config/settings/energy'
import { stepFormula } from '@/features/you/maths/stepFormula'
import { stepInfo, stepTitle, stepValue } from '@/features/you/maths/stepWords'
import { BURN_STEPS, EAT_STEPS, EQUATION_PAPER, FOOD_STEPS, papersOf, STEPS } from '@/features/you/maths/steps'
import { translator } from '@/i18n'
import { makeFormat } from '@/page/format/format'
import { ruledTargets } from '@/rules/energy/targets'
import { energyOf } from '../../../builders/energy'

const cfg = DEFAULT_ENERGY_CONFIG
const t = translator('en')
const fmt = makeFormat({ locale: 'en', energyUnit: 'kcal', unitSystem: 'metric' })
// 1.5 for sitting and 0.02 for each of three trainings
const known = energyOf()
const state = energyOf({
  burn: { ...known.burn, guess: 2184, kcal: 2150, maintenance: 2196, pal: 1.56, training: 84 },
  advice: { ...known.advice, plan: { ...known.advice.plan, kcal: 1700, kgPerWeek: -0.38 } },
})
const body = {
  sex: 'female',
  age: 34,
  heightCm: 165,
  weightKg: 70,
  trainingDays: 3,
  measured: { bodyFatPct: 30 },
} as const
const ruled = ruledTargets(1700, body, 'lose', cfg)
const formula = (id: Parameters<typeof stepFormula>[0]): string | null =>
  stepFormula(id, { state, ruled, trainingDays: 3, cfg, t, fmt })
const value = (id: keyof typeof STEPS): string => stepValue(id, state, ruled.targets, fmt)

describe('the sum with the figures of the person', () => {
  it('starts from the published equation', () => {
    expect(formula('resting')).toBe('10 × 70 kg + 6.25 × 165 cm − 5 × 34 years − 161')
    expect(value('resting')).toBe('1,400 kcal')
    const { resting } = state.burn
    const lab = energyOf({ burn: { ...state.burn, resting: { ...resting, formula: 'measured', terms: [], plus: 0 } } })
    expect(stepFormula('resting', { state: lab, ruled, trainingDays: 3, cfg, t, fmt })).toBeNull()
  })

  it('goes on to the burn', () => {
    // 1400 x 0.5 = 700, and 1400 x 0.06 = 84
    expect([formula('activity'), value('activity')]).toEqual(['1,400 × (1.5 − 1)', '+700 kcal'])
    expect([formula('training'), value('training')]).toEqual(['1,400 × 0.02 × 3', '+84 kcal'])
    expect(value('learned')).toBe('−34 kcal')
  })

  it('and to what there is to eat', () => {
    // 23 kg of fat: (9441 x 23 + 1816 x 10.4) / 33.4 = 7067 kcal, and 0.38 x 7067 / 7 / 0.76 = 505, 496 before rounding
    expect(formula('pace')).toBe('0.38 kg × 7,067 kcal/kg ÷ 7 ÷ 0.76')
    expect(value('pace')).toBe('−496 kcal')
  })

  it('and to grams and water', () => {
    // 70 % of 70 kg is 49 kg lean: 2.6 x 49 = 127
    expect([formula('protein'), value('protein')]).toEqual(['2.6 g × 49 kg', '125 g'])
    const { protein, fat, carbohydrate } = ruled.targets
    expect(formula('carbohydrate')).toBe(`(1,700 − 4 × ${protein} − 9 × ${fat}) ÷ 4`)
    expect(Math.abs((1700 - 4 * protein - 9 * fat) / 4 - carbohydrate)).toBeLessThanOrEqual(2.5)
    expect(formula('fibre')).toBe('14 g × 1,700 ÷ 1,000')
    expect(formula('water')).toMatch(/^30 ml × [\d.]+ kg \+ 150 ml$/)
  })
})

describe('the steps', () => {
  const all = [...BURN_STEPS, ...EAT_STEPS, ...FOOD_STEPS]

  it('each have a name and a line that says what they are', () => {
    for (const id of all) {
      expect(stepTitle(id, t)).not.toMatch(/^you\./)
      expect(stepInfo(id, state.burn, ruled.reasons, { t, fmt })).toBeTruthy()
    }
  })

  it('name studies that the wiki has', () => {
    const refs = globSync('src/data/wiki/refs/*.json').flatMap((file) =>
      Object.keys(z.record(z.string(), z.unknown()).parse(JSON.parse(readFileSync(file, 'utf8')))),
    )
    const papers = [...Object.values(STEPS).flatMap((step) => step.papers), ...Object.values(EQUATION_PAPER)]
    expect(papers.filter((key) => !refs.includes(key))).toEqual([])
    expect(papersOf('resting', 'katch')[0]).toBe('cunningham1991')
    expect(papersOf('resting', 'measured')).toEqual([])
  })
})
