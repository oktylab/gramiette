import { describe, expect } from 'vitest'
import { type Companion, diary } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import { addDays } from '@/domain/days'
import { plain } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it'
import { stored } from '../../plugins/person'

/**
 * `sunday`; `picture`: the one of the hummus; `bread`, `hummus`: their ids in the catalogue;
 * `eat(date, foodId, amount)`: adds 50 g of it to lunch, or `amount`; `offered(date)`: what lunch is offered then
 */
const it = base
  .extend('sunday', '2026-05-31')
  .extend('picture', { imageUrl: 'https://images.openfoodfacts.org/hummus.jpg', icon: 'bean' } as const)
  .extend('bread', async ({ app: _app }) => {
    const [id = ''] = await stored(plain('sourdough', 'Sourdough', 240))
    return id
  })
  .extend('hummus', async ({ app: _app, picture }) => {
    const [id = ''] = await stored(plain('hummus', 'Hummus', 300, { source: 'off', ...picture }))
    return id
  })
  .extend('eat', ({ app }) => async (date: string, foodId: string, amount = 50): Promise<void> => {
    await app.ask(diaryEntries.add, { body: { date, mealSlot: 'lunch', foodId, amount, unit: 'g' } })
  })
  .extend('offered', ({ app }) => async (date: string): Promise<Companion[]> => {
    return (await app.ask(diary.companions, { query: { date } })).meals.lunch ?? []
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('companions', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are offered with a picture, until both are in the meal', async ({
    sunday,
    picture,
    bread,
    hummus,
    eat,
    offered,
  }) => {
    for (const daysAgo of [21, 14, 7]) {
      await eat(addDays(sunday, -daysAgo), bread)
      await eat(addDays(sunday, -daysAgo), hummus, 35)
    }
    expect(await offered(sunday), 'nothing is eaten yet').toEqual([])

    await eat(sunday, bread)
    // 35 g of 300 kcal
    const usual = { foodId: hummus, name: 'Hummus', amount: 35, unit: 'g', energy: 105, with: 'Sourdough' }
    expect(await offered(sunday)).toEqual([{ ...usual, ...picture }])

    await eat(sunday, hummus)
    expect(await offered(sunday)).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are forgotten after 90 days', async ({ sunday, bread, hummus, eat, offered }) => {
    for (const daysAgo of [90, 60, 30]) for (const food of [bread, hummus]) await eat(addDays(sunday, -daysAgo), food)
    const nextDay = addDays(sunday, 1)
    for (const date of [sunday, nextDay]) await eat(date, bread)
    expect(await offered(sunday)).toHaveLength(1)
    expect(await offered(nextDay)).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are asked for by the day', async ({ app }) => {
    expect(await app.refusal(diary.companions, {})).toBe('invalid_date')
    expect(await app.refusal(diary.companions, { query: { date: '2026-05-32' } })).toBe('invalid_date')
  })
})
