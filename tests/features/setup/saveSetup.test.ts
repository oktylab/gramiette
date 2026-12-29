import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APP_SETTINGS } from '@/config/settings/app'
import { energyConfig } from '@/config/settings/energy'
import { energy, ReadyEnergy } from '@/contracts/energy'
import { goals } from '@/contracts/goals'
import { profile } from '@/contracts/profile'
import { NO_OWN_PACE } from '@/domain/goals'
import { answerRequest } from '@/entrypoints/api/router'
import { type Draft, goalOf, resultOf } from '@/features/setup/draft'
import { wayOf } from '@/features/setup/draftPace'
import { saveSetup } from '@/features/setup/saveSetup'
import { savedGoal } from '@/features/you/plan/goalDraft'
import { planGoal } from '@/features/you/plan/goalPlan'
import { targetBody } from '@/rules/energy/targetBody'
import { engine } from '@/page/api/engine'
import { lived, person, TODAY } from '../../builders/pastWeeks'
import { openApp } from '../../support/openApp'

const known = { measuredRestingKcal: null, lifeStage: 'none', settings: APP_SETTINGS.defaults } as const
// the sitting man of `person`
const answers: Draft = {
  sex: 'male',
  calcAs: null,
  birthYear: Number(TODAY.slice(0, 4)) - 30,
  heightCm: 180,
  weightKg: 85,
  everyday: 'sitting',
  trainingDays: 0,
  activityFactor: null,
  goal: 'lose',
  pace: null,
  targetKg: 78,
  stored: null,
  own: null,
  typed: null,
  unitSystem: 'metric',
}

describe('saving the setup', () => {
  const app = openApp()

  beforeEach(async () => {
    vi.spyOn(engine, 'fetch').mockImplementation((path, init) =>
      answerRequest(new Request(`http://localhost${path}`, init)),
    )
    await person()
  })

  const save = (draft: Draft): Promise<void> =>
    saveSetup({ draft, hasNewWeight: true, goal: goalOf(draft, TODAY), result: resultOf(draft, known) })

  it('gives a new person the goal weight, and the day the setup had shown', async () => {
    await save(answers)
    const { current } = await app.ask(goals.list, {})
    // half a percent of 85 kg, with the two digits of the field
    expect(current).toMatchObject({ kind: 'lose', pace: 'normal', kgPerWeek: -0.42, targetKg: 78 })
    const result = resultOf(answers, known)
    const shown = result && wayOf(result, TODAY)
    const state = ReadyEnergy.parse(await app.ask(energy.get, { query: { date: TODAY } }))
    expect(state.current?.energy).toBe(shown?.kcal)
    expect(state.forecast.date).toBe(shown?.date)
    expect(shown?.date).not.toBeNull()
  })

  it('leaves the stored goal weight alone, and takes it out only when it was emptied', async () => {
    await save(answers)
    const stored = goalOf(answers)
    await save({ ...answers, stored })
    expect((await app.ask(goals.list, {})).current?.targetKg).toBe(78)
    await save({ ...answers, stored, targetKg: null })
    expect((await app.ask(goals.list, {})).current?.targetKg).toBeNull()
  })

  it('takes the goal as the engine answers it, when the setup is run again', async () => {
    const hold: Draft = { ...answers, goal: 'maintain', targetKg: null }
    await save(hold)
    const { current: stored } = await app.ask(goals.list, {})
    await save({ ...hold, stored })
    expect((await app.ask(goals.list, {})).current).toMatchObject({ kind: 'maintain', targetKg: null })
  })

  // the first guess of 2670 is far off for the first of them, and near for the second
  it.each([1750, 2400])(
    'gives the calories of the plan when only the activity changes and %i were burnt',
    async (burn) => {
      await lived(await person(), { days: 35, burn, deficit: 300 })
      const before = ReadyEnergy.parse(await app.ask(energy.get, { query: { date: TODAY } }))
      const own = { ...NO_OWN_PACE, kgPerWeek: -0.4 }
      const again: Draft = { ...answers, weightKg: before.body.trendKg, targetKg: 70, pace: 'custom', own, typed: own }
      const draft: Draft = { ...again, everyday: 'active' }
      const result = resultOf(draft, known, { burn: before.burn, answers: again })
      await app.ask(profile.change, { body: { everyday: 'active' } })
      await saveSetup({ draft, hasNewWeight: false, goal: goalOf(draft, TODAY), result })
      const { current, advice } = ReadyEnergy.parse(await app.ask(energy.get, { query: { date: TODAY } }))
      expect(current?.energy).toBe(result?.targets.energy)
      // to the nearest ten on both sides
      expect(Math.abs(advice.plan.target - (current?.energy ?? 0))).toBeLessThanOrEqual(10)
    },
  )

  // 950 + 1150 - 125 + 5 = 1980 kcal at rest, x 1.3, x 1.5 and x 1.25; training is in the first two only
  it.each([
    ['in bed', { everyday: 'lying', activityFactor: null }, 2574, [2250, 2900]],
    ['sitting', { everyday: 'sitting', activityFactor: null }, 2970, [2600, 3350]],
    ['with a factor by hand', { everyday: 'sitting', activityFactor: 1.25 }, 2475, [2150, 2800]],
  ] as const)(
    'gives one burn %s: in the setup, on the goal page and in how it adds up',
    async (_, day, kcal, range) => {
      const man = {
        sex: 'male',
        birthYear: Number(TODAY.slice(0, 4)) - 25,
        heightCm: 184,
        trainingDays: 0,
        ...day,
      } as const
      const draft: Draft = { ...answers, ...man, weightKg: 95, goal: 'maintain', targetKg: null }
      const result = resultOf(draft, known)
      expect(result).toMatchObject({ burn: kcal, burnRange: range })
      const { user } = await app.ask(profile.change, { body: man })
      await save(draft)
      const state = ReadyEnergy.parse(await app.ask(energy.get, { query: { date: TODAY } }))
      expect(state.burn).toMatchObject({ kcal, guess: kcal, training: 0, maintenance: kcal })
      const body = targetBody(user, state)
      if (!body) throw new Error('no body')
      const { planned } = planGoal(savedGoal(state), { body, state, cfg: energyConfig(), own: {} })
      expect(planned.energy).toBe(result?.targets.energy)
    },
  )
})
