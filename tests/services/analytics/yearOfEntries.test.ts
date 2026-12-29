import { sql } from 'drizzle-orm'
import { describe, expect } from 'vitest'
import { readings } from '@/contracts/readings'
import { dataFiles } from '@/contracts/dataFiles'
import { diary } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import { energy } from '@/contracts/energy'
import { habits } from '@/contracts/habits'
import { history } from '@/contracts/history'
import { nutrients } from '@/contracts/nutrients'
import { rings } from '@/contracts/rings'
import { openScope } from '@/entrypoints/api/database'
import { record } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it'
import { stored } from '../../plugins/person'

/** `year`: its first and last day, after somebody ate and weighed themselves on each of its days */
const it = base.extend('year', async ({ app }) => {
  // a first day by hand, and the same on every other, straight into the tables
  const date = '2025-03-01'
  const foods = await stored(
    record({ name: 'Muesli', nutrients: { energy: 390, protein: 11, iron: 4 } }),
    record({ name: 'Stew', nutrients: { energy: 110, protein: 8, sodium: 300 } }),
  )
  for (const mealSlot of ['breakfast', 'lunch', 'snacks', 'dinner'])
    for (const foodId of foods)
      await app.ask(diaryEntries.add, { body: { date, mealSlot, foodId, amount: 120, unit: 'g' } })
  await app.ask(readings.save, { body: { date, kind: 'weight', value: 71.5 } })
  const { db } = await openScope()
  await db.execute(sql`
    insert into diary_entries (user_id, date, meal_slot, position, name, amount, unit, nutrients, equivalent_quantity,
      equivalent_unit, source_kind, snapshot, food_id)
    select user_id, date + day, meal_slot, position, name, amount, unit, nutrients, equivalent_quantity,
      equivalent_unit, source_kind, snapshot, food_id from diary_entries, generate_series(1, 364) as day`)
  await db.execute(sql`
    insert into body_readings (user_id, date, kind, value)
    select user_id, date + day, kind, value from body_readings, generate_series(1, 364) as day`)
  return { from: date, to: '2026-02-28' }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('every screen, after a year of entries', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is as quick after a year as on the first day', async ({ app, year }) => {
    const screens = {
      history: () => app.ask(history.get, { query: year }),
      calendar: () => app.ask(rings.list, { query: year }),
      nutrients: () => app.ask(nutrients.report, { query: { from: '2026-02-01', to: year.to } }),
      energy: () => app.ask(energy.get, { query: { date: year.to } }),
      weights: () => app.ask(readings.list, { query: { ...year, kind: 'weight' } }),
      recent: () => app.ask(habits.recent, {}),
      today: () => app.ask(diary.day, { params: { date: year.to } }),
      export: () => app.file(dataFiles.export, {}),
    }
    const tooSlow: string[] = []
    for (const [screen, open] of Object.entries(screens)) {
      const start = performance.now()
      await open()
      const took = Math.round(performance.now() - start)
      // generous, because this runs on slow machines too
      if (took > 2000) tooSlow.push(`${screen}: ${took} ms`)
    }
    expect(tooSlow).toEqual([])

    // four meals of 1.2 x (390 + 110) kcal
    const { days } = await screens.calendar()
    expect(days).toHaveLength(365)
    expect(new Set(days.map(({ values }) => Math.round(values.energy ?? 0)))).toEqual(new Set([2400]))
  })
})
