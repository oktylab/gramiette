import { describe, expect } from 'vitest'
import { readings } from '@/contracts/readings'
import { dataFiles, ExportFile } from '@/contracts/dataFiles'
import { diary } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import { energy } from '@/contracts/energy'
import { habits } from '@/contracts/habits'
import { history } from '@/contracts/history'
import { nutrients } from '@/contracts/nutrients'
import { rings } from '@/contracts/rings'
import { addDays } from '@/domain/days'
import { record } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it'
import { stored } from '../../plugins/person'

/** `year`: its first and last day, after somebody ate and weighed themselves on each of its days */
const it = base.extend('year', async ({ app }) => {
  // a first day by hand, and the same on every other, by way of the file for another phone
  const date = '2025-03-01'
  const foods = await stored(
    record({ name: 'Muesli', nutrients: { energy: 390, protein: 11, iron: 4 } }),
    record({ name: 'Stew', nutrients: { energy: 110, protein: 8, sodium: 300 } }),
  )
  for (const mealSlot of ['breakfast', 'lunch', 'snacks', 'dinner'])
    for (const foodId of foods)
      await app.ask(diaryEntries.add, { body: { date, mealSlot, foodId, amount: 120, unit: 'g' } })
  await app.ask(readings.save, { body: { date, kind: 'weight', value: 71.5 } })
  const file = ExportFile.parse(JSON.parse((await app.file(dataFiles.export, {})).text))
  const everyDay = (rows: Record<string, unknown>[]): Record<string, unknown>[] =>
    Array.from({ length: 365 }, (_, day) =>
      rows.map(({ id: _id, ...row }) => ({ ...row, date: addDays(date, day) })),
    ).flat()
  const body = { ...file, diaryEntries: everyDay(file.diaryEntries), bodyReadings: everyDay(file.bodyReadings) }
  await app.ask(dataFiles.import, { body })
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
