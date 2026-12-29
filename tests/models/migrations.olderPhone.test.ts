import { describe, expect, it as base } from 'vitest'
import { z } from 'zod'
import { readings } from '@/contracts/readings'
import { diary } from '@/contracts/diary'
import { history } from '@/contracts/history'
import { Totals } from '@/contracts/nutrition'
import { profile } from '@/contracts/profile'
import { recipes } from '@/contracts/recipes'
import { app as engine } from '../plugins/app'
import { PHONE_1_0_0, updatedPhone } from '../plugins/olderPhone'

/** `app`: the engine on that phone after the update, made once; `date`: the last day of its diary */
const it = base.extend('date', '2026-12-07').extend('app', { scope: 'file' }, async ({}, { onCleanup }) => {
  // the reminder of the supplements, and their card in both layouts
  const phone = await updatedPhone(`update profiles set settings = settings || '{
    "supplementReminders": true,
    "today": {
      "order": ["supplements", "week", "overview", "meals", "fits", "drinks", "note"],
      "hidden": ["supplements", "week"]
    }
  }'`)
  onCleanup(() => phone.close())
  return engine
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a phone of 1.0.0 with supplements', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the same day, meal by meal', async ({ app, date }) => {
    const Day = z.object({
      meals: z.array(z.object({ subtotal: Totals })),
      totals: z.object({ food: Totals }),
    })
    const before = Day.parse(PHONE_1_0_0.answers.day)
    const now = await app.ask(diary.day, { params: { date } })
    expect(now.totals).toEqual(before.totals.food)
    expect(now.totals.count).toBe(6)
    expect(now.meals.map(({ subtotal }) => subtotal)).toEqual(before.meals.map(({ subtotal }) => subtotal))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the same history', async ({ app, date }) => {
    const before = z.object({ days: z.array(z.unknown()) }).parse(PHONE_1_0_0.answers.history)
    const now = await app.ask(history.get, { query: { from: '2026-12-01', to: date } })
    // the supplements of a day, which there were none of, are all that is gone
    expect(now.days.map((day) => ({ ...day, supplements: {} }))).toEqual(before.days)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the rest of the settings, the recipes and the weights', async ({ app, date }) => {
    const { settings } = (await app.ask(profile.get, {})).user
    expect(settings).toMatchObject({ dayStartHour: 3, today: { hidden: ['week'] } })
    for (const gone of ['supplementReminders', 'weeklySummary']) expect(settings).not.toHaveProperty(gone)
    expect((await app.ask(recipes.list, {})).items.length).toBeGreaterThan(0)
    const { items } = await app.ask(readings.list, { query: { from: date, to: date, kind: 'weight' } })
    expect(items).toMatchObject([{ value: 63.4 }])
  })
})
