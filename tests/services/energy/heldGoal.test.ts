import type { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { checkIns } from '@/contracts/checkIns'
import { energy, ReadyEnergy } from '@/contracts/energy'
import { goals } from '@/contracts/goals'
import { addDays } from '@/domain/days'
import { asSaved, goalWith } from '@/rules/energy/ownPace'
import { TODAY } from '../../builders/pastWeeks'
import { app } from '../../support/openApp'
import { phoneWith } from '../../support/rawRows'

const PERSON = '00000000-0000-4000-8000-000000000001'
const DAYS = 42
const query = { date: TODAY }

// 1200 kcal at rest x 1.5 = 1800, which he ate for six weeks while his 80 kg stayed. With 21.6 % of fat, 17.3 kg, a kg
// is 6576 kcal, so 0.5 % a week is 0.4 x 6576 / 7 / 0.76 = 494 less, 1306. An early version let no man go under 1500.
describe('a goal from before the pace was stored', () => {
  let pg: PGlite

  beforeAll(async () => {
    pg = await phoneWith(async (add) => {
      const start = addDays(TODAY, -DAYS)
      const of = { user_id: PERSON }
      const born = Number(TODAY.slice(0, 4)) - 30
      const sitting = { everyday: 'sitting', training_days: 0, measured_resting_kcal: 1200 }
      await add('profiles', { id: PERSON, sex: 'male', birth_year: born, height_cm: 180, ...sitting, settings: {} })
      await add('goals', { ...of, kind: 'lose', pct_per_week: -0.5, target_kg: 70, started_on: start })
      const targets = { energy: 1800, protein: 130, carbohydrate: 190, fat: 60 }
      await add('nutrition_targets', { ...of, effective_from: start, targets, source: 'setup' })
      const food = { source_kind: 'custom', name: 'All of it', amount: 1, unit: 'serving', snapshot: { name: 'All' } }
      for (let day = 0; day < DAYS; day++) {
        const on = { ...of, date: addDays(start, day) }
        await add('body_readings', { ...on, kind: 'weight', value: 80 })
        await add('diary_entries', { ...on, meal_slot: 'lunch', ...food, nutrients: { energy: 1800 } })
      }
    })
  }, 60_000)
  afterAll(() => pg.close())

  const now = async (): Promise<ReadyEnergy> => ReadyEnergy.parse(await app.ask(energy.get, { query }))

  it('stays over the limit of then, and the advice names it', async () => {
    const { plan, verdict } = (await now()).advice
    expect(plan).toMatchObject({ target: 1500, limit: 'floor', warnings: [] })
    expect(verdict).toBe('eatLess')
  })

  it('comes down with the check-ins, to the limit at most', async () => {
    await app.ask(checkIns.save, { query, body: { action: 'accept' } })
    const { current, advice } = await now()
    expect(current?.energy).toBeLessThan(1800)
    expect(current?.energy).toBeGreaterThanOrEqual(1500)
    expect(advice.plan.target).toBe(1500)
  })

  it('goes under it once the person chooses the pace again, with a warning in the place of the limit', async () => {
    const { goal, body } = await now()
    if (!goal) throw new Error('no goal')
    await app.ask(goals.save, { query, body: goalWith('normal', asSaved(goal), body.trendKg, 'metric') })
    const { plan } = (await now()).advice
    expect(plan).toMatchObject({ target: 1310, limit: null, warnings: [{ by: 'floor', at: 1500 }] })
  })
})
