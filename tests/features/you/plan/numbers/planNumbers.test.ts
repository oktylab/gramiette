import { describe, expect, it as base } from 'vitest'
import { energyConfig } from '@/config/settings/energy'
import { NO_OWN_PACE } from '@/domain/goals'
import type { MacroTargets, OwnTargets } from '@/domain/targets'
import { savedGoal } from '@/features/you/plan/goal/goalDraft'
import { planGoal, type PlanNow } from '@/features/you/plan/goal/goalPlan'
import { automaticOf, numbersOf, typedIn, withoutKcal } from '@/features/you/plan/numbers/planNumbers'
import { energyOf, goalOf } from '../../../../plugins/builders/energy'

/**
 * `targets`, `goal`: those of today; `typed`: the goal with calories typed by hand; `nowWith(own, over)`: what a plan is
 * made from with these numbers typed; `numbers(own, was)`: the numbers of that plan, with `was` typed before
 */
const it = base
  .extend('targets', { energy: 1900, protein: 110, carbohydrate: 215, fat: 65 })
  .extend('goal', savedGoal(energyOf()))
  .extend('typed', ({ goal }) => ({ ...goal, pace: 'custom', ...NO_OWN_PACE, kcalPerDay: 1750 }) as const)
  .extend('nowWith', () => (own: OwnTargets, over: Partial<PlanNow> = {}): PlanNow => {
    const body = { sex: 'female', age: 36, heightCm: 165, weightKg: 70, trainingDays: 0 } as const
    return { body, state: energyOf(), cfg: energyConfig(), own, ...over }
  })
  .extend(
    'numbers',
    ({ goal, nowWith }) =>
      (own: OwnTargets, was: OwnTargets = {}): MacroTargets =>
        numbersOf(planGoal(goal, nowWith(own)), nowWith(own), was, goal.kind),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('numbersOf, the daily numbers of the plan', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are those of today for somebody who changed nothing', ({ targets, numbers }) => {
    expect(numbers({})).toEqual(targets)
    expect(numbers({ protein: 150 }, { protein: 150 })).toEqual(targets)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keep what was typed, and the carbohydrate takes what is left', ({ numbers }) => {
    const typed = numbers({ protein: 150 })
    expect(typed).toMatchObject({ energy: 1900, protein: 150 })
    // 1900 = 4 x 150 + 9 x fat + 4 x carbohydrate, in steps of 5 g
    const { carbohydrate = 0, fat = 0 } = typed
    expect(Math.abs(600 + 9 * fat + 4 * carbohydrate - 1900)).toBeLessThanOrEqual(10)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leave the difference to the fat where the carbohydrate was typed', ({ numbers }) => {
    // 1900 - 4 x 110 - 4 x 100 = 1060 kcal, and 118 g are 120 in steps of five
    expect(numbers({ protein: 110, carbohydrate: 100 })).toMatchObject({ protein: 110, carbohydrate: 100, fat: 120 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('bring one back to what the rules give', ({ targets, goal, nowWith, numbers }) => {
    // 36 % fat leaves 44.8 kg lean, and 2 g for each is 89.6, in steps of five
    expect(automaticOf('protein', 1900, nowWith({ protein: 150 }), 'lose')).toBe(90)
    expect(numbers({}, { protein: 150 }).protein).toBe(90)
    const drinks = energyOf({
      current: { ...targets, water: 3000 },
      ruled: { ...energyOf().ruled, targets: { water: 2100 } },
    })
    const now = nowWith({}, { state: drinks })
    expect(numbersOf(planGoal(goal, now), now, { water: 3000 }, 'lose').water).toBe(2100)
    // one that nobody ever typed stays as it is
    expect(numbersOf(planGoal(goal, now), now, {}, 'lose').water).toBe(3000)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('typedIn, what counts as typed', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is what was kept, and in an older target typed by hand what the rules do not give', ({ targets }) => {
    const older = { state: energyOf({ current: { ...targets, protein: 140 } }), own: {} }
    expect(typedIn(older, true)).toEqual({ protein: 140 })
    expect(typedIn(older, false)).toEqual({})
    // the others then moved around it
    expect(typedIn({ ...older, own: { fat: 80 } }, true)).toEqual({ fat: 80 })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('planGoal and withoutKcal, calories that were typed', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are the plan, to the kcal', ({ typed, nowWith }) => {
    expect(planGoal(typed, nowWith({})).energy).toBe(1750)
    const hold = savedGoal({ goal: goalOf({ kind: 'maintain', pctPerWeek: 0, targetKg: null }) })
    expect(planGoal({ ...hold, pace: 'custom', kcalPerDay: 2300 }, nowWith({})).energy).toBe(2300)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('go again: to the normal pace, or to what holds the weight', ({ goal, typed, nowWith }) => {
    expect(withoutKcal(typed, 70, 'metric')).toMatchObject({ pace: 'normal', targetKg: 60, kind: 'lose' })
    const hold = { ...typed, kind: 'maintain', targetKg: null, pctPerWeek: 0 } as const
    expect(planGoal(withoutKcal(hold, 70, 'metric'), nowWith({}), true).energy).toBe(2150)
    expect(withoutKcal(goal, 70, 'metric')).toBe(goal)
  })
})
