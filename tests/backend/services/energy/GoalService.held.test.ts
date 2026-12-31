import { describe, expect, it as base } from 'vitest'
import { checkIns } from '@/shared/schemas/energy/checkIns'
import { goals } from '@/shared/schemas/energy/goals'
import { addDays } from '@/shared/utils/days'
import { app as engine } from '../../../plugins/app'
import { energyToday } from '../../../plugins/builders/pastWeeks'
import { TODAY } from '../../../plugins/clock'
import { phoneWith } from '../../../plugins/rawRows'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('app', async () => {
  await phoneWith(async (add) => {
    const id = '00000000-0000-4000-8000-000000000001'
    const start = addDays(TODAY, -42)
    const of = { user_id: id }
    const born = Number(TODAY.slice(0, 4)) - 30
    const sitting = { everyday: 'sitting', training_days: 0, measured_resting_kcal: 1200 }
    await add('profiles', { id, sex: 'male', birth_year: born, height_cm: 180, ...sitting, settings: {} })
    const noPace = { pace: null, kgPerWeek: null, reachOn: null, kcalPerDay: null, taper: true }
    const goal = { kind: 'goal', aim: 'lose', pctPerWeek: -0.5, startKg: null, targetKg: 70, ...noPace }
    await add('records', { ...of, date: start, data: goal })
    const targets = { energy: 1800, protein: 130, carbohydrate: 190, fat: 60 }
    await add('records', { ...of, date: start, data: { kind: 'targets', targets, source: 'setup' } })
    const food = { source_kind: 'custom', name: 'All of it', amount: 1, unit: 'serving', snapshot: { name: 'All' } }
    const weight = { kind: 'weight', value: 80, note: null, source: 'typed', sourceApp: null }
    for (let day = 0; day < 42; day++) {
      const on = { ...of, date: addDays(start, day) }
      await add('records', { ...on, data: weight })
      await add('diary_entries', { ...on, meal_slot: 'lunch', ...food, nutrients: { energy: 1800 } })
    }
  })
  return engine
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('save, a goal from before the pace was stored', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays over the limit of then, and the advice names it', async ({ app }) => {
    const { plan, verdict } = (await energyToday(app)).advice
    expect(plan).toMatchObject({ target: 1500, limit: 'floor', warnings: [] })
    expect(verdict).toBe('eatLess')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes down with the check-ins, to the limit at most', async ({ app }) => {
    await app.ask(checkIns.add, { query: { date: TODAY }, body: { action: 'accept' } })
    const { current, advice } = await energyToday(app)
    expect(current?.energy).toBeLessThan(1800)
    expect(current?.energy).toBeGreaterThanOrEqual(1500)
    expect(advice.plan.target).toBe(1500)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes under it once the person chooses the pace again, with a warning in the place of the limit', async ({
    app,
  }) => {
    const again = {
      kind: 'lose',
      pctPerWeek: -0.5,
      targetKg: 70,
      taper: true,
      pace: 'normal',
      kgPerWeek: -0.4,
    } as const
    await app.ask(goals.add, { query: { date: TODAY }, body: again })
    const { plan } = (await energyToday(app)).advice
    expect(plan).toMatchObject({ target: 1310, limit: null, warnings: [{ by: 'floor', at: 1500 }] })
  })
})
