import { describe, expect } from 'vitest'
import { breaks } from '@/contracts/breaks'
import { energy, type ReadyEnergy } from '@/contracts/energy'
import { type GoalInput, goals } from '@/contracts/goals'
import { targets } from '@/contracts/targets'
import { addDays } from '@/domain/days'
import { openScope } from '@/entrypoints/api/database'
import { bodyReadings } from '@/models/bodyReadings'
import { days } from '@/models/days'
import { ate, energyToday, lived, person, TODAY, weighed } from '../../plugins/builders/pastWeeks'
import { it as base } from '../../plugins/it'

/** `lose(pctPerWeek, more)`: the person sets a goal to lose weight */
const it = base.extend(
  'lose',
  ({ app }) =>
    (pctPerWeek: number, more: Partial<GoalInput> = {}) =>
      app.ask(goals.save, { query: { date: TODAY }, body: { kind: 'lose', pctPerWeek, ...more } }),
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get, what it has to know first', () => {
  /** `state()`: what the app says of today */
  const it = base.extend(
    'state',
    ({ app }) =>
      () =>
        app.ask(energy.get, { query: { date: TODAY } }),
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says which facts are missing', async ({ state }) => {
    await person({ sex: null, heightCm: null })
    expect(await state()).toMatchObject({ ready: false, missing: ['sex', 'heightCm', 'weight'] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('needs a weigh-in, however much food there is', async ({ state }) => {
    await ate(await person(), addDays(TODAY, -3), [2000, 2000, 2000])
    expect(await state()).toMatchObject({ ready: false, missing: ['weight'] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('answers the first guess after one weigh-in, and is still learning', async ({ state }) => {
    await weighed(await person(), TODAY, 80)
    expect(await state()).toMatchObject({
      ready: true,
      due: false,
      // 2670 x 0.13
      burn: { kcal: 2670, maintenance: 2670, guess: 2670, doubt: 347 },
      advice: { verdict: 'learning' },
      needs: { loggedDays: 7, weighIns: 3 },
    })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get, the burn', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('finds the burn from the diary and the scale, and proposes targets', async ({ app, lose }) => {
    const reallyBurns = await lived(await person(), { days: 90, burn: 2900, deficit: 300 })
    const set = { energy: 2600, protein: 160, carbohydrate: 300, fat: 80, fibre: 41, water: 2800 }
    await app.ask(targets.save, { body: { effectiveFrom: addDays(TODAY, -200), targets: set } })
    await lose(-0.6, { targetKg: 72, startedOn: addDays(TODAY, -89) })

    const { burn, points, due, forecast, proposed } = await energyToday(app)
    expect(Math.abs(burn.kcal - reallyBurns)).toBeLessThan(250)
    expect(points).toHaveLength(90)
    expect(due).toBe(true)
    expect(forecast.date && forecast.date > TODAY).toBe(true)
    // fibre and water are the person's own; the limit of saturated fat follows the energy: 10 % of it, 9 kcal a gram
    expect(proposed.energy).not.toBe(2600)
    expect(proposed).toMatchObject({ fibre: 41, water: 2800, saturatedFat: Math.round((proposed.energy ?? 0) / 90) })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('follows the formula of the settings', async ({ app }) => {
    await weighed(await person({ settings: { energyModel: { resting: 'harris' } } }), TODAY, 80)
    // 66.473 + 13.7516 x 80 + 5.0033 x 180 - 6.755 x 30 = 1865 at rest, x 1.5
    expect((await energyToday(app)).burn.kcal).toBe(2798)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('uses a measured body fat for 180 days', async ({ app }) => {
    const userId = await person()
    await weighed(userId, TODAY, 80)
    const measured = async (daysAgo: number, value: number): Promise<void> => {
      const date = addDays(TODAY, -daysAgo)
      await (await openScope()).db.insert(bodyReadings).values({ userId, date, kind: 'bodyFat', value })
    }
    await measured(181, 15)
    expect((await energyToday(app)).body.fat.source).toBe('bmi')
    await measured(180, 14)
    expect((await energyToday(app)).body.fat).toMatchObject({ source: 'measured', pct: 14 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('doubts its burn after "my life changed", and still believes the scale that day', async ({ app }) => {
    const userId = await person()
    await lived(userId, { days: 60, deficit: 0 })
    const before = await energyToday(app)
    await (await openScope()).db.insert(days).values({ userId, date: TODAY, tags: ['lifeChange'] })
    const after = await energyToday(app)
    expect(after.burn.sd).toBeGreaterThan(before.burn.sd + 100)
    expect(after.points.at(-1)?.tagged).toBe(false)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get, the days it is made from', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('believes what the person says about a day over its own guess', async ({ app }) => {
    const userId = await person()
    const first = addDays(TODAY, -4)
    const second = addDays(TODAY, -3)
    const third = addDays(TODAY, -2)
    const fourth = addDays(TODAY, -1)
    await weighed(userId, first, 80)
    await ate(userId, first, [2000, 2000, 500])
    await (await openScope()).db.insert(days).values([
      { userId, date: first, status: 'partial' },
      { userId, date: third, status: 'complete' },
      { userId, date: fourth, status: 'fast' },
    ])
    const { points } = await energyToday(app)
    expect(points.map(({ date, intake }) => [date, intake])).toEqual([
      [first, null],
      [second, 2000],
      [third, 500],
      [fourth, 0],
      [TODAY, null],
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts a day that looks half logged, doubts it, and asks until the person answers', async ({ app }) => {
    const userId = await person()
    const { db } = await openScope()
    const low = addDays(TODAY, -2)
    await weighed(userId, addDays(TODAY, -7), 80)
    await ate(userId, addDays(TODAY, -7), [2000, 2000, 2000, 2000, 2000, 900, 2000])
    const thatDay = ({ points }: ReadyEnergy): unknown => points.find(({ date }) => date === low)

    const asks = await energyToday(app)
    expect(asks.lowDays).toEqual([{ date: low, kcal: 900, usual: 2000 }])
    expect(thatDay(asks)).toMatchObject({ intake: 900, low: true })
    expect(asks.basis.loggedDays).toBe(7)

    await db.insert(days).values({ userId, date: low, status: 'complete' })
    const whole = await energyToday(app)
    expect(whole.lowDays).toEqual([])
    expect(thatDay(whole)).toMatchObject({ intake: 900, low: false })

    await db.update(days).set({ status: 'partial' })
    expect(thatDay(await energyToday(app))).toMatchObject({ intake: null })
  })
})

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
  it('gives a date and the way there from the first weigh-in on, both from the plan', async ({ app, lose }) => {
    await weighed(await person(), TODAY, 80)
    await lose(-0.5, { targetKg: 76 })
    const { forecast, advice, rate } = await energyToday(app)
    expect(advice.verdict).toBe('learning')
    // half a percent of 80 kg
    expect(rate.wanted).toBe(-0.4)
    expect(forecast.stop).toBeNull()
    expect(forecast.days[0]?.date).toBe(addDays(TODAY, 1))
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
