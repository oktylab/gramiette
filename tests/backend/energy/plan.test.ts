import { describe, expect } from 'vitest'
import { type GoalInput, goals } from '@/shared/schemas/energy/goals'
import { addDays } from '@/shared/utils/days'
import { checkIns } from '@/shared/schemas/energy/checkIns'
import { profile, type ProfileInput } from '@/shared/schemas/profile/profile'
import { type Reading, readings } from '@/shared/schemas/body/readings'
import { targets } from '@/shared/schemas/energy/targets'
import { ate, energyToday, lived, person, weighed } from '../../plugins/builders/pastWeeks'
import { it as base } from '../../plugins/it'
import { TODAY } from '../../plugins/clock'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('query', { date: TODAY })
  .extend('measures', ({ app }) => async (kind: Reading['kind'], value: number): Promise<void> => {
    await app.ask(readings.add, { body: { date: TODAY, kind, value } })
  })
  .extend('loses', ({ app, query }) => async (goal: Partial<GoalInput>): Promise<void> => {
    await app.ask(goals.add, { query, body: { kind: 'lose', pctPerWeek: -0.5, ...goal } })
  })
  .extend('burns', ({ app }) => async (kcal: number, facts: ProfileInput = {}): Promise<void> => {
    await app.ask(profile.change, { body: { ...facts, measuredRestingKcal: kcal / 1.25, activityFactor: 1.25 } })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the plan of a goal', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes under every limit when the pace was chosen, with a word for each, but not under 800 kcal', async ({
    app,
    measures,
    loses,
    burns,
  }) => {
    await person()
    await measures('weight', 80)
    const her = { sex: 'female', heightCm: 165 } as const
    const him = { sex: 'male', heightCm: 180 } as const
    const cases = [
      ['a cut of more than 30 %', her, 1900, null, -0.45, -0.45, { limit: null, warnings: [{ by: 'share', at: 0.3 }] }],
      ['no surplus to lose on', her, 750, null, -0.3, 0, { kcal: 750, limit: 'least' }],
      [
        'a quarter more than the gap',
        him,
        2600,
        25,
        -0.4,
        -0.4,
        { kcal: 2086, target: 2090, limit: null, warnings: [] },
      ],
      [
        'under what doctors prescribe',
        him,
        1700,
        25,
        -0.2,
        -0.2,
        { kcal: 1443, warnings: [{ by: 'floor', at: 1500 }] },
      ],
      ['under what anybody needs', him, 1700, 25, -0.8, -0.7, { kcal: 800, asked: 673, limit: 'least' }],
      ['what little fat can give', him, 2600, 7, -0.45, -0.45, { kcal: 2221, warnings: [] }],
      [
        'more than it can',
        him,
        2600,
        7,
        -0.7,
        -0.7,
        { kcal: 2010, limit: null, warnings: [{ by: 'fatSupply', at: 390 }] },
      ],
    ] as const
    for (const [what, who, burn, fat, kgPerWeek, loss, plan] of cases) {
      await burns(burn, who)
      if (fat) await measures('bodyFat', fat)
      await loses({ kgPerWeek })
      const { advice, rate } = await energyToday(app)
      expect.soft(advice.plan, what).toMatchObject(plan)
      expect.soft(advice.notes.includes('least'), what).toBe('limit' in plan && plan.limit === 'least')
      expect.soft(rate.wanted, what).toBe(loss)
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is held at the limits as long as nobody chose its pace', async ({ app, measures, loses, burns }) => {
    await person()
    await measures('weight', 80)
    const her = { sex: 'female', heightCm: 165 } as const
    const him = { sex: 'male', heightCm: 180 } as const
    const cases = [
      ['a cut of 30 %', her, 1900, null, -1, { kcal: 1330, limit: 'share', warnings: [] }],
      ['the floor of a woman', her, 1500, null, -1, { kcal: 1200, limit: 'floor' }],
      ['what little fat can give', him, 2600, 7, -0.9, { kcal: 2214, limit: 'fatSupply' }],
      ['a burn under the floor', him, 1400, 25, -0.3, { kcal: 1400, limit: 'floor' }],
    ] as const
    for (const [what, who, burn, fat, pctPerWeek, plan] of cases) {
      await burns(burn, who)
      if (fat) await measures('bodyFat', fat)
      await loses({ pctPerWeek })
      expect.soft((await energyToday(app)).advice.plan, what).toMatchObject(plan)
    }
    expect((await energyToday(app)).rate.wanted, 'losing never means a surplus').toBe(0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes down to its limit with the check-ins, and goes under it once a pace is chosen', async ({
    app,
    query,
    loses,
  }) => {
    const id = await person({ measuredRestingKcal: 1200 })
    const start = addDays(TODAY, -42)
    for (let day = 0; day < 42; day++) await weighed(id, addDays(start, day), 80)
    await ate(
      id,
      start,
      Array.from({ length: 42 }, () => 1800),
    )
    const set = { energy: 1800, protein: 130, carbohydrate: 190, fat: 60 }
    await app.ask(targets.save, { params: { date: start }, body: { targets: set, source: 'setup' } })
    await loses({ targetKg: 70, startedOn: start })
    const { advice } = await energyToday(app)
    expect(advice).toMatchObject({ verdict: 'eatLess', plan: { target: 1500, limit: 'floor', warnings: [] } })
    await app.ask(checkIns.add, { query, body: { action: 'accept' } })
    const after = await energyToday(app)
    expect(after.current?.energy).toBeLessThan(1800)
    expect(after.current?.energy).toBeGreaterThanOrEqual(1500)
    expect(after.advice.plan.target).toBe(1500)
    await loses({ targetKg: 70, pace: 'normal', kgPerWeek: -0.4 })
    const { plan } = (await energyToday(app)).advice
    expect(plan).toMatchObject({ target: 1310, limit: null, warnings: [{ by: 'floor', at: 1500 }] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has no deficit for who must not diet, whatever the goal says', async ({ app, loses }) => {
    await weighed(await person(), TODAY, 80)
    await loses({})
    const people = [
      ['minor', { birthYear: Number(TODAY.slice(0, 4)) - 17 }],
      ['pregnant', { sex: 'female', lifeStage: 'pregnant2' }],
      ['pregnant', { sex: 'female', lifeStage: 'lactating1' }],
      ['underweight', { heightCm: 215 }],
    ] as const
    for (const [block, facts] of people) {
      await person(facts)
      const { pace, advice, burn } = await energyToday(app)
      expect.soft(pace, JSON.stringify(facts)).toMatchObject({ block, kgPerWeek: 0 })
      expect.soft(advice.plan.kcal, JSON.stringify(facts)).toBe(burn.maintenance)
      expect.soft(advice.notes, JSON.stringify(facts)).toContain(block)
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lands softly in the last weeks, and stops at the goal', async ({ app, measures, loses }) => {
    await person()
    const paceAt = async (kg: number): Promise<unknown> => {
      await measures('weight', kg)
      return (await energyToday(app)).pace
    }
    await loses({ targetKg: 74 })
    expect(await paceAt(80)).toEqual({ kgPerWeek: -0.4, ease: 1, reached: false, block: null })
    expect(await paceAt(74.75), 'half of the way of four weeks').toMatchObject({ kgPerWeek: -0.1875 })
    expect(await paceAt(73.9)).toMatchObject({ kgPerWeek: 0, reached: true })
    await loses({ targetKg: 74, taper: false })
    expect(await paceAt(74.3), 'who wants no landing').toMatchObject({ ease: 1, reached: false })
    await loses({ targetKg: 74, kgPerWeek: -0.4 })
    expect(await paceAt(74.3), 'a pace of their own').toMatchObject({ kgPerWeek: -0.4, reached: false })
    expect(await paceAt(74.05), 'the scale says it no finer').toMatchObject({ reached: true })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says how the numbers of the targets came about', async ({ app, query, loses }) => {
    await weighed(await person({ trainingDays: 3 }), TODAY, 80)
    await loses({})
    const { proposed } = await energyToday(app)
    await app.ask(targets.save, { params: query, body: { targets: proposed } })
    const { current, ruled } = await energyToday(app)
    expect(current).toMatchObject(ruled.targets)
    expect(ruled.reasons).toMatchObject({
      weightKg: 80,
      protein: { by: 'rate', perKg: 2.6, basis: 'lean', trains: true },
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the grams somebody typed, and fills the day with the others', async ({ app, burns }) => {
    await weighed(await person(), TODAY, 80)
    await burns(2500)
    const typed = [
      [{ protein: 150, carbohydrate: 250 }, { fat: 100 }],
      [{ protein: 150, fat: 80 }, { carbohydrate: 295 }],
      [{ protein: 150, carbohydrate: 100, fat: 50, water: 3000 }, {}],
    ] as const
    for (const [ownTargets, filled] of typed) {
      await app.ask(profile.change, { body: { settings: { ownTargets } } })
      const { proposed } = await energyToday(app)
      expect.soft(proposed, JSON.stringify(ownTargets)).toMatchObject({ energy: 2500, ...ownTargets, ...filled })
    }
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the way ahead', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes from the first weigh-in to the day the goal is there', async ({ app, loses }) => {
    await weighed(await person({ birthYear: 1996 }), TODAY, 80)
    await loses({ targetKg: 76 })
    const { forecast, advice, rate } = await energyToday(app)
    expect([advice.verdict, rate.wanted, forecast.stop]).toEqual(['learning', -0.4, null])
    expect(forecast.days[0]?.date).toBe('2026-12-29')
    expect(forecast.days[6]?.kg).toBeCloseTo(79.6, 1)
    expect(forecast.days.at(-1)?.date).toBe(forecast.date)
    expect(forecast.days.at(-1)?.kg).toBeCloseTo(76, 1)
    expect(forecast.asNow, 'nobody knows yet what they eat').toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has no day for a goal that is too light, and says where it stops', async ({ app, loses }) => {
    await weighed(await person(), TODAY, 65)
    await loses({ targetKg: 58 })
    const { forecast } = await energyToday(app)
    expect(forecast).toMatchObject({ date: null, stop: { by: 'underweight' } })
    expect(forecast.stop?.kg, 'a BMI of 18.5 at 180 cm').toBeCloseTo(59.9, 1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes by the target that holds, and beside it by what is really eaten', async ({ app, loses }) => {
    await lived(await person(), { days: 60, burn: 2900, deficit: 300 })
    const keep = { energy: 2900, protein: 160, carbohydrate: 350, fat: 90 }
    await app.ask(targets.save, { params: { date: addDays(TODAY, -200) }, body: { targets: keep } })
    await loses({ pctPerWeek: -0.6, targetKg: 72, startedOn: addDays(TODAY, -59) })
    const { advice, body, burn, forecast } = await energyToday(app)
    expect(advice.energy).toBeLessThan(2900)
    const aKgHolds = 7000
    const inSixDays = ((2900 - burn.maintenance) * 0.76 * 6) / aKgHolds
    expect(Math.abs((forecast.days[5]?.kg ?? NaN) - body.trendKg - inSixDays)).toBeLessThan(0.05)
    const { days = [], date } = forecast.asNow ?? {}
    expect(days[27]?.kg).toBeLessThan(days[0]?.kg ?? NaN)
    expect(date && date > TODAY).toBe(true)
  })
})
