import { expect, it } from 'vitest'
import { readings } from '@/contracts/readings'
import { dataFiles } from '@/contracts/dataFiles'
import { diary } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import { energy } from '@/contracts/energy'
import { habits } from '@/contracts/habits'
import { history } from '@/contracts/history'
import { nutrients } from '@/contracts/nutrients'
import { rings } from '@/contracts/rings'
import { addDays } from '@/domain/days'
import { record } from '../../builders/foods'
import { app, openApp } from '../../support/openApp'
import { stored } from '../../support/person'

const FIRST = '2025-03-01'
const LAST = '2026-02-28'
const YEAR = { from: FIRST, to: LAST }
const MEALS = ['breakfast', 'lunch', 'snacks', 'dinner']
// generous, because this runs on slow machines too
const PATIENCE_MS = 4000

openApp()

// As somebody does who eats the same every day: a first day by hand, and each next one copied from the last.
async function eatForAYear(): Promise<void> {
  const foods = await stored(
    record({ name: 'Muesli', nutrients: { energy: 390, protein: 11, iron: 4 } }),
    record({ name: 'Stew', nutrients: { energy: 110, protein: 8, sodium: 300 } }),
  )
  for (const mealSlot of MEALS)
    for (const foodId of foods)
      await app.ask(diaryEntries.add, { body: { date: FIRST, mealSlot, foodId, amount: 120, unit: 'g' } })
  for (let day = FIRST; day < LAST; day = addDays(day, 1)) {
    await app.ask(diaryEntries.copy, { body: { fromDate: day, toDate: addDays(day, 1) } })
    await app.ask(readings.save, { body: { date: day, kind: 'weight', value: 71.5 } })
  }
}

it('is as quick after a year as on the first day', { timeout: 120_000 }, async () => {
  await eatForAYear()

  const screens = {
    history: () => app.ask(history.get, { query: YEAR }),
    calendar: () => app.ask(rings.list, { query: YEAR }),
    nutrients: () => app.ask(nutrients.report, { query: { from: '2026-02-01', to: LAST } }),
    energy: () => app.ask(energy.get, { query: { date: LAST } }),
    weights: () => app.ask(readings.list, { query: { ...YEAR, kind: 'weight' } }),
    recent: () => app.ask(habits.recent, {}),
    today: () => app.ask(diary.day, { params: { date: LAST } }),
    export: () => app.file(dataFiles.export, {}),
  }
  const tooSlow: string[] = []
  for (const [screen, open] of Object.entries(screens)) {
    const start = performance.now()
    await open()
    const took = Math.round(performance.now() - start)
    if (took > PATIENCE_MS) tooSlow.push(`${screen}: ${took} ms`)
  }
  expect(tooSlow).toEqual([])

  // four meals of 1.2 x (390 + 110) kcal
  const { days } = await screens.calendar()
  expect(days).toHaveLength(365)
  expect(new Set(days.map(({ values }) => Math.round(values.energy ?? 0)))).toEqual(new Set([2400]))
})
