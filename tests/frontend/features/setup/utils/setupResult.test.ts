import { describe, expect, it as base } from 'vitest'
import { forecastEnd, type EnergyPaceWay, paceWay } from '@/frontend/utils/energy/energyPaceWay'
import type { Pace } from '@/shared/enums/goals'
import type { SetupDraft } from '@/frontend/features/setup/schemas/setupDraft'
import { bodyProblem, goalProblem } from '@/frontend/features/setup/utils/setupProblem'
import { deficitBlock } from '@/shared/calculations/energy/lowWeight'
import { goalOf, resultOf, setupPerson } from '@/frontend/features/setup/utils/setupResult'
import { draftWithPace } from '@/frontend/features/setup/utils/setupDraft'
import { NEW_USER, setupDraft } from '../../../../plugins/builders/setupDrafts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('wayAt', () => (answers: SetupDraft, pace: Pace): EnergyPaceWay | null => {
  const result = resultOf({ ...answers, pace }, NEW_USER, '2026-12-28')
  return result && paceWay(result.targets.energy, result.plan, forecastEnd(result.forecast, '2026-12-28'))
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('bodyProblem, the setup', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names the first fact that is missing or cannot be', () => {
    expect(bodyProblem(setupDraft({ sex: null, heightCm: null }))).toEqual({ field: 'sex', empty: true })
    expect(bodyProblem(setupDraft({ heightCm: null }))).toEqual({ field: 'heightCm', empty: true })
    expect(bodyProblem(setupDraft({ heightCm: 17 }))).toEqual({ field: 'heightCm', empty: false })
    expect(bodyProblem(setupDraft({ birthYear: 2014 }))).toEqual({ field: 'birthYear', empty: false })
    expect(bodyProblem(setupDraft())).toBeNull()
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('setupPerson, whether they may lose weight', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not offer losing weight under 18, or to somebody already light', () => {
    const blocks = (draft: SetupDraft, known = NEW_USER): string | null => {
      const person = setupPerson(draft, known, '2026-12-28')
      return person && deficitBlock(person)
    }
    expect(blocks(setupDraft())).toBeNull()
    expect(blocks(setupDraft({ birthYear: 2010 }))).toBe('minor')
    expect(blocks(setupDraft({ weightKg: 55 }))).toBe('underweight')
    expect(blocks(setupDraft({ sex: 'female' }), { ...NEW_USER, lifeStage: 'pregnant1' })).toBe('pregnant')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('resultOf, the setup', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('ends with a target: less to lose, faster is less, and nothing before all is answered', () => {
    const kcal = (over: Partial<SetupDraft>): number =>
      resultOf(setupDraft(over), NEW_USER, '2026-12-28')?.targets.energy ?? Number.NaN
    expect(kcal({ goal: 'lose' })).toBeLessThan(kcal({ goal: 'maintain' }))
    expect(kcal({ goal: 'gain' })).toBeGreaterThan(kcal({ goal: 'maintain' }))
    expect(kcal({ pace: 'fast' })).toBeLessThan(kcal({ pace: 'easy' }))
    expect(goalOf(setupDraft({ goal: 'maintain' }), '2026-12-28')?.pctPerWeek).toBe(0)
    expect(resultOf(setupDraft({ goal: null }), NEW_USER, '2026-12-28')).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('locks no pace: one that goes past a limit says so', ({ wayAt }) => {
    const small = setupDraft({ sex: 'female', birthYear: 1966, heightCm: 155, weightKg: 45, everyday: 'sitting' })
    expect(wayAt(small, 'easy')?.warnings).toEqual([])
    expect(wayAt(small, 'normal')).toMatchObject({ kcal: 1240, warnings: [] })
    expect(wayAt(small, 'fast')).toMatchObject({ kcal: 1100, limit: null, warnings: [{ by: 'floor', at: 1200 }] })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('goalProblem, the goal weight', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('may stay empty, and has to lie on the side of the goal', () => {
    expect(goalProblem(setupDraft())).toBeNull()
    expect(goalProblem(setupDraft({ targetKg: 76 }))).toBeNull()
    expect(goalProblem(setupDraft({ targetKg: 84.5 }))).toBeNull()
    for (const targetKg of [84.6, 90, 20])
      expect(goalProblem(setupDraft({ targetKg }))).toMatchObject({ field: 'targetKg' })
    expect(goalProblem(setupDraft({ goal: 'gain', targetKg: 90 }))).toBeNull()
    expect(goalProblem(setupDraft({ goal: 'gain', targetKg: 76 }))).not.toBeNull()
    expect(goalProblem(setupDraft({ goal: 'maintain', targetKg: 90 }))).toBeNull()
    expect(goalProblem(setupDraft({ goal: 'recomp', targetKg: 90 }))).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is not one that counts as underweight', () => {
    expect(goalProblem(setupDraft({ targetKg: 58.5 }))).toMatchObject({ field: 'targetKg' })
    expect(goalProblem(setupDraft({ targetKg: 58.7 }))).toBeNull()
    expect(goalProblem(setupDraft({ goal: 'gain', weightKg: 52, targetKg: 56 }))).toBeNull()
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('goalOf, the goal weight', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is saved with the pace, in kg a week', () => {
    const own = { kgPerWeek: -0.42, reachOn: null, kcalPerDay: null }
    const goal = { kind: 'lose', pace: 'normal', pctPerWeek: -0.5, ...own, taper: true }
    expect(goalOf(setupDraft({ targetKg: 76 }), '2026-12-28')).toEqual({ ...goal, targetKg: 76 })
    expect(goalOf(setupDraft(), '2026-12-28')).toEqual({ ...goal, targetKg: null })
    const inPounds = goalOf(setupDraft({ unitSystem: 'imperial' }), '2026-12-28')
    expect(inPounds?.kgPerWeek).toBeCloseTo(-0.94 * 0.45359237, 8)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives every pace the day it says: the kg that are left over the kg a week', ({ wayAt }) => {
    const answers = setupDraft({ targetKg: 76 })
    const weeks = (pace: Pace): number =>
      (Date.parse(wayAt(answers, pace)?.date ?? '') - Date.parse('2026-12-28')) / 7 / 864e5
    expect(weeks('easy')).toBeCloseTo(9 / 0.21, 0)
    expect(weeks('normal')).toBeCloseTo(9 / 0.42, 0)
    expect(weeks('fast')).toBeCloseTo(9 / 0.64, 0)
    expect(wayAt(setupDraft(), 'fast')?.date).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each([
    ['metric', { easy: -0.21, normal: -0.42, fast: -0.64 }],
    ['imperial', { easy: -0.2131884139, normal: -0.4263768278, fast: -0.6395652417 }],
  ] as const)('makes no difference between a preset and the same number typed, %s', (unitSystem, kgPerWeek) => {
    const answers = setupDraft({ targetKg: 76, unitSystem })
    for (const pace of ['easy', 'normal', 'fast'] as const) {
      const chosen = { ...answers, pace }
      const custom = { ...chosen, ...draftWithPace(chosen, goalOf(chosen, '2026-12-28'), 'custom', 0) }
      expect([goalOf(chosen, '2026-12-28')?.pace, goalOf(custom, '2026-12-28')?.pace]).toEqual([pace, 'custom'])
      expect(goalOf(chosen, '2026-12-28')?.kgPerWeek).toBeCloseTo(kgPerWeek[pace], 8)
      expect(goalOf(custom, '2026-12-28')?.kgPerWeek).toBeCloseTo(kgPerWeek[pace], 8)
      const [one, other] = [resultOf(chosen, NEW_USER, '2026-12-28'), resultOf(custom, NEW_USER, '2026-12-28')]
      expect(other?.targets).toEqual(one?.targets)
      expect(other?.forecast).toEqual(one?.forecast)
    }
  })
})
