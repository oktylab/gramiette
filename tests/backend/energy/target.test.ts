import { describe, expect } from 'vitest'
import { type MacroTargets, type Targets, targets } from '@/shared/schemas/energy/targets'
import { history } from '@/shared/schemas/diary/history'
import { profile } from '@/shared/schemas/profile/profile'
import { it as base } from '../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('save', ({ app }) => async (date: string, set: MacroTargets): Promise<Targets> => {
    return (await app.ask(targets.save, { params: { date }, body: { targets: set } })).item
  })
  .extend(
    'on',
    ({ app }) =>
      (date: string) =>
        app.ask(targets.get, { params: { date } }),
  )
  .extend('weekOf', ({ app }) => async (weekdayKcal: number[] | null): Promise<void> => {
    await app.ask(profile.change, { body: { settings: { weekdayKcal } } })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the targets of a day', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are those that held on it, and the first ones for the days before', async ({ app, save, on }) => {
    expect(await on('2026-10-01'), 'none at first').toEqual({ current: null, base: null, delta: 0, history: [] })
    const first = await save('2026-10-01', { energy: 2400 })
    const second = await save('2026-10-10', { energy: 2200 })
    const held = { '2026-09-15': 2400, '2026-10-01': 2400, '2026-10-09': 2400, '2026-10-10': 2200 }
    for (const [date, energy] of Object.entries(held)) expect.soft((await on(date)).current, date).toEqual({ energy })
    expect((await on('2026-10-01')).history).toEqual([first, second])

    const typed = await save('2026-10-10', { energy: 2100 })
    expect((await on('2026-10-10')).history, 'saved again on the same day').toEqual([first, typed])

    const wrong = {
      'less than nothing': { targets: { energy: -1 } },
      'more than anybody eats': { targets: { energy: 20_001 } },
      'no targets': {},
    }
    for (const [what, body] of Object.entries(wrong))
      expect.soft(await app.refusal(targets.save, { params: { date: '2026-10-01' }, body }), what).toBe('invalid_input')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('have more or less carbohydrate on some days of the week, and never under 60 % of the food', async ({
    app,
    save,
    on,
    weekOf,
  }) => {
    const set = { energy: 2000, protein: 120, carbohydrate: 220, fat: 70 }
    const [sunday, monday, tuesday, saturday] = ['2026-11-08', '2026-11-09', '2026-11-10', '2026-11-14']
    await save('2026-11-01', set)
    await weekOf([400, -50, 0, 0, 0, 0, -1500])
    const days = [
      [sunday, { energy: 2400, carbohydrate: 320 }, 400],
      [monday, { energy: 1950, carbohydrate: 208 }, -50],
      [tuesday, {}, 0],
      [saturday, { energy: 1200, carbohydrate: 20 }, -800],
    ] as const
    for (const [date, own, delta] of days)
      expect.soft(await on(date), date).toMatchObject({ current: { ...set, ...own }, base: set, delta })
    const week = await app.ask(history.get, { query: { from: sunday, to: saturday } })
    expect(week.days.map((day) => day.targets?.energy)).toEqual([2400, 1950, 2000, 2000, 2000, 2000, 1200])

    await save('2026-11-01', { energy: 2000, carbohydrate: 10 })
    expect((await on(monday)).current, 'no less than none').toEqual({ energy: 1950, carbohydrate: 0 })
    await save('2026-11-01', { energy: 2000 })
    expect((await on(sunday)).current, 'nothing made up').toEqual({ energy: 2400 })
    await save('2026-11-01', { protein: 120 })
    expect(await on(sunday), 'nothing to add to').toMatchObject({ current: { protein: 120 }, delta: 0 })

    await save('2026-11-01', set)
    await weekOf(null)
    expect(await on(sunday), 'every day alike again').toMatchObject({ current: set, delta: 0 })
    const wrong = { 'two days': [300, -300], 'too much on one': [0, 0, 0, 0, 0, 0, 1600] }
    for (const [what, weekdayKcal] of Object.entries(wrong))
      expect
        .soft(await app.refusal(profile.change, { body: { settings: { weekdayKcal } } }), what)
        .toBe('invalid_input')
  })
})
