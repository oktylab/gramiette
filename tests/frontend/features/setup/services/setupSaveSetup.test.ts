import { NO_OWN_PACE } from '@/shared/config/energy/pace'
import { assert, describe, expect } from 'vitest'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { energy, ReadyEnergy } from '@/shared/schemas/energy/energy'
import { goals } from '@/shared/schemas/energy/goals'
import { profile } from '@/shared/schemas/profile/profile'
import type { SetupDraft } from '@/frontend/features/setup/schemas/setupDraft'
import { goalOf, resultOf } from '@/frontend/features/setup/utils/setupResult'
import { forecastEnd, paceWay } from '@/frontend/utils/energy/energyPaceWay'
import { setupSaveSetup } from '@/frontend/features/setup/services/setupSaveSetup'
import { savedGoal } from '@/frontend/features/you/utils/plan/youGoalDraft'
import { planGoal } from '@/frontend/features/you/utils/plan/youGoalPlan'
import { targetBody } from '@/shared/calculations/energy/targetBody'
import { lived, person } from '../../../../plugins/builders/pastWeeks'
import { NEW_USER, setupDraft } from '../../../../plugins/builders/setupDrafts'
import { TODAY } from '../../../../plugins/clock'
import { it as base } from '../../../../plugins/it'
import { pageOnEngine } from '../../../../plugins/pageOnEngine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
      (draft: SetupDraft): Promise<void> =>
        setupSaveSetup({
          draft,
          hasNewWeight: true,
          goal: goalOf(draft, TODAY),
          result: resultOf(draft, NEW_USER, TODAY),
        }),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('saveSetup', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives a new person the goal weight, and the day the setup had shown', async ({ app, answers, save }) => {
    await save(answers)
    const { current } = await app.ask(goals.list, {})
    expect(current).toMatchObject({ kind: 'lose', pace: 'normal', kgPerWeek: -0.42, targetKg: 78 })
    const result = resultOf(answers, NEW_USER, TODAY)
    const shown = result && paceWay(result.targets.energy, result.plan, forecastEnd(result.forecast, TODAY))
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
    const stored = goalOf(answers, TODAY)
    await save({ ...answers, stored })
    expect((await app.ask(goals.list, {})).current?.targetKg).toBe(78)
    await save({ ...answers, stored, targetKg: null })
    expect((await app.ask(goals.list, {})).current?.targetKg).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the goal as the engine answers it, when the setup is run again', async ({ app, answers, save }) => {
    const hold: SetupDraft = { ...answers, goal: 'maintain', targetKg: null }
    await save(hold)
    const { current: stored } = await app.ask(goals.list, {})
    await save({ ...hold, stored })
    expect((await app.ask(goals.list, {})).current).toMatchObject({ kind: 'maintain', targetKg: null })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([1750, 2400])(
    'gives the calories of the plan when only the activity changes and %i were burnt',
    async (burn, { app, answers }) => {
      await lived(await person(), { days: 35, burn, deficit: 300 })
      const before = ReadyEnergy.parse(await app.ask(energy.get, { query: { date: TODAY } }))
      const own = { ...NO_OWN_PACE, kgPerWeek: -0.4 }
      const again: SetupDraft = {
        ...answers,
        weightKg: before.body.trendKg,
        targetKg: 70,
        pace: 'custom',
        own,
        typed: own,
      }
      const draft: SetupDraft = { ...again, everyday: 'active' }
      const result = resultOf(draft, NEW_USER, TODAY, { burn: before.burn, answers: again })
      await app.ask(profile.change, { body: { everyday: 'active' } })
      await setupSaveSetup({ draft, hasNewWeight: false, goal: goalOf(draft, TODAY), result })
      const { current, advice } = ReadyEnergy.parse(await app.ask(energy.get, { query: { date: TODAY } }))
      expect(current?.energy).toBe(result?.targets.energy)
      expect(Math.abs(advice.plan.target - (current?.energy ?? 0))).toBeLessThanOrEqual(10)
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
      const draft: SetupDraft = { ...answers, ...man, weightKg: 95, goal: 'maintain', targetKg: null }
      const result = resultOf(draft, NEW_USER, TODAY)
      expect(result).toMatchObject({ burn: kcal, burnRange: range })
      const { item: user } = await app.ask(profile.change, { body: man })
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
