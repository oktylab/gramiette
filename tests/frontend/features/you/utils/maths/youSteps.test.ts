import { globSync, readFileSync } from 'node:fs'
import { describe, expect, it as base } from 'vitest'
import { z } from 'zod'
import { ENERGY } from '@/shared/config/settings/energy'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { youStepFormula } from '@/frontend/features/you/utils/maths/youStepFormula'
import { YOU_STEP_ABOUT, YOU_STEP_EQUATIONS, YOU_STEPS, type YouStep } from '@/frontend/features/you/config/youSteps'
import { papersOf, stepInfo, stepTitle, stepValue } from '@/frontend/features/you/utils/maths/youSteps'
import { translator } from '@/shared/i18n/language/translator'
import { messages } from '@/shared/i18n/language/messages'
import { ruledTargets } from '@/shared/calculations/energy/macroTargets'
import { energyOf } from '../../../../../plugins/builders/energy'
import { formatOf } from '../../../../../plugins/builders/formats'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('state', () => {
    const { burn, advice } = energyOf()
    return energyOf({
      burn: { ...burn, guess: 2184, kcal: 2150, maintenance: 2196, pal: 1.56, training: 84 },
      advice: { ...advice, plan: { ...advice.plan, kcal: 1700, kgPerWeek: -0.38 } },
    })
  })
  .extend('ruled', () => {
    const body = { sex: 'female', age: 34, heightCm: 165, weightKg: 70, trainingDays: 3 } as const
    return ruledTargets(1700, { ...body, measured: { bodyFatPct: 30 } }, 'lose', energyConfig())
  })
  .extend(
    'formula',
    ({ state, ruled }) =>
      (id: Parameters<typeof youStepFormula>[0], shown: ReadyEnergy = state): string | null => {
        const words = { cfg: energyConfig(), t: translator('en'), fmt: formatOf() }
        return youStepFormula(id, { state: shown, ruled, trainingDays: 3, ...words })
      },
  )
  .extend(
    'value',
    ({ state, ruled }) =>
      (id: YouStep): string =>
        stepValue(id, state, ruled.targets, formatOf()),
  )
  .extend('step', ({ state }) => ({ ...state, advice: { ...state.advice, energy: 1800, trust: 0.5 } }))
  .extend('maths', [...Object.values(YOU_STEP_ABOUT).flatMap(({ settings = [] }) => settings), 'checkInEvery' as const])

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('stepFormula and stepValue, with the figures of the person', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('starts from the published equation', ({ state, formula, value }) => {
    expect(formula('resting')).toBe('10 × 70 kg + 6.25 × 165 cm − 5 × 34 years − 161')
    expect(value('resting')).toBe('1,400 kcal')
    const { resting } = state.burn
    const lab = energyOf({ burn: { ...state.burn, resting: { ...resting, formula: 'measured', terms: [], plus: 0 } } })
    expect(formula('resting', lab)).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes on to the burn', ({ formula, value }) => {
    expect([formula('activity'), value('activity')]).toEqual(['1,400 × (1.5 − 1)', '+700 kcal'])
    expect([formula('training'), value('training')]).toEqual(['1,400 × 0.02 × 3', '+84 kcal'])
    expect(value('learned')).toBe('−34 kcal')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('and to what there is to eat', ({ formula, value }) => {
    expect(formula('pace')).toBe('0.38 kg × 7,067 kcal/kg ÷ 7 ÷ 0.76')
    expect(value('pace')).toBe('−496 kcal')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names the part of the way that waits', ({ step, formula, ruled }) => {
    expect(formula('held', step)).toBe('50 % × (1,900 − 1,700)')
    expect(stepValue('held', step, ruled.targets, formatOf())).toBe('+100 kcal')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says which weight the equation took, once it is another one', ({ state, ruled }) => {
    const words = { t: translator('en'), fmt: formatOf() }
    const now = { ...state, body: { ...state.body, trendKg: 68 } }
    expect(stepInfo('resting', now, ruled.reasons, words)).toContain('your first weight, 70.0 kg')
    expect(stepInfo('resting', state, ruled.reasons, words)).not.toContain('first weight')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('and to grams and water', ({ ruled, formula, value }) => {
    expect([formula('protein'), value('protein')]).toEqual(['2.6 g × 49 kg', '125 g'])
    const { protein, fat, carbohydrate } = ruled.targets
    expect(formula('carbohydrate')).toBe(`(1,700 − 4 × ${protein} − 9 × ${fat}) ÷ 4`)
    expect(Math.abs((1700 - 4 * protein - 9 * fat) / 4 - carbohydrate)).toBeLessThanOrEqual(2.5)
    expect(formula('fibre')).toBe('14 g × 1,700 ÷ 1,000')
    expect(formula('water')).toMatch(/^30 ml × [\d.]+ kg \+ 150 ml$/)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the steps', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('each have a name and a line that says what they are', ({ state, ruled }) => {
    const t = translator('en')
    for (const id of Object.values(YOU_STEPS).flat()) {
      expect(stepTitle(id, t)).not.toMatch(/^you\./)
      expect(stepInfo(id, state, ruled.reasons, { t, fmt: formatOf() })).toMatch(/\w/)
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('name studies that the wiki has', () => {
    const refs = globSync('data/wiki/refs/*.json').flatMap((file) =>
      Object.keys(z.record(z.string(), z.unknown()).parse(JSON.parse(readFileSync(file, 'utf8')))),
    )
    const papers = [
      ...Object.values(YOU_STEP_ABOUT).flatMap((step) => step.papers),
      ...Object.values(YOU_STEP_EQUATIONS),
    ]
    expect(papers.filter((key) => !refs.includes(key))).toEqual([])
    expect(papersOf('resting', 'katch')[0]).toBe('cunningham1991')
    expect(papersOf('resting', 'measured')).toEqual([])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the settings of the engine', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('that a person can change have a name, and so have their options', ({ maths }) => {
    const wanted = maths.flatMap((key) => {
      const spec = ENERGY.specs[key]
      const options = spec.kind === 'choice' ? spec.options.map((option) => `you.set.${key}.${option}`) : []
      return [`you.set.${key}`, ...options]
    })
    expect(wanted.filter((key) => !Object.hasOwn(messages, key))).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('that are not on the page are not settings any more', ({ maths }) => {
    expect(ENERGY.keys.filter((key) => !maths.includes(key))).toEqual([])
    expect(maths.filter((key, at) => maths.indexOf(key) !== at)).toEqual([])
  })
})
