import { assert, describe, expect, it as base } from 'vitest'
import { energyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import { type GoalDraft, savedGoal } from '@/features/you/plan/goal/goalDraft'
import { type GoalPlan, planGoal } from '@/features/you/plan/goal/goalPlan'
import { targetBody } from '@/rules/energy/targetBody'
import { paceNow } from '@/rules/energy/goal'
import { planFor } from '@/rules/energy/plan'
import { goalWith } from '@/rules/energy/ownPace'
import { splitEnergy } from '@/rules/energy/split'
import { checkInOf, energyOf, goalOf } from '../../../../plugins/builders/energy'

/**
 * `facts`, `body`, `goal`: a woman of 70 kg who wants to lose; `cfg`: the settings nobody changed;
 * `halfWay(over)`: her energy after a check-in that goes only part of the way; `planOf(draft, state)`: a goal for her
 */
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
      // tissue differs from the weight people know: it must not be used
      body: { ...state.body, trendKg: 70, tissueKg: 74 },
      advice: { ...state.advice, verdict: 'eatLess', energy, because: 'step', held: energy - plan.kcal, plan },
      proposed: { ...current, ...splitEnergy({ energy, current, own: {}, body, kind: 'lose', cfg }) },
      ...over,
    })
  })
  .extend('planOf', ({ cfg, facts }) => (draft: GoalDraft, state: ReadyEnergy): GoalPlan => {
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
    // half a percent of 70 kg is 0.35 kg a week. 36 % fat is 25.2 kg: (9441 x 25.2 + 1816 x 10.4) / 35.6 = 7213 kcal in a
    // kg, so 0.35 x 7213 / 7 / 0.76 = 475 less than 2150
    const { kgPerWeek, ...plan } = planOf({ ...goal, pctPerWeek: -0.5 }, halfWay()).plan
    expect(plan).toEqual({ kcal: 1675, target: 1680, asked: 1675, limit: null, warnings: [] })
    expect(kgPerWeek).toBeCloseTo(-0.35, 8)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not offer a second step on the day of a check-in, nor one in a maintenance week', ({ halfWay, planOf }) => {
    const current = { energy: 1900, protein: 110, carbohydrate: 215, fat: 65 }
    const done = halfWay({ last: checkInOf({ date: '2026-12-28', status: 'accepted' }) })
    const paused = halfWay({ break: { from: '2026-12-27', until: '2027-01-02' } })
    for (const state of [done, paused]) expect(planOf(savedGoal(state), state).targets).toEqual(current)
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
    // 0.75 % of 70 kg is 0.525 kg a week. 36 % fat is 25.2 kg: 7213 kcal in a kg, so 0.525 x 7213 / 7 / 0.76 = 712 less.
    // At most 30 % of 2150 may go: 645, which leaves 1505 kcal and 0.48 kg a week
    const state = halfWay()
    const plan = planOf({ ...goal, pctPerWeek: -0.75, targetKg: 59 }, state)
    expect(plan.planned.energy).toBe(1510)
    expect(plan.plan.kgPerWeek).toBeCloseTo(-0.48, 2)
    expect(plan.plan).toMatchObject({ limit: 'share', warnings: [] })
    // half of the way from 1900 is still held back
    expect(plan.because).toBe('step')
    expect(plan.energy).toBe(1700)
    // 11 kg at 0.48 a week would take 23 weeks, and the pace falls with the weight and before the goal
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
    // 0.35 kg a week: 0.35 x 7213 / 7 / 0.76 = 475 under 2150. 9 kg take 180 days, and one more
    // because the burn falls a little between two check-ins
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
