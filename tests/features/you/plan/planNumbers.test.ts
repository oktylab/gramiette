import { describe, expect, it } from 'vitest'
import { energyConfig } from '@/config/settings/energy'
import { NO_OWN_PACE } from '@/domain/goals'
import type { MacroTargets, OwnTargets } from '@/domain/targets'
import { savedGoal } from '@/features/you/plan/goalDraft'
import { planGoal, type PlanNow } from '@/features/you/plan/goalPlan'
import { automaticOf, numbersOf, typedIn, withoutKcal } from '@/features/you/plan/planNumbers'
import { energyOf, goalOf } from '../../../builders/energy'

const TARGETS = { energy: 1900, protein: 110, carbohydrate: 215, fat: 65 }
const state = energyOf()
const goal = savedGoal(state)
const body = { sex: 'female', age: 36, heightCm: 165, weightKg: 70, trainingDays: 0 } as const
const nowWith = (own: OwnTargets, over: Partial<PlanNow> = {}): PlanNow => ({
  body,
  state,
  cfg: energyConfig(),
  own,
  ...over,
})
const numbers = (own: OwnTargets, was: OwnTargets = {}): MacroTargets =>
  numbersOf(planGoal(goal, nowWith(own)), nowWith(own), was, goal.kind)

describe('the daily numbers of the plan', () => {
  it('are those of today for somebody who changed nothing', () => {
    expect(numbers({})).toEqual(TARGETS)
    expect(numbers({ protein: 150 }, { protein: 150 })).toEqual(TARGETS)
  })

  it('keep what was typed, and the carbohydrate takes what is left', () => {
    const typed = numbers({ protein: 150 })
    expect(typed).toMatchObject({ energy: 1900, protein: 150 })
    // 1900 = 4 x 150 + 9 x fat + 4 x carbohydrate, in steps of 5 g
    const { carbohydrate = 0, fat = 0 } = typed
    expect(Math.abs(600 + 9 * fat + 4 * carbohydrate - 1900)).toBeLessThanOrEqual(10)
  })

  it('leave the difference to the fat where the carbohydrate was typed', () => {
    // 1900 - 4 x 110 - 4 x 100 = 1060 kcal, and 118 g are 120 in steps of five
    expect(numbers({ protein: 110, carbohydrate: 100 })).toMatchObject({ protein: 110, carbohydrate: 100, fat: 120 })
  })

  it('bring one back to what the rules give', () => {
    const ruled = automaticOf('protein', 1900, nowWith({ protein: 150 }), 'lose')
    expect(numbers({}, { protein: 150 }).protein).toBe(ruled)
    const drinks = energyOf({
      current: { ...TARGETS, water: 3000 },
      ruled: { ...state.ruled, targets: { water: 2100 } },
    })
    const now = nowWith({}, { state: drinks })
    expect(numbersOf(planGoal(goal, now), now, { water: 3000 }, 'lose').water).toBe(2100)
    // one that nobody ever typed stays as it is
    expect(numbersOf(planGoal(goal, now), now, {}, 'lose').water).toBe(3000)
  })
})

describe('what counts as typed', () => {
  it('is what was kept, and in an older target typed by hand what the rules do not give', () => {
    const older = { state: energyOf({ current: { ...TARGETS, protein: 140 } }), own: {} }
    expect(typedIn(older, true)).toEqual({ protein: 140 })
    expect(typedIn(older, false)).toEqual({})
    // the others then moved around it
    expect(typedIn({ ...older, own: { fat: 80 } }, true)).toEqual({ fat: 80 })
  })
})

describe('calories that were typed', () => {
  const typed = { ...goal, pace: 'custom', ...NO_OWN_PACE, kcalPerDay: 1750 } as const

  it('are the plan, to the kcal', () => {
    expect(planGoal(typed, nowWith({})).energy).toBe(1750)
    const hold = savedGoal({ goal: goalOf({ kind: 'maintain', pctPerWeek: 0, targetKg: null }) })
    expect(planGoal({ ...hold, pace: 'custom', kcalPerDay: 2300 }, nowWith({})).energy).toBe(2300)
  })

  it('go again: to the normal pace, or to what holds the weight', () => {
    expect(withoutKcal(typed, 70, 'metric')).toMatchObject({ pace: 'normal', targetKg: 60, kind: 'lose' })
    const hold = { ...typed, kind: 'maintain', targetKg: null, pctPerWeek: 0 } as const
    expect(planGoal(withoutKcal(hold, 70, 'metric'), nowWith({}), true).energy).toBe(2150)
    expect(withoutKcal(goal, 70, 'metric')).toBe(goal)
  })
})
