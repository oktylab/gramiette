import type { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { z } from 'zod'
import { readings } from '@/contracts/readings'
import { diary } from '@/contracts/diary'
import { history, History } from '@/contracts/history'
import { Totals } from '@/contracts/nutrition'
import { profile } from '@/contracts/profile'
import { recipes } from '@/contracts/recipes'
import { app } from '../support/openApp'
import { PHONE_1_0_0, updatedPhone } from '../support/olderPhone'

const DATE = '2026-12-07'

const { answers } = PHONE_1_0_0
// What 1.0.0 said of a day, as far as it is asked here.
const Day = z.object({
  meals: z.array(z.object({ subtotal: Totals })),
  totals: z.object({ food: Totals }),
})
// With the reminder of the supplements, their card in both layouts, and their rows.
const WITH_THEM = `update profiles set settings = settings || '{
  "supplementReminders": true,
  "today": {"order": ["supplements", "week", "overview", "meals", "fits", "drinks", "note"], "hidden": ["supplements", "week"]}
}'`

describe('a phone of 1.0.0 with supplements', () => {
  let phone: PGlite
  beforeAll(async () => {
    phone = await updatedPhone(WITH_THEM)
  })
  afterAll(() => phone.close())

  it('has the same day, meal by meal', async () => {
    const before = Day.parse(answers.day)
    const now = await app.ask(diary.day, { params: { date: DATE } })
    expect(now.totals).toEqual(before.totals.food)
    expect(now.totals.count).toBe(6)
    expect(now.meals.map(({ subtotal }) => subtotal)).toEqual(before.meals.map(({ subtotal }) => subtotal))
  })

  it('has the same history', async () => {
    const before = History.parse(answers.history)
    const now = await app.ask(history.get, { query: { from: '2026-12-01', to: DATE } })
    expect(now.days).toEqual(before.days)
  })

  it('keeps the rest of the settings, the recipes and the weights', async () => {
    const { settings } = (await app.ask(profile.get, {})).user
    expect(settings).toMatchObject({ dayStartHour: 3, today: { hidden: ['week'] } })
    for (const gone of ['supplementReminders', 'weeklySummary']) expect(settings).not.toHaveProperty(gone)
    expect((await app.ask(recipes.list, {})).items.length).toBeGreaterThan(0)
    const { items } = await app.ask(readings.list, { query: { from: DATE, to: DATE, kind: 'weight' } })
    expect(items).toMatchObject([{ value: 63.4 }])
  })
})
