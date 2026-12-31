import type { SavedGoal } from '@/shared/calculations/energy/goal'
import { assert, describe, expect, it as base } from 'vitest'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { paceNow } from '@/shared/calculations/energy/pace'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { savedGoal } from '@/frontend/features/you/utils/plan/youGoalDraft'
import { type YouGoalPlan, planGoal } from '@/frontend/features/you/utils/plan/youGoalPlan'
import { goalWith } from '@/frontend/utils/energy/energyOwnPace'
import { planFor } from '@/shared/calculations/energy/plan'
import { targetBody } from '@/shared/calculations/energy/targetBody'
import { splitEnergy } from '@/shared/calculations/energy/split'
import { checkInOf, energyOf, goalOf } from '../../../../../plugins/builders/energy'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('cfg', energyConfig())
  .extend('goal', savedGoal({ goal: goalOf() }))
  .extend('facts', {
    sex: 'female',
    calcAs: null,
    birthYear: 1990,
    heightCm: 165,
    lifeStage: 'none',
    trainingDays: 0,
  } as const)
  .extend('body', ({ facts }) => ({ ...facts, age: 36, weightKg: 70 }))
  .extend('halfWay', ({ cfg, goal, body }) => (over: Partial<ReadyEnergy> = {}): ReadyEnergy => {
    const pace = paceNow(goal, body, cfg)
    const plan = planFor(2150, pace, body, cfg)
    const state = energyOf()
    const { current } = state
    const energy = Math.round((1900 + plan.kcal) / 20) * 10
    return energyOf({
      pace,
      body: { ...state.body, trendKg: 70, tissueKg: 74 },
      advice: { ...state.advice, verdict: 'eatLess', energy, because: 'step', held: energy - plan.kcal, plan },
      proposed: { ...current, ...splitEnergy({ energy, current, own: {}, body, kind: 'lose', cfg }) },
      ...over,
    })
  })
  .extend('planOf', ({ cfg, facts }) => (draft: SavedGoal, state: ReadyEnergy): YouGoalPlan => {
    const known = targetBody(facts, state)
    assert(known, 'a fact is missing')
    return planGoal(draft, { body: known, state, cfg, own: {} })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('planGoal, the plan of a goal', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows the number of the check-in for the goal as saved', ({ halfWay, planOf }) => {
    const state = halfWay()
    const plan = planOf(savedGoal(state), state)
    expect(plan.targets).toEqual(state.proposed)
    expect(plan.energy).toBe(state.proposed.energy)
    expect(plan.because).toBe('step')
    expect(plan.targets.energy).toBeGreaterThan(plan.plan.kcal)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('uses the weight people know, not the tissue inside the model', ({ goal, halfWay, planOf }) => {
    const { kgPerWeek, ...plan } = planOf({ ...goal, pctPerWeek: -0.5 }, halfWay()).plan
    expect(plan).toEqual({ kcal: 1675, target: 1680, asked: 1675, limit: null, warnings: [] })
    expect(kgPerWeek).toBeCloseTo(-0.35, 8)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not offer a second step on the day of a check-in', ({ halfWay, planOf }) => {
    const current = { energy: 1900, protein: 110, carbohydrate: 215, fat: 65 }
    const done = halfWay({ last: checkInOf({ date: '2026-12-28', status: 'accepted' }) })
    expect(planOf(savedGoal(done), done).targets).toEqual(current)
    const skipped = halfWay({ last: checkInOf({ date: '2026-12-28', status: 'skipped' }) })
    expect(planOf(savedGoal(skipped), skipped).targets.energy).toBe(skipped.advice.energy)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows the kcal, the kg a week and the day of one plan, and the step that counts from today beside them', ({
    goal,
    halfWay,
    planOf,
  }) => {
    const state = halfWay()
    const plan = planOf({ ...goal, pctPerWeek: -0.75, targetKg: 59 }, state)
    expect(plan.planned.energy).toBe(1510)
    expect(plan.plan.kgPerWeek).toBeCloseTo(-0.48, 2)
    expect(plan.plan).toMatchObject({ limit: 'share', warnings: [] })
    expect(plan.because).toBe('step')
    expect(plan.energy).toBe(1700)
    expect(plan.date && plan.date > '2027-06-08').toBe(true)
    expect(plan.stop).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the day of a saved goal from the engine', ({ goal, halfWay, planOf }) => {
    const forecast = { date: '2027-05-01', stop: null, days: [], asNow: null }
    expect(planOf(goal, halfWay({ forecast })).date).toBe('2027-05-01')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives a pace that was chosen now in full, and the same one typed by hand the same day', ({ halfWay, planOf }) => {
    const state = halfWay()
    const chosen = goalWith('normal', { kind: 'lose', targetKg: 61 }, 70, 'metric')
    const plan = planOf(chosen, state)
    expect(plan.planned.energy).toBe(1680)
    expect(plan.energy).toBe(1680)
    expect(plan.date).toBe('2027-06-27')
    const typed = planOf({ ...chosen, pace: 'custom' }, state)
    expect(typed).toEqual(plan)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('targetBody, the plan of a goal', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has no body to plan for while a fact is missing', ({ facts, halfWay }) => {
    expect(targetBody({ ...facts, heightCm: null }, halfWay())).toBeNull()
  })
})
