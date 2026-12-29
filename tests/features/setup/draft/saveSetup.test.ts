import { assert, describe, expect } from 'vitest'
import { energyConfig } from '@/config/settings/energy'
import { energy, ReadyEnergy } from '@/contracts/energy'
import { goals } from '@/contracts/goals'
import { profile } from '@/contracts/profile'
import { NO_OWN_PACE } from '@/domain/goals'
import { type Draft, goalOf, resultOf } from '@/features/setup/draft/draft'
import { wayOf } from '@/features/setup/draft/draftPace'
import { saveSetup } from '@/features/setup/draft/saveSetup'
import { savedGoal } from '@/features/you/plan/goal/goalDraft'
import { planGoal } from '@/features/you/plan/goal/goalPlan'
import { targetBody } from '@/rules/energy/targetBody'
import { person, lived } from '../../../plugins/builders/pastWeeks'
import { NEW_USER, setupDraft } from '../../../plugins/builders/setupDrafts'
import { it as base } from '../../../plugins/it'
import { pageOnEngine } from '../../../plugins/pageOnEngine'
import { TODAY } from '../../../plugins/clock'

/**
 * `app`: the engine the page asks, with the sitting man of `person` in it; `answers`: what he says in the setup;
 * `save(draft)`: the setup, saved with a new weight
 */
const it = base
  .extend('app', async ({ app }) => {
    pageOnEngine()
    await person()
    return app
  })
  .extend('answers', () => {
    const birthYear = Number(TODAY.slice(0, 4)) - 30
    return setupDraft({ birthYear, heightCm: 180, everyday: 'sitting', trainingDays: 0, targetKg: 78 })
  })
  .extend(
    'save',
    () =>
      (draft: Draft): Promise<void> =>
        saveSetup({ draft, hasNewWeight: true, goal: goalOf(draft, TODAY), result: resultOf(draft, NEW_USER) }),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('saveSetup', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives a new person the goal weight, and the day the setup had shown', async ({ app, answers, save }) => {
    await save(answers)
    const { current } = await app.ask(goals.list, {})
    // half a percent of 85 kg, with the two digits of the field
    expect(current).toMatchObject({ kind: 'lose', pace: 'normal', kgPerWeek: -0.42, targetKg: 78 })
    const result = resultOf(answers, NEW_USER)
    const shown = result && wayOf(result, TODAY)
    const state = ReadyEnergy.parse(await app.ask(energy.get, { query: { date: TODAY } }))
    expect(state.current?.energy).toBe(shown?.kcal)
    expect(state.forecast.date).toBe(shown?.date)
    expect(shown?.date).not.toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves the stored goal weight alone, and takes it out only when it was emptied', async ({
    app,
    answers,
    save,
  }) => {
    await save(answers)
    const stored = goalOf(answers)
    await save({ ...answers, stored })
    expect((await app.ask(goals.list, {})).current?.targetKg).toBe(78)
    await save({ ...answers, stored, targetKg: null })
    expect((await app.ask(goals.list, {})).current?.targetKg).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the goal as the engine answers it, when the setup is run again', async ({ app, answers, save }) => {
    const hold: Draft = { ...answers, goal: 'maintain', targetKg: null }
    await save(hold)
    const { current: stored } = await app.ask(goals.list, {})
    await save({ ...hold, stored })
    expect((await app.ask(goals.list, {})).current).toMatchObject({ kind: 'maintain', targetKg: null })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // the first guess of 2670 is far off for the first of them, and near for the second
  it.for([1750, 2400])(
    'gives the calories of the plan when only the activity changes and %i were burnt',
    async (burn, { app, answers }) => {
      await lived(await person(), { days: 35, burn, deficit: 300 })
      const before = ReadyEnergy.parse(await app.ask(energy.get, { query: { date: TODAY } }))
      const own = { ...NO_OWN_PACE, kgPerWeek: -0.4 }
      const again: Draft = { ...answers, weightKg: before.body.trendKg, targetKg: 70, pace: 'custom', own, typed: own }
      const draft: Draft = { ...again, everyday: 'active' }
      const result = resultOf(draft, NEW_USER, { burn: before.burn, answers: again })
      await app.ask(profile.change, { body: { everyday: 'active' } })
      await saveSetup({ draft, hasNewWeight: false, goal: goalOf(draft, TODAY), result })
      const { current, advice } = ReadyEnergy.parse(await app.ask(energy.get, { query: { date: TODAY } }))
      expect(current?.energy).toBe(result?.targets.energy)
      // to the nearest ten on both sides
      expect(Math.abs(advice.plan.target - (current?.energy ?? 0))).toBeLessThanOrEqual(10)
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // 950 + 1150 - 125 + 5 = 1980 kcal at rest, x 1.3, x 1.5 and x 1.25; training is in the first two only
  it.for([
    ['in bed', { everyday: 'lying', activityFactor: null }, 2574, [2250, 2900]],
    ['sitting', { everyday: 'sitting', activityFactor: null }, 2970, [2600, 3350]],
    ['with a factor by hand', { everyday: 'sitting', activityFactor: 1.25 }, 2475, [2150, 2800]],
  ] as const)(
    'gives one burn %s: in the setup, on the goal page and in how it adds up',
    async ([, day, kcal, range], { app, answers, save }) => {
      const man = {
        sex: 'male',
        birthYear: Number(TODAY.slice(0, 4)) - 25,
        heightCm: 184,
        trainingDays: 0,
        ...day,
      } as const
      const draft: Draft = { ...answers, ...man, weightKg: 95, goal: 'maintain', targetKg: null }
      const result = resultOf(draft, NEW_USER)
      expect(result).toMatchObject({ burn: kcal, burnRange: range })
      const { user } = await app.ask(profile.change, { body: man })
      await save(draft)
      const state = ReadyEnergy.parse(await app.ask(energy.get, { query: { date: TODAY } }))
      expect(state.burn).toMatchObject({ kcal, guess: kcal, training: 0, maintenance: kcal })
      const body = targetBody(user, state)
      assert(body, 'no body')
      const { planned } = planGoal(savedGoal(state), { body, state, cfg: energyConfig(), own: {} })
      expect(planned.energy).toBe(result?.targets.energy)
    },
  )
})
