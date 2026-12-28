import { beforeEach, describe, expect, it } from 'vitest'
import { diaryEntries } from '@/contracts/diaryEntries'
import { habits } from '@/contracts/habits'
import { servings } from '@/contracts/servings'
import { addDays } from '@/domain/days'
import { plain } from '../../builders/foods'
import { openApp } from '../../support/openApp'
import { stored } from '../../support/person'

const TODAY = '2026-06-20'
type Shelf = Record<'dates' | 'milk' | 'soup' | 'pear', string>

describe('the habits of a person', () => {
  const app = openApp()
  let shelf: Shelf = { dates: '', milk: '', soup: '', pear: '' }

  beforeEach(async () => {
    const names = ['Dates', 'Milk', 'Soup', 'Pear']
    const [dates = '', milk = '', soup = '', pear = ''] = await stored(...names.map((name) => plain(name, name, 80)))
    shelf = { dates, milk, soup, pear }
  })

  const ate = (food: keyof Shelf, daysAgo: number, mealSlot = 'snacks', amount = 30, unit = 'g'): Promise<unknown> =>
    app.ask(diaryEntries.add, {
      body: { date: addDays(TODAY, -daysAgo), mealSlot, foodId: shelf[food], amount, unit },
    })

  it('are none before the first entry', async () => {
    const none = { items: [] }
    expect(await app.ask(habits.recent, {})).toEqual(none)
    expect(await app.ask(habits.frequent, { query: { today: TODAY } })).toEqual(none)
    expect(await app.ask(habits.amounts, { params: { id: shelf.dates } })).toEqual(none)
  })

  it('begin with what was entered last, whatever day it was entered for', async () => {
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

  describe('in what is eaten often', () => {
    const often = async (today = TODAY, meal?: string): Promise<string[]> => {
      const { items } = await app.ask(habits.frequent, { query: { today, meal } })
      return items.map(({ name, times }) => `${times} x ${name}`)
    }

    it('are the foods of at least two times, the most frequent one first', async () => {
      for (const daysAgo of [9, 5, 1]) await ate('dates', daysAgo)
      for (const daysAgo of [8, 2]) await ate('milk', daysAgo, 'breakfast')
      await ate('pear', 4)
      expect(await often()).toEqual(['3 x Dates', '2 x Milk'])
    })

    it('reach back 90 days, and not into the days that are planned', async () => {
      for (const daysAgo of [90, 91]) await ate('soup', daysAgo, 'dinner')
      for (const daysAgo of [0, -1]) await ate('pear', daysAgo)
      expect(await often()).toEqual([])
      expect(await often(addDays(TODAY, -1))).toEqual(['2 x Soup'])
      expect(await often(addDays(TODAY, 1))).toEqual(['2 x Pear'])
    })

    it('are those of one meal for who asks for it', async () => {
      for (const daysAgo of [3, 2, 1]) await ate('milk', daysAgo, 'breakfast')
      for (const daysAgo of [3, 2]) await ate('milk', daysAgo, 'dinner')
      expect(await often(TODAY, 'dinner')).toEqual(['2 x Milk'])
      expect(await often(TODAY, 'lunch')).toEqual([])
    })

    it('need a day and a meal that can be', async () => {
      expect(await app.refusal(habits.frequent, { query: { today: '2026-02-29' } })).toBe('invalid_date')
      expect(await app.refusal(habits.frequent, { query: { meal: 'second breakfast' } })).toBe('invalid_meal')
    })
  })

  describe('in the amounts of a food', () => {
    const amounts = async (): Promise<string[]> => {
      const { items } = await app.ask(habits.amounts, { params: { id: shelf.dates } })
      return items.map(({ amount, unit, times }) => `${times} x ${amount} ${unit}`)
    }

    it('are the four of most times, and of as many times the later one', async () => {
      for (const grams of [25, 50, 25, 50, 25, 15, 35, 45]) await ate('dates', 0, 'snacks', grams)
      expect(await amounts()).toEqual(['3 x 25 g', '2 x 50 g', '1 x 45 g', '1 x 35 g'])
    })

    it('are only those that can be logged again', async () => {
      const body = { foodId: shelf.dates, label: 'handful', quantity: 40, unit: 'g' as const }
      const { serving } = await app.ask(servings.save, { body })
      await ate('dates', 0, 'snacks', 2, `serving:${serving.id}`)
      expect(await amounts()).toEqual([`1 x 2 serving:${serving.id}`])

      await app.ask(servings.remove, { params: { id: serving.id } })
      expect(await amounts()).toEqual([])
    })

    it('are asked of a food that is there', async () => {
      for (const id of [crypto.randomUUID(), 'dates'])
        expect(await app.refusal(habits.amounts, { params: { id } })).toBe('not_found')
    })
  })
})
