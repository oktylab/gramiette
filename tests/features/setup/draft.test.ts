import { describe, expect } from 'vitest'
import { blockOf, bodyProblem, type Draft, goalOf, goalProblem, resultOf } from '@/features/setup/draft'
import { wayOf, withPace } from '@/features/setup/draftPace'
import type { Pace } from '@/domain/goals'
import type { PaceWay } from '@/components/goal/paceWay'
import { NEW_USER, setupDraft } from '../../plugins/builders/setupDrafts'
import { it as base } from '../../plugins/it/setupDay'

/** `wayAt(answers, pace)`: where a pace leads */
const it = base.extend('wayAt', () => (answers: Draft, pace: Pace): PaceWay | null => {
  const result = resultOf({ ...answers, pace }, NEW_USER)
  return result && wayOf(result, '2026-12-28')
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
    // 12 years old
    expect(bodyProblem(setupDraft({ birthYear: 2014 }))).toEqual({ field: 'birthYear', empty: false })
    expect(bodyProblem(setupDraft())).toBeNull()
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('blockOf, the setup', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not offer losing weight under 18, or to somebody already light', () => {
    expect(blockOf(setupDraft(), NEW_USER)).toBeNull()
    // 16 years old
    expect(blockOf(setupDraft({ birthYear: 2010 }), NEW_USER)).toBe('minor')
    expect(blockOf(setupDraft({ weightKg: 55 }), NEW_USER)).toBe('underweight')
    expect(blockOf(setupDraft({ sex: 'female' }), { ...NEW_USER, lifeStage: 'pregnant1' })).toBe('pregnant')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('resultOf, the setup', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('ends with a target: less to lose, faster is less, and nothing before all is answered', () => {
    const kcal = (over: Partial<Draft>): number => resultOf(setupDraft(over), NEW_USER)?.targets.energy ?? Number.NaN
    expect(kcal({ goal: 'lose' })).toBeLessThan(kcal({ goal: 'maintain' }))
    expect(kcal({ goal: 'gain' })).toBeGreaterThan(kcal({ goal: 'maintain' }))
    expect(kcal({ pace: 'fast' })).toBeLessThan(kcal({ pace: 'easy' }))
    expect(goalOf(setupDraft({ goal: 'maintain' }))?.pctPerWeek).toBe(0)
    expect(resultOf(setupDraft({ goal: null }), NEW_USER)).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('locks no pace: one that goes past a limit says so', ({ wayAt }) => {
    // 45 kg, 1.55 m, 60 years: 958 kcal at rest, 1494 a day. 6110 kcal in a kg: 0.22 kg a week is 253 less, 0.34 is 391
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
    // 85 kg now: less than 0.5 kg away is where one is already
    expect(goalProblem(setupDraft({ targetKg: 84.5 }))).toBeNull()
    for (const targetKg of [84.6, 90, 20])
      expect(goalProblem(setupDraft({ targetKg }))).toMatchObject({ field: 'targetKg' })
    expect(goalProblem(setupDraft({ goal: 'gain', targetKg: 90 }))).toBeNull()
    expect(goalProblem(setupDraft({ goal: 'gain', targetKg: 76 }))).not.toBeNull()
    // these two do not ask for one
    expect(goalProblem(setupDraft({ goal: 'maintain', targetKg: 90 }))).toBeNull()
    expect(goalProblem(setupDraft({ goal: 'recomp', targetKg: 90 }))).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is not one that counts as underweight', () => {
    // 18.5 at 1.78 m is 58.6 kg
    expect(goalProblem(setupDraft({ targetKg: 58.5 }))).toMatchObject({ field: 'targetKg' })
    expect(goalProblem(setupDraft({ targetKg: 58.7 }))).toBeNull()
    // somebody lighter may gain towards less than that
    expect(goalProblem(setupDraft({ goal: 'gain', weightKg: 52, targetKg: 56 }))).toBeNull()
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('goalOf, the goal weight', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is saved with the pace, in kg a week', () => {
    // half a percent of 85 kg is 0.425
    const own = { kgPerWeek: -0.42, reachOn: null, kcalPerDay: null }
    const goal = { kind: 'lose', pace: 'normal', pctPerWeek: -0.5, ...own, taper: true }
    expect(goalOf(setupDraft({ targetKg: 76 }))).toEqual({ ...goal, targetKg: 76 })
    expect(goalOf(setupDraft())).toEqual({ ...goal, targetKg: null })
    // 187.4 lb: 0.937 lb, shown as 0.94
    const inPounds = goalOf(setupDraft({ unitSystem: 'imperial' }))
    expect(inPounds?.kgPerWeek).toBeCloseTo(-0.94 * 0.45359237, 8)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives every pace the day it says: the kg that are left over the kg a week', ({ wayAt }) => {
    const answers = setupDraft({ targetKg: 76 })
    const weeks = (pace: Pace): number =>
      (Date.parse(wayAt(answers, pace)?.date ?? '') - Date.parse('2026-12-28')) / 7 / 864e5
    // 9 kg at 0.21, 0.42 and 0.64 kg a week
    expect(weeks('easy')).toBeCloseTo(9 / 0.21, 0)
    expect(weeks('normal')).toBeCloseTo(9 / 0.42, 0)
    expect(weeks('fast')).toBeCloseTo(9 / 0.64, 0)
    expect(wayAt(setupDraft(), 'fast')?.date).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each([
    // 85 kg: a quarter, a half and three quarters of a percent, with the two digits of the field
    ['metric', { easy: -0.21, normal: -0.42, fast: -0.64 }],
    // 187.39 lb: 0.47, 0.94 and 1.41 lb of 0.45359237 kg
    ['imperial', { easy: -0.2131884139, normal: -0.4263768278, fast: -0.6395652417 }],
  ] as const)('makes no difference between a preset and the same number typed, %s', (unitSystem, kgPerWeek) => {
    const answers = setupDraft({ targetKg: 76, unitSystem })
    for (const pace of ['easy', 'normal', 'fast'] as const) {
      const chosen = { ...answers, pace }
      const custom = { ...chosen, ...withPace(chosen, 'custom', 0) }
      expect([goalOf(chosen)?.pace, goalOf(custom)?.pace]).toEqual([pace, 'custom'])
      expect(goalOf(chosen)?.kgPerWeek).toBeCloseTo(kgPerWeek[pace], 8)
      expect(goalOf(custom)?.kgPerWeek).toBeCloseTo(kgPerWeek[pace], 8)
      const [one, other] = [resultOf(chosen, NEW_USER), resultOf(custom, NEW_USER)]
      expect(other?.targets).toEqual(one?.targets)
      expect(other?.forecast).toEqual(one?.forecast)
    }
  })
})
