import { describe, expect, vi } from 'vitest'
import { breaks } from '@/contracts/breaks'
import { goals } from '@/contracts/goals'
import { targets } from '@/contracts/targets'
import { addDays } from '@/domain/days'
import { energyToday, lived, person, TODAY, weighed } from '../../plugins/builders/pastWeeks'
import { it } from '../../plugins/it/energy'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get, the plan', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says how the numbers of the targets came about', async ({ app, lose }) => {
    await weighed(await person({ trainingDays: 3 }), TODAY, 80)
    await lose(-0.5)
    const { proposed } = await energyToday(app)
    await app.ask(targets.save, { body: { effectiveFrom: TODAY, targets: proposed } })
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
    // 80 kg / 2.15 m squared is a BMI of 17.3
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
    // 900 x 1.5 = 1350, the floor for a man is 1500. 21.6 % of 80 kg is 17.3 kg of fat: 6576 kcal in a kg, so 0.4 kg a
    // week is 494 less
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
    await app.ask(targets.save, { body: { effectiveFrom: addDays(TODAY, -200), targets: keep } })
    await lose(-0.6, { targetKg: 72, startedOn: addDays(TODAY, -59) })

    const { advice, body, burn, forecast } = await energyToday(app)
    // less is proposed, but until it is taken the weight goes the way of the 2900: about 7000 kcal in a kg
    expect(advice.energy).toBeLessThan(2900)
    const inSixDays = ((2900 - burn.maintenance) * 0.76 * 6) / 7000
    expect(Math.abs((forecast.days[5]?.kg ?? NaN) - body.trendKg - inSixDays)).toBeLessThan(0.05)
    // 300 kcal a day less than what is burned, kept up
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
    const date = '2026-12-28'
    vi.setSystemTime(date)
    await weighed(await person({ birthYear: 1996 }), date, 80)
    await app.ask(goals.save, { query: { date }, body: { kind: 'lose', pctPerWeek: -0.5, targetKg: 76 } })
    const { forecast, advice, rate } = await energyToday(app, date)
    expect(advice.verdict).toBe('learning')
    // half a percent of 80 kg
    expect(rate.wanted).toBe(-0.4)
    expect(forecast.stop).toBeNull()
    expect(forecast.days[0]?.date).toBe('2026-12-29')
    expect(forecast.days[6]?.kg).toBeCloseTo(79.6, 1)
    // the way ends on the day of the date, at the goal weight
    expect(forecast.days.at(-1)?.date).toBe(forecast.date)
    expect(forecast.days.at(-1)?.kg).toBeCloseTo(76, 1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the weight where it is until a maintenance week ends', async ({ app, lose }) => {
    await weighed(await person(), TODAY, 80)
    await lose(-0.5, { targetKg: 76 })
    await app.ask(targets.save, { body: { effectiveFrom: TODAY, targets: { energy: 2200, protein: 130, fat: 70 } } })
    const before = await energyToday(app)
    await app.ask(breaks.start, { query: { date: TODAY }, body: { days: 7 } })
    const { forecast } = await energyToday(app)
    expect(forecast.days[6]?.kg).toBe(80)
    expect(forecast.days[8]?.kg).toBeLessThan(80)
    expect(forecast.date && before.forecast.date && forecast.date > before.forecast.date).toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has no date for a goal weight that the plan stops short of', async ({ app, lose }) => {
    await weighed(await person(), TODAY, 65)
    await lose(-0.5, { targetKg: 58 })
    // a BMI of 18.5 at 1.80 m is 59.94 kg
    const { forecast } = await energyToday(app)
    expect(forecast).toMatchObject({ date: null, stop: { by: 'underweight' } })
    expect(forecast.stop?.kg).toBeCloseTo(59.9, 1)
  })
})
