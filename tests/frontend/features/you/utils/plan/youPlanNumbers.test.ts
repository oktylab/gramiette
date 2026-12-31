import type { MacroTargets, OwnTargets } from '@/shared/schemas/energy/targets'
import { NO_OWN_PACE } from '@/shared/config/energy/pace'
import { describe, expect, it as base } from 'vitest'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { savedGoal, withoutKcal } from '@/frontend/features/you/utils/plan/youGoalDraft'
import { planGoal, type YouPlanNow } from '@/frontend/features/you/utils/plan/youGoalPlan'
import { automaticOf, typedIn, youPlanNumbers } from '@/frontend/features/you/utils/plan/youPlanNumbers'
import { energyOf, goalOf } from '../../../../../plugins/builders/energy'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('targets', { energy: 1900, protein: 110, carbohydrate: 215, fat: 65 })
  .extend('goal', savedGoal(energyOf()))
  .extend('typed', ({ goal }) => ({ ...goal, pace: 'custom', ...NO_OWN_PACE, kcalPerDay: 1750 }) as const)
  .extend('nowWith', () => (own: OwnTargets, over: Partial<YouPlanNow> = {}): YouPlanNow => {
    const body = { sex: 'female', age: 36, heightCm: 165, weightKg: 70, trainingDays: 0 } as const
    return { body, state: energyOf(), cfg: energyConfig(), own, ...over }
  })
  .extend(
    'numbers',
    ({ goal, nowWith }) =>
      (own: OwnTargets, was: OwnTargets = {}): MacroTargets =>
        youPlanNumbers(planGoal(goal, nowWith(own)), nowWith(own), was, goal.kind),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('youPlanNumbers, the daily numbers of the plan', () => {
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
    const { carbohydrate = 0, fat = 0 } = typed
    expect(Math.abs(600 + 9 * fat + 4 * carbohydrate - 1900)).toBeLessThanOrEqual(10)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('give the water of the rules when an older target holds none', ({ targets, numbers }) => {
    const thirtyMlForEachKg = 2100
    expect(targets).not.toHaveProperty('water')
    expect(numbers({ protein: 150 }).water).toBe(thirtyMlForEachKg)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leave the difference to the fat where the carbohydrate was typed', ({ numbers }) => {
    expect(numbers({ protein: 110, carbohydrate: 100 })).toMatchObject({ protein: 110, carbohydrate: 100, fat: 120 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('bring one back to what the rules give', ({ targets, goal, nowWith, numbers }) => {
    expect(automaticOf('protein', 1900, nowWith({ protein: 150 }), 'lose')).toBe(90)
    expect(numbers({}, { protein: 150 }).protein).toBe(90)
    const drinks = energyOf({
      current: { ...targets, water: 3000 },
      ruled: { ...energyOf().ruled, targets: { water: 2100 } },
    })
    const now = nowWith({}, { state: drinks })
    expect(youPlanNumbers(planGoal(goal, now), now, { water: 3000 }, 'lose').water).toBe(2100)
    expect(youPlanNumbers(planGoal(goal, now), now, {}, 'lose').water).toBe(3000)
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
