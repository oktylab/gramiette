import { describe, expect } from 'vitest'
import { diaryEntries } from '@/contracts/diaryEntries'
import { habits } from '@/contracts/habits'
import { servings } from '@/contracts/servings'
import { addDays } from '@/domain/days'
import { plain } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it'
import { stored } from '../../plugins/person'

/**
 * `today`; `shelf`: the ids of four foods; `ate(food, daysAgo, mealSlot, amount, unit)`: adds 30 g of one to the snacks
 * of that day, but for what is said; `often(today, meal)` and `amounts()`: what the app says, as '3 x Dates' and as
 * '3 x 25 g' of the dates
 */
const it = base
  .extend('today', '2026-06-20')
  .extend('shelf', async ({ app: _app }) => {
    const names = ['Dates', 'Milk', 'Soup', 'Pear']
    const [dates = '', milk = '', soup = '', pear = ''] = await stored(...names.map((name) => plain(name, name, 80)))
    return { dates, milk, soup, pear }
  })
  .extend(
    'ate',
    ({ app, today, shelf }) =>
      async (
        food: keyof typeof shelf,
        daysAgo: number,
        mealSlot = 'snacks',
        amount = 30,
        unit = 'g',
      ): Promise<void> => {
        const date = addDays(today, -daysAgo)
        await app.ask(diaryEntries.add, { body: { date, mealSlot, foodId: shelf[food], amount, unit } })
      },
  )
  .extend('often', ({ app, today: date }) => async (today = date, meal?: string): Promise<string[]> => {
    const { items } = await app.ask(habits.frequent, { query: { today, meal } })
    return items.map(({ name, times }) => `${times} x ${name}`)
  })
  .extend('amounts', ({ app, shelf }) => async (): Promise<string[]> => {
    const { items } = await app.ask(habits.amounts, { params: { id: shelf.dates } })
    return items.map(({ amount, unit, times }) => `${times} x ${amount} ${unit}`)
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('recent, frequent and amounts', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are none before the first entry', async ({ app, today, shelf }) => {
    const none = { items: [] }
    expect(await app.ask(habits.recent, {})).toEqual(none)
    expect(await app.ask(habits.frequent, { query: { today } })).toEqual(none)
    expect(await app.ask(habits.amounts, { params: { id: shelf.dates } })).toEqual(none)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('recent', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('begin with what was entered last, whatever day it was entered for', async ({ app, ate }) => {
    await ate('milk', 0, 'breakfast', 200)
    await ate('dates', 0)
    await ate('soup', -3, 'dinner', 350)
    await ate('milk', 6, 'dinner', 125)
    const { items } = await app.ask(habits.recent, {})
    expect(items.map(({ name, last }) => [name, last?.amount, last?.mealSlot])).toEqual([
      ['Milk', 125, 'dinner'],
      ['Soup', 350, 'dinner'],
      ['Dates', 30, 'snacks'],
    ])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('frequent', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are the foods of at least two times, the most frequent one first', async ({ ate, often }) => {
    for (const daysAgo of [9, 5, 1]) await ate('dates', daysAgo)
    for (const daysAgo of [8, 2]) await ate('milk', daysAgo, 'breakfast')
    await ate('pear', 4)
    expect(await often()).toEqual(['3 x Dates', '2 x Milk'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('reach back 90 days, and not into the days that are planned', async ({ today, ate, often }) => {
    for (const daysAgo of [90, 91]) await ate('soup', daysAgo, 'dinner')
    for (const daysAgo of [0, -1]) await ate('pear', daysAgo)
    expect(await often()).toEqual([])
    expect(await often(addDays(today, -1))).toEqual(['2 x Soup'])
    expect(await often(addDays(today, 1))).toEqual(['2 x Pear'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are those of one meal for who asks for it', async ({ today, ate, often }) => {
    for (const daysAgo of [3, 2, 1]) await ate('milk', daysAgo, 'breakfast')
    for (const daysAgo of [3, 2]) await ate('milk', daysAgo, 'dinner')
    expect(await often(today, 'dinner')).toEqual(['2 x Milk'])
    expect(await often(today, 'lunch')).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('need a day and a meal that can be', async ({ app }) => {
    expect(await app.refusal(habits.frequent, { query: { today: '2026-02-29' } })).toBe('invalid_date')
    expect(await app.refusal(habits.frequent, { query: { meal: 'second breakfast' } })).toBe('invalid_meal')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('amounts', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are the four of most times, and of as many times the later one', async ({ ate, amounts }) => {
    for (const grams of [25, 50, 25, 50, 25, 15, 35, 45]) await ate('dates', 0, 'snacks', grams)
    expect(await amounts()).toEqual(['3 x 25 g', '2 x 50 g', '1 x 45 g', '1 x 35 g'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are only those that can be logged again', async ({ app, shelf, ate, amounts }) => {
    const body = { foodId: shelf.dates, label: 'handful', quantity: 40, unit: 'g' as const }
    const { serving } = await app.ask(servings.save, { body })
    await ate('dates', 0, 'snacks', 2, `serving:${serving.id}`)
    expect(await amounts()).toEqual([`1 x 2 serving:${serving.id}`])

    await app.ask(servings.remove, { params: { id: serving.id } })
    expect(await amounts()).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are asked of a food that is there', async ({ app }) => {
    for (const id of [crypto.randomUUID(), 'dates'])
      expect(await app.refusal(habits.amounts, { params: { id } })).toBe('not_found')
  })
})
