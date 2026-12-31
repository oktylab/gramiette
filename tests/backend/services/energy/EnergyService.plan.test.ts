import { describe, expect } from 'vitest'
import { goals } from '@/shared/schemas/energy/goals'
import { targets } from '@/shared/schemas/energy/targets'
import { addDays } from '@/shared/utils/days'
import { energyToday, lived, person, weighed } from '../../../plugins/builders/pastWeeks'
import { TODAY } from '../../../plugins/clock'
import { it } from './EnergyService.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get, the plan', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says how the numbers of the targets came about', async ({ app, lose }) => {
    await weighed(await person({ trainingDays: 3 }), TODAY, 80)
    await lose(-0.5)
    const { proposed } = await energyToday(app)
    await app.ask(targets.save, { params: { date: TODAY }, body: { targets: proposed } })
    const { current, ruled } = await energyToday(app)
    expect(current).toMatchObject(ruled.targets)
    expect(ruled.reasons).toMatchObject({
      weightKg: 80,
      protein: { by: 'rate', perKg: 2.6, basis: 'lean', trains: true },
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    { why: 'minor', facts: { birthYear: Number(TODAY.slice(0, 4)) - 16 } },
    { why: 'pregnant', facts: { sex: 'female', lifeStage: 'pregnant2' } },
    { why: 'underweight', facts: { heightCm: 215 } },
  ] as const)('plans no deficit for someone $why, whatever the goal says', async ({ why, facts }, { app, lose }) => {
    await weighed(await person(facts), TODAY, 80)
    await lose(-0.5)
    const { pace, advice, burn } = await energyToday(app)
    expect(pace).toMatchObject({ block: why, kgPerWeek: 0 })
    expect(advice.plan.kcal).toBe(burn.maintenance)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('plans under the floor with a word, and never under 800 kcal', async ({ app, lose }) => {
    await weighed(await person({ measuredRestingKcal: 900 }), TODAY, 80)
    await lose(-0.5, { kgPerWeek: -0.4 })
    const { advice, rate } = await energyToday(app)
    expect(rate.wanted).toBe(-0.4)
    expect(advice).toMatchObject({ energy: 860, plan: { limit: null } })
    expect(advice.plan.warnings[0]).toEqual({ by: 'floor', at: 1500 })
    await lose(-0.75, { kgPerWeek: -0.6 })
    const { plan, notes } = (await energyToday(app)).advice
    expect(plan).toMatchObject({ kcal: 800, limit: 'least' })
    expect(notes).toContain('least')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get, the way ahead', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('looks ahead from the target that holds, and from what is eaten', async ({ app, lose }) => {
    await lived(await person(), { days: 60, burn: 2900, deficit: 300 })
    const keep = { energy: 2900, protein: 160, carbohydrate: 350, fat: 90 }
    await app.ask(targets.save, { params: { date: addDays(TODAY, -200) }, body: { targets: keep } })
    await lose(-0.6, { targetKg: 72, startedOn: addDays(TODAY, -59) })

    const { advice, body, burn, forecast } = await energyToday(app)
    expect(advice.energy).toBeLessThan(2900)
    const inSixDays = ((2900 - burn.maintenance) * 0.76 * 6) / 7000
    expect(Math.abs((forecast.days[5]?.kg ?? NaN) - body.trendKg - inSixDays)).toBeLessThan(0.05)
    const { days = [], date } = forecast.asNow ?? {}
    expect(days[27]?.kg).toBeLessThan(days[0]?.kg ?? NaN)
    expect(date && date > TODAY).toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('looks ahead from the plan alone while it is still learning', async ({ app, lose }) => {
    await weighed(await person(), TODAY, 80)
    await lose(-0.6, { targetKg: 72 })
    const { forecast } = await energyToday(app)
    expect(forecast.days.length).toBeGreaterThan(0)
    expect(forecast.asNow).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives a date and the way there from the first weigh-in on, both from the plan', async ({ app }) => {
    await weighed(await person({ birthYear: 1996 }), TODAY, 80)
    await app.ask(goals.add, { query: { date: TODAY }, body: { kind: 'lose', pctPerWeek: -0.5, targetKg: 76 } })
    const { forecast, advice, rate } = await energyToday(app)
    expect(advice.verdict).toBe('learning')
    expect(rate.wanted).toBe(-0.4)
    expect(forecast.stop).toBeNull()
    expect(forecast.days[0]?.date).toBe('2026-12-29')
    expect(forecast.days[6]?.kg).toBeCloseTo(79.6, 1)
    expect(forecast.days.at(-1)?.date).toBe(forecast.date)
    expect(forecast.days.at(-1)?.kg).toBeCloseTo(76, 1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has no date for a goal weight that the plan stops short of', async ({ app, lose }) => {
    await weighed(await person(), TODAY, 65)
    await lose(-0.5, { targetKg: 58 })
    const { forecast } = await energyToday(app)
    expect(forecast).toMatchObject({ date: null, stop: { by: 'underweight' } })
    expect(forecast.stop?.kg).toBeCloseTo(59.9, 1)
  })
})
