import { it as base, describe, expect } from 'vitest'
import { checkIns } from '@/contracts/checkIns'
import { goals } from '@/contracts/goals'
import { addDays } from '@/domain/days'
import { energyToday } from '../../plugins/builders/pastWeeks'
import { app as engine } from '../../plugins/app'
import { phoneWith } from '../../plugins/rawRows'
import { TODAY } from '../../plugins/clock'

/**
 * `app`: the engine on the phone of a man with a goal from before the pace was stored. 1200 kcal at rest x 1.5 = 1800,
 * which he ate for six weeks while his 80 kg stayed. With 21.6 % of fat, 17.3 kg, a kg is 6576 kcal, so 0.5 % a week is
 * 0.4 x 6576 / 7 / 0.76 = 494 less, 1306. An early version let no man go under 1500.
 */
const it = base.extend('app', async () => {
  await phoneWith(async (add) => {
    const id = '00000000-0000-4000-8000-000000000001'
    const start = addDays(TODAY, -42)
    const of = { user_id: id }
    const born = Number(TODAY.slice(0, 4)) - 30
    const sitting = { everyday: 'sitting', training_days: 0, measured_resting_kcal: 1200 }
    await add('profiles', { id, sex: 'male', birth_year: born, height_cm: 180, ...sitting, settings: {} })
    await add('goals', { ...of, kind: 'lose', pct_per_week: -0.5, target_kg: 70, started_on: start })
    const targets = { energy: 1800, protein: 130, carbohydrate: 190, fat: 60 }
    await add('plan_days', { ...of, date: start, targets, source: 'setup' })
    const food = { source_kind: 'custom', name: 'All of it', amount: 1, unit: 'serving', snapshot: { name: 'All' } }
    for (let day = 0; day < 42; day++) {
      const on = { ...of, date: addDays(start, day) }
      await add('body_readings', { ...on, kind: 'weight', value: 80 })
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
    await app.ask(checkIns.save, { query: { date: TODAY }, body: { action: 'accept' } })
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
    // what the plan sends for the normal pace: half a percent of 80 kg
    const again = {
      kind: 'lose',
      pctPerWeek: -0.5,
      targetKg: 70,
      taper: true,
      pace: 'normal',
      kgPerWeek: -0.4,
    } as const
    await app.ask(goals.save, { query: { date: TODAY }, body: again })
    const { plan } = (await energyToday(app)).advice
    expect(plan).toMatchObject({ target: 1310, limit: null, warnings: [{ by: 'floor', at: 1500 }] })
  })
})
