import { describe, expect, vi } from 'vitest'
import { days } from '@/contracts/days'
import { energy, type ReadyEnergy } from '@/contracts/energy'
import { readings } from '@/contracts/readings'
import { targets } from '@/contracts/targets'
import { addDays } from '@/domain/days'
import { ate, energyToday, lived, person, TODAY, weighed } from '../../plugins/builders/pastWeeks'
import { it as base } from '../../plugins/it/energy'

/** `state()`: what the app says of today */
const it = base.extend(
  'state',
  ({ app }) =>
    () =>
      app.ask(energy.get, { query: { date: TODAY } }),
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get, what it has to know first', () => {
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
    await weighed(await person(), TODAY, 80)
    const measured = (daysAgo: number, value: number): Promise<unknown> =>
      app.ask(readings.save, { body: { date: addDays(TODAY, -daysAgo), kind: 'bodyFat', value } })
    await measured(181, 15)
    expect((await energyToday(app)).body.fat.source).toBe('bmi')
    await measured(180, 14)
    expect((await energyToday(app)).body.fat).toMatchObject({ source: 'measured', pct: 14 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('doubts its burn after "my life changed", and still believes the scale that day', async ({ app }) => {
    await lived(await person(), { days: 60, deficit: 0 })
    const before = await energyToday(app)
    await app.ask(days.save, { params: { date: TODAY }, body: { tags: ['lifeChange'] } })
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
    vi.setSystemTime('2026-12-28')
    const userId = await person()
    await weighed(userId, '2026-12-24', 80)
    await ate(userId, '2026-12-24', [2000, 2000, 500])
    const said = { '2026-12-24': 'partial', '2026-12-26': 'complete', '2026-12-27': 'fast' } as const
    for (const [date, status] of Object.entries(said)) await app.ask(days.save, { params: { date }, body: { status } })
    const { points } = await energyToday(app, '2026-12-28')
    expect(points.map(({ date, intake }) => [date, intake])).toEqual([
      ['2026-12-24', null],
      ['2026-12-25', 2000],
      ['2026-12-26', 500],
      ['2026-12-27', 0],
      ['2026-12-28', null],
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts a day that looks half logged, doubts it, and asks until the person answers', async ({ app }) => {
    const userId = await person()
    const low = addDays(TODAY, -2)
    await weighed(userId, addDays(TODAY, -7), 80)
    await ate(userId, addDays(TODAY, -7), [2000, 2000, 2000, 2000, 2000, 900, 2000])
    const thatDay = ({ points }: ReadyEnergy): unknown => points.find(({ date }) => date === low)

    const asks = await energyToday(app)
    expect(asks.lowDays).toEqual([{ date: low, kcal: 900, usual: 2000 }])
    expect(thatDay(asks)).toMatchObject({ intake: 900, low: true })
    expect(asks.basis.loggedDays).toBe(7)

    await app.ask(days.save, { params: { date: low }, body: { status: 'complete' } })
    const whole = await energyToday(app)
    expect(whole.lowDays).toEqual([])
    expect(thatDay(whole)).toMatchObject({ intake: 900, low: false })

    await app.ask(days.save, { params: { date: low }, body: { status: 'partial' } })
    expect(thatDay(await energyToday(app))).toMatchObject({ intake: null })
  })
})
