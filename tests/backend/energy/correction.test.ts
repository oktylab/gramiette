import { assert, describe, expect } from 'vitest'
import { type GoalInput, goals } from '@/shared/schemas/energy/goals'
import { type MacroTargets, targets } from '@/shared/schemas/energy/targets'
import { profile, type ProfileInput, type TargetCorrection } from '@/shared/schemas/profile/profile'
import { addDays } from '@/shared/utils/days'
import { checkIns } from '@/shared/schemas/energy/checkIns'
import type { TargetSource } from '@/shared/enums/energy'
import { energyToday, HEAVY_WORKER, heavyWorker, lived, person } from '../../plugins/builders/pastWeeks'
import { it as base } from '../../plugins/it'
import { TODAY } from '../../plugins/clock'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('query', { date: TODAY })
  .extend('save', ({ app }) => async (set: MacroTargets, source?: TargetSource): Promise<void> => {
    await app.ask(targets.save, { params: { date: TODAY }, body: { targets: set, source } })
  })
  .extend('correct', ({ app, query }) => async (body: ProfileInput): Promise<TargetCorrection | null> => {
    return (await app.ask(profile.correct, { query, body })).target
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a fact that is corrected', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the target of the plan along in full, and Undo brings both back', async ({ app, correct }) => {
    const before = await heavyWorker(app)
    expect(before).toMatchObject({ burn: { kcal: 3762 }, current: { energy: 3130 } })
    const target = await correct({ everyday: 'sitting' })
    expect(target).toMatchObject({ isOwn: false, to: { targets: { energy: 2330 } } })
    expect(await energyToday(app)).toMatchObject({
      burn: { kcal: 2970 },
      current: { energy: 2330, fibre: 33 },
      advice: { energy: 2330, because: 'plan', plan: { target: 2330 } },
    })

    assert(target, 'nothing to correct')
    await app.ask(profile.change, { body: { everyday: 'heavy' } })
    await app.ask(targets.save, { params: { date: target.effectiveFrom }, body: target.from })
    expect(await energyToday(app)).toMatchObject({ burn: { kcal: 3762 }, current: before.current })
    expect(await correct({ everyday: 'sitting' }), 'and follows again').toMatchObject({ isOwn: false })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('moves the target to the plan, whichever fact it was', async ({ app, correct }) => {
    let { current } = await heavyWorker(app)
    const facts = [
      { heightCm: 170 },
      { birthYear: Number(TODAY.slice(0, 4)) - 45 },
      { trainingDays: 4 },
      { activityFactor: 1.4 },
      { measuredRestingKcal: 1700 },
      { activityFactor: null, everyday: 'lying' },
      { measuredRestingKcal: null, sex: 'female' },
    ] as const
    for (const fact of facts) {
      await correct(fact)
      const now = await energyToday(app)
      expect.soft(now.current?.energy, JSON.stringify(fact)).not.toBe(current?.energy)
      expect.soft(now.current?.energy, JSON.stringify(fact)).toBe(now.advice.plan.target)
      current = now.current
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('moves only the protein when the rule for it changes, and nothing when no fact did', async ({ app, correct }) => {
    const { current } = await heavyWorker(app)
    expect(await correct({ theme: 'dark', settings: { weekStart: 'sunday' } })).toBeNull()
    expect(await correct({ everyday: 'heavy' })).toBeNull()
    expect((await energyToday(app)).current).toEqual(current)
    const rule = { proteinPerKg: 1.2, proteinBasis: 'weight' } as const
    expect(await correct({ settings: { energyModel: rule } })).toMatchObject({ isOwn: false })
    const after = (await energyToday(app)).current
    expect(after).toMatchObject({ energy: 3130, protein: 105, fat: current?.fat })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the kilos a week, the day and the calories that somebody chose', async ({ app, query, save, correct }) => {
    const chooses = async (own: Partial<GoalInput>): Promise<void> => {
      const body = { kind: 'lose', pctPerWeek: -0.5, targetKg: 80, pace: 'custom', ...own } as const
      await app.ask(goals.add, { query, body })
      await save((await energyToday(app)).planned, 'plan')
    }
    await heavyWorker(app)
    await chooses({ kgPerWeek: -1 })
    await correct({ everyday: 'sitting' })
    expect(await energyToday(app)).toMatchObject({ current: { energy: 1620 }, goal: { kgPerWeek: -1 } })

    const day = addDays(TODAY, 140)
    await chooses({ kgPerWeek: -0.75, reachOn: day })
    await correct({ everyday: 'heavy' })
    expect(await energyToday(app)).toMatchObject({
      current: { energy: 2750 },
      goal: { reachOn: day },
      forecast: { date: day },
    })

    await chooses({ kcalPerDay: 2400 })
    const early = (await energyToday(app)).forecast.date ?? ''
    await correct({ everyday: 'sitting' })
    const { current, forecast } = await energyToday(app)
    expect(current?.energy).toBe(2400)
    expect(forecast.date && forecast.date > early, 'the same food takes longer').toBe(true)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a target that stays when a fact is corrected', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is one that was typed: the new number is only offered', async ({ app, save, correct }) => {
    const { current } = await heavyWorker(app)
    const typed = { ...current, energy: 2900 }
    await save(typed)
    const target = await correct({ everyday: 'sitting' })
    expect((await energyToday(app)).current).toEqual(typed)
    expect(target).toMatchObject({ isOwn: true, to: { targets: { energy: 2330 }, source: 'plan' } })
    assert(target, 'nothing to offer')
    await app.ask(targets.save, { params: { date: target.effectiveFrom }, body: target.to })
    expect((await energyToday(app)).current).toMatchObject({ energy: 2330 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is told from one of the app by its number, where nobody wrote down who set it', async ({
    app,
    save,
    correct,
  }) => {
    await heavyWorker(app, {}, 'manual')
    expect(await correct({ everyday: 'sitting' }), 'the number of the plan').toMatchObject({ isOwn: false })
    await save({ energy: 2500, protein: 140, carbohydrate: 320, fat: 70 })
    expect(await correct({ everyday: 'heavy' }), 'any other number').toMatchObject({ isOwn: true })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is one the diary has shown, or a check-in brought', async ({ app, query, save, correct }) => {
    await lived(await person(HEAVY_WORKER), { days: 90, burn: 2900, deficit: 0 })
    await save((await energyToday(app)).planned, 'plan')
    const { current } = await energyToday(app)
    expect(await correct({ everyday: 'sitting' }), 'the burn is known by now').toBeNull()
    expect((await energyToday(app)).current).toEqual(current)

    const body = { kind: 'lose', pctPerWeek: -0.5, startedOn: addDays(TODAY, -59) } as const
    await app.ask(goals.add, { query, body })
    await app.ask(checkIns.add, { query, body: { action: 'accept' } })
    const { current: accepted } = await energyToday(app)
    assert(accepted, 'nothing accepted')
    await save(accepted)
    const { history } = await app.ask(targets.get, { params: query })
    expect(history.at(-1)?.source, 'saved again without a change').toBe('checkin')
  })
})
