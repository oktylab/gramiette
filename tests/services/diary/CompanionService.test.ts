import { describe, expect, it } from 'vitest'
import { type Companion, diary } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import { addDays } from '@/domain/days'
import { plain } from '../../builders/foods'
import { openApp } from '../../support/openApp'
import { stored } from '../../support/person'

const SUNDAY = '2026-05-31'
const SOURDOUGH = plain('sourdough', 'Sourdough', 240)
const HUMMUS = plain('hummus', 'Hummus', 300, {
  source: 'off',
  icon: 'bean',
  imageUrl: 'https://images.openfoodfacts.org/hummus.jpg',
})

describe('foods that usually go together', () => {
  const app = openApp()

  async function eat(date: string, foodId: string, amount = 50): Promise<void> {
    await app.ask(diaryEntries.add, { body: { date, mealSlot: 'lunch', foodId, amount, unit: 'g' } })
  }
  async function offered(date: string): Promise<Companion[]> {
    return (await app.ask(diary.companions, { query: { date } })).meals.lunch ?? []
  }

  it('are offered with a picture, until both are in the meal', async () => {
    const [bread = '', hummus = ''] = await stored(SOURDOUGH, HUMMUS)
    for (const daysAgo of [21, 14, 7]) {
      await eat(addDays(SUNDAY, -daysAgo), bread)
      await eat(addDays(SUNDAY, -daysAgo), hummus, 35)
    }
    expect(await offered(SUNDAY), 'nothing is eaten yet').toEqual([])

    await eat(SUNDAY, bread)
    // 35 g of 300 kcal
    const { imageUrl, icon } = HUMMUS
    const usual = { foodId: hummus, name: 'Hummus', amount: 35, unit: 'g', energy: 105, with: 'Sourdough' }
    expect(await offered(SUNDAY)).toEqual([{ ...usual, imageUrl, icon }])

    await eat(SUNDAY, hummus)
    expect(await offered(SUNDAY)).toEqual([])
  })

  it('are forgotten after 90 days', async () => {
    const [bread = '', hummus = ''] = await stored(SOURDOUGH, HUMMUS)
    for (const daysAgo of [90, 60, 30]) for (const food of [bread, hummus]) await eat(addDays(SUNDAY, -daysAgo), food)
    const nextDay = addDays(SUNDAY, 1)
    for (const date of [SUNDAY, nextDay]) await eat(date, bread)
    expect(await offered(SUNDAY)).toHaveLength(1)
    expect(await offered(nextDay)).toEqual([])
  })

  it('are asked for by the day', async () => {
    expect(await app.refusal(diary.companions, {})).toBe('invalid_date')
    expect(await app.refusal(diary.companions, { query: { date: '2026-05-32' } })).toBe('invalid_date')
  })
})
