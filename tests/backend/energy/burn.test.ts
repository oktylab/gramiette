import { describe, expect } from 'vitest'
import { energy, type EnergyState } from '@/shared/schemas/energy/energy'
import { type DayInput, days } from '@/shared/schemas/diary/days'
import { type Reading, readings } from '@/shared/schemas/body/readings'
import { addDays } from '@/shared/utils/days'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { goals } from '@/shared/schemas/energy/goals'
import { profile } from '@/shared/schemas/profile/profile'
import { targets } from '@/shared/schemas/energy/targets'
import { ate, energyToday, lived, person, weighed } from '../../plugins/builders/pastWeeks'
import { it as base } from '../../plugins/it'
import { TODAY } from '../../plugins/clock'
import { went } from '../../plugins/builders/waysGone'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend(
    'state',
    ({ app }) =>
      (): Promise<EnergyState> =>
        app.ask(energy.get, { query: { date: TODAY } }),
  )
  .extend('says', ({ app }) => async (daysAgo: number, body: DayInput): Promise<void> => {
    await app.ask(days.change, { params: { date: addDays(TODAY, -daysAgo) }, body })
  })
  .extend('measures', ({ app }) => async (daysAgo: number, kind: Reading['kind'], value: number): Promise<void> => {
    await app.ask(readings.add, { body: { date: addDays(TODAY, -daysAgo), kind, value } })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what somebody burns', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is asked for what it takes, guessed from the first weigh-in, and guessed by the formula they chose', async ({
    app,
    state,
  }) => {
    const id = await person({ sex: null, heightCm: null })
    await ate(id, addDays(TODAY, -3), [2000, 2000, 2000])
    expect(await state()).toMatchObject({ ready: false, missing: ['sex', 'heightCm', 'weight'] })
    await person({ everyday: null, trainingDays: null })
    expect(await state(), 'however much food there is').toMatchObject({ ready: false, missing: ['weight'] })
    await weighed(id, TODAY, 80)
    expect(await state(), 'who said nothing of their days sits and does not train').toMatchObject({
      ready: true,
      due: false,
      burn: { kcal: 2670, maintenance: 2670, guess: 2670, doubt: 347, recorded: null },
      advice: { verdict: 'learning' },
      needs: { loggedDays: 4, weighIns: 3 },
    })
    await app.ask(profile.change, { body: { settings: { energyModel: { resting: 'harris' } } } })
    expect((await energyToday(app)).burn.kcal).toBe(2798)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is found from the diary and the scale, and brings a new target with it', async ({ app }) => {
    const reallyBurns = await lived(await person(), { days: 90, burn: 2900, deficit: 300 })
    const set = { energy: 2600, protein: 160, carbohydrate: 300, fat: 80, fibre: 41, water: 2800 }
    await app.ask(targets.save, { params: { date: addDays(TODAY, -200) }, body: { targets: set } })
    const body = { kind: 'lose', pctPerWeek: -0.6, targetKg: 72, startedOn: addDays(TODAY, -89) } as const
    await app.ask(goals.add, { query: { date: TODAY }, body })
    const { burn, points, due, forecast, proposed } = await energyToday(app)
    expect(Math.abs(burn.kcal - reallyBurns)).toBeLessThan(250)
    expect(points).toHaveLength(90)
    expect(due).toBe(true)
    expect(forecast.date && forecast.date > TODAY).toBe(true)
    const { energy: kcal = 0, saturatedFat } = proposed
    expect(kcal).not.toBe(2600)
    expect(proposed, 'what was set beside the calories stays').toMatchObject({ fibre: 41, water: 2800 })
    expect(saturatedFat, 'a tenth of the energy, 9 kcal a gram').toBe(Math.round(kcal / 90))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is doubted when life changed, and a salty day only doubts the scale', async ({ app, says }) => {
    await lived(await person(), { days: 60, deficit: 0 })
    const before = await energyToday(app)
    await says(0, { tags: ['salty'] })
    const salty = await energyToday(app)
    expect(salty.points.at(-1)?.tagged).toBe(true)
    expect(Math.abs(salty.burn.sd - before.burn.sd)).toBeLessThan(10)
    await says(0, { tags: ['lifeChange'] })
    const after = await energyToday(app)
    expect(after.burn.sd).toBeGreaterThan(before.burn.sd + 100)
    expect(after.points.at(-1)?.tagged).toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes recorded ways in place of the trainings somebody said, after four weeks', async ({ app }) => {
    const id = await person({ trainingDays: 5 })
    await weighed(id, addDays(TODAY, -40), 80)
    const anHourAt3kmh = [3000, 3600, 0] as const
    const halfAnHourAt12kmh = [6000, 1800, 0] as const
    await went(id, [6, 13, 20], [...halfAnHourAt12kmh])
    const early = await energyToday(app)
    expect(early.burn.recorded).toMatchObject({ trainingDays: 1, easyKcal: 0, isEnough: false })

    await went(id, [28], [...halfAnHourAt12kmh])
    await went(id, [1, 3, 5, 8, 10], [...anHourAt3kmh])
    const { burn } = await energyToday(app)
    expect(burn.training, 'less than the five days a week that were said').toBeLessThan(early.burn.training)
    const { kcal = 0, easyKcal = 0, ...recorded } = burn.recorded ?? {}
    expect(recorded).toEqual({ trainingDays: 1, isEnough: true })
    expect(easyKcal).toBeGreaterThan(0)
    expect(burn.training, 'who sits all day has the walks on top').toBe(kcal)
    await person({ trainingDays: 5, everyday: 'active' })
    const onTheirFeet = (await energyToday(app)).burn
    expect(onTheirFeet.training, 'who is on their feet has them in the day').toBe(kcal - easyKcal)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the days the burn is made of', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('count as the person says, or when all of their food states its energy', async ({ app, says }) => {
    const id = await person()
    await weighed(id, addDays(TODAY, -6), 80)
    await ate(id, addDays(TODAY, -6), [2000, 2000, 500, null, 1900, 0, 900])
    const unknown = { name: 'Soup of the day', nutrients: { protein: 3 } }
    const soup = { mealSlot: 'lunch', custom: unknown, amount: 1, unit: 'serving', sourceKind: 'custom' } as const
    await app.ask(diaryEntries.add, { body: { date: addDays(TODAY, -2), ...soup } })
    await says(6, { status: 'partial' })
    await says(4, { status: 'complete' })
    await says(3, { status: 'fast' })
    const intakes = async (): Promise<(number | null)[]> => (await energyToday(app)).points.map(({ intake }) => intake)
    expect(await intakes(), 'half, whole, small but whole, a fast, unknown food, water alone, today').toEqual([
      null,
      2000,
      500,
      0,
      null,
      null,
      null,
    ])
    await says(2, { status: 'complete' })
    expect((await intakes())[4]).toBe(1900)

    const { burn } = await energyToday(app)
    await says(0, { status: 'complete' })
    expect((await intakes())[6], 'today can still get more, whatever was said').toBeNull()
    expect((await energyToday(app)).burn, 'and pulls nothing down').toEqual(burn)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are asked about when they hold under 70 % of the usual day, until the person answers', async ({ app, says }) => {
    const id = await person()
    await weighed(id, addDays(TODAY, -7), 80)
    await ate(id, addDays(TODAY, -7), [2000, 2100, 1900, 2000, 2000, 1390, 1410])
    const [low, enough] = [addDays(TODAY, -2), addDays(TODAY, -1)]
    const asks = await energyToday(app)
    expect(asks.lowDays).toEqual([{ date: low, kcal: 1390, usual: 2000 }])
    expect(asks.points.slice(5, 7)).toMatchObject([
      { date: low, intake: 1390, low: true },
      { date: enough, intake: 1410, low: false },
    ])
    expect(asks.basis.loggedDays, 'it counts until then, with more doubt').toBe(7)

    await says(2, { status: 'complete' })
    const whole = await energyToday(app)
    expect(whole.lowDays).toEqual([])
    expect(whole.points[5]).toMatchObject({ intake: 1390, low: false })
    await says(2, { status: 'partial' })
    expect((await energyToday(app)).points[5]).toMatchObject({ intake: null })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are held against the target while there is no usual day yet, and asked about for two weeks', async ({ app }) => {
    const id = await person()
    await weighed(id, addDays(TODAY, -15), 80)
    await ate(id, addDays(TODAY, -15), [1000, 1000])
    expect((await energyToday(app)).lowDays, 'nothing to hold them against').toEqual([])
    await app.ask(targets.save, { params: { date: addDays(TODAY, -20) }, body: { targets: { energy: 2200 } } })
    expect((await energyToday(app)).lowDays).toEqual([{ date: '2026-12-14', kcal: 1000, usual: 2200 }])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the body the burn is made for', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the body fat of the best measure of the last 180 days', async ({ app, measures }) => {
    await weighed(await person(), TODAY, 80)
    const fat = async (): Promise<unknown> => (await energyToday(app)).body.fat
    expect(await fat()).toMatchObject({ source: 'bmi' })
    await measures(10, 'waist', 90)
    await measures(1, 'waist', 85)
    await measures(181, 'neck', 38)
    expect(await fat(), '64 - 20 × 180 / 85, of the newest waist').toMatchObject({ source: 'waist', pct: 21.6 })
    await measures(180, 'neck', 38)
    expect(await fat()).toMatchObject({ source: 'tape', pct: 16.1 })
    await measures(181, 'bodyFat', 15)
    expect(await fat()).toMatchObject({ source: 'tape' })
    await measures(180, 'bodyFat', 14)
    expect(await fat()).toMatchObject({ source: 'measured', pct: 14 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is told when a lean one that trains eats too little, after ten days of food', async ({ app, measures }) => {
    const trains = { trainingDays: 3 }
    const id = await person(trains)
    await weighed(id, TODAY, 70)
    await measures(0, 'bodyFat', 10)
    const isTold = async (): Promise<boolean> => (await energyToday(app)).advice.notes.includes('lowEnergy')
    await ate(
      id,
      addDays(TODAY, -9),
      Array.from({ length: 9 }, () => 1670),
    )
    expect(await isTold(), 'nine days').toBe(false)
    await ate(id, addDays(TODAY, -10), [1670])
    expect(await isTold(), 'under 25 kcal for each of 63 kg lean, and 107 of training').toBe(true)
    const more = (kcal: number): Promise<void> =>
      ate(
        id,
        addDays(TODAY, -10),
        Array.from({ length: 10 }, () => kcal),
      )
    await more(20)
    expect(await isTold(), '1690 kcal').toBe(false)

    await measures(0, 'bodyFat', 22)
    await person({ ...trains, sex: 'female' })
    expect(await isTold(), 'a woman under 30 kcal for each of 54.6 kg').toBe(true)
    await person({ ...trains, sex: 'other', calcAs: 'female' })
    expect(await isTold()).toBe(true)
    await person({ ...trains, sex: 'other', calcAs: 'male' })
    expect(await isTold(), 'a man with fat to spare').toBe(false)
    await more(60)
    await person({ ...trains, sex: 'female', calcAs: null })
    expect(await isTold(), '1750 kcal').toBe(false)
  })
})
