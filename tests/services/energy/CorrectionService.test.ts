import { assert, describe, expect } from 'vitest'
import { breaks } from '@/contracts/breaks'
import { goals } from '@/contracts/goals'
import { profile, type ProfileInput, type TargetCorrection } from '@/contracts/profile'
import { targets } from '@/contracts/targets'
import { addDays } from '@/domain/days'
import { NO_OWN_PACE } from '@/domain/goals'
import type { MacroTargets, TargetSource } from '@/domain/targets'
import { goalWith, paceTowards } from '@/rules/energy/ownPace'
import { energyToday, heavyWorker, TODAY } from '../../plugins/builders/pastWeeks'
import { it as base } from '../../plugins/it'

/**
 * `query`: today; `save(set, source)`: targets from today on; `correct(facts)`: what becomes of the target;
 * `undo(facts, target)`: puts both back
 */
const it = base
  .extend('query', { date: TODAY })
  .extend(
    'save',
    ({ app }) =>
      (set: MacroTargets, source?: TargetSource) =>
        app.ask(targets.save, { body: { effectiveFrom: TODAY, targets: set, source } }),
  )
  .extend('correct', ({ app, query }) => async (facts: ProfileInput) => {
    const { target } = await app.ask(profile.correct, { query, body: facts })
    return target
  })
  .extend('undo', ({ app }) => async (facts: ProfileInput, target: TargetCorrection) => {
    await app.ask(profile.change, { body: facts })
    for (const body of target.from) await app.ask(targets.save, { body })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('correct, a target that follows', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the target along in full, and brings both back', async ({ app, correct, undo }) => {
    const before = await heavyWorker(app)
    // 3762 - 636 = 3126, and 2970 - 636 = 2334
    expect(before.current?.energy).toBe(3130)
    const target = await correct({ everyday: 'sitting' })
    expect(target).toMatchObject({ isOwn: false, to: [{ targets: { energy: 2330 } }] })
    const after = await energyToday(app)
    expect(after).toMatchObject({ burn: { kcal: 2970 }, current: { energy: 2330 } })
    expect(after.advice).toMatchObject({ energy: 2330, because: 'plan', plan: { target: 2330 } })
    // 14 g of fibre for each 1000 kcal
    expect(after.current?.fibre).toBe(33)

    assert(target, 'nothing to correct')
    await undo({ everyday: 'heavy' }, target)
    const again = await energyToday(app)
    expect(again.current).toEqual(before.current)
    expect(again.burn.kcal).toBe(3762)
    // it is still a target of the app
    expect(await correct({ everyday: 'sitting' })).toMatchObject({ isOwn: false })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    { fact: { heightCm: 170 } },
    { fact: { birthYear: Number(TODAY.slice(0, 4)) - 45 } },
    { fact: { trainingDays: 4 } },
    { fact: { activityFactor: 1.4 } },
    { fact: { measuredRestingKcal: 1700 } },
    { fact: { sex: 'female' as const } },
  ])('follows $fact to the plan', async ({ fact }, { app, correct }) => {
    const before = await heavyWorker(app)
    await correct(fact)
    const { current, advice } = await energyToday(app)
    expect(current?.energy).not.toBe(before.current?.energy)
    expect(current?.energy).toBe(advice.plan.target)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('follows a rule for protein at the same calories', async ({ app, correct }) => {
    const before = await heavyWorker(app)
    const target = await correct({ settings: { energyModel: { proteinPerKg: 1.2, proteinBasis: 'weight' } } })
    // a quarter of what is over a BMI of 25 counts: 84.6 + 2.6 = 87.2 kg, x 1.2 = 105; the rest becomes carbohydrate
    expect((await energyToday(app)).current).toMatchObject({ energy: 3130, protein: 105, fat: before.current?.fat })
    expect(target?.to).toHaveLength(1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps kg a week and a day as they were set, and typed calories too', async ({ app, query, save, correct }) => {
    await heavyWorker(app, { pace: 'custom', ...NO_OWN_PACE, kgPerWeek: -1 })
    await correct({ everyday: 'sitting' })
    // 7194 / 7 / 0.76 = 1352 less than 2970
    expect(await energyToday(app)).toMatchObject({ current: { energy: 1620 }, goal: { kgPerWeek: -1 } })

    const normal = goalWith('normal', { kind: 'lose', targetKg: 80 }, 95, 'metric')
    const day = addDays(TODAY, 140)
    await app.ask(goals.save, { query, body: { ...normal, pace: 'custom', ...paceTowards(day, -15, TODAY) } })
    await save((await energyToday(app)).planned, 'plan')
    await correct({ everyday: 'heavy' })
    // 15 kg in 20 weeks are 0.75 a week: 1014 less than 3762
    expect(await energyToday(app)).toMatchObject({
      current: { energy: 2750 },
      goal: { reachOn: day },
      forecast: { date: day },
    })

    await app.ask(goals.save, { query, body: { ...normal, pace: 'custom', ...NO_OWN_PACE, kcalPerDay: 2400 } })
    await save((await energyToday(app)).planned, 'plan')
    const early = (await energyToday(app)).forecast.date
    expect((await correct({ everyday: 'sitting' }))?.to[0]?.targets.energy ?? 2400).toBe(2400)
    const late = await energyToday(app)
    expect(late.current?.energy).toBe(2400)
    expect(early && late.forecast.date && late.forecast.date > early).toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes a maintenance week along, and the target that comes back after it', async ({
    app,
    query,
    correct,
    undo,
  }) => {
    await heavyWorker(app)
    await app.ask(breaks.start, { query, body: { days: 7 } })
    const target = await correct({ everyday: 'sitting' })
    expect(target?.to).toHaveLength(2)
    expect(await energyToday(app)).toMatchObject({ current: { energy: 2970 }, break: { until: addDays(TODAY, 6) } })
    const { base } = await app.ask(targets.get, { query: { date: addDays(TODAY, 7) } })
    expect(base?.energy).toBe(2330)
    assert(target, 'nothing to correct')
    await undo({ everyday: 'heavy' }, target)
    expect(await energyToday(app)).toMatchObject({ current: { energy: 3760 }, break: { until: addDays(TODAY, 6) } })
  })
})
