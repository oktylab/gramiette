import { sql } from 'drizzle-orm'
import { beforeEach, describe, expect, it } from 'vitest'
import { diary } from '@/contracts/diary'
import { diaryEntries, type Entry } from '@/contracts/diaryEntries'
import { recipes } from '@/contracts/recipes'
import { type SavedMeal, savedMeals } from '@/contracts/savedMeals'
import { openScope } from '@/entrypoints/api/database'
import { plain, record } from '../../builders/foods'
import { openApp } from '../../support/openApp'
import { stored } from '../../support/person'

const DAY = '2026-12-07'
const NOBODY = '00000000-0000-4000-8000-000000000000'

describe('SavedMealService', () => {
  const app = openApp()

  async function log(name: string, energy = 100): Promise<string> {
    const { entry } = await app.ask(diaryEntries.add, {
      body: { date: DAY, mealSlot: 'lunch', custom: { name, nutrients: { energy } }, amount: 1, unit: 'serving' },
    })
    return entry.id
  }

  async function save(name: string, entryIds: string[]): Promise<SavedMeal> {
    return (await app.ask(savedMeals.save, { body: { name, entryIds } })).meal
  }

  async function lunchOn(date: string): Promise<Entry[]> {
    const { meals } = await app.ask(diary.day, { params: { date } })
    return meals.find(({ id }) => id === 'lunch')?.entries ?? []
  }

  it('lists nothing when nobody saved a meal', async () => {
    expect(await app.ask(savedMeals.list, {})).toEqual({ items: [] })
  })

  it('saves entries as one meal, with their sum', async () => {
    const meal = await save('  Usual lunch ', [await log('Soup', 300), await log('Bread', 150)])

    const { items } = await app.ask(savedMeals.list, {})
    expect(items).toMatchObject([
      { id: meal.id, name: 'Usual lunch', totals: { totals: { energy: 450 }, count: 2 }, last: { mealSlot: 'lunch' } },
    ])
  })

  it('is a least when a recipe in it has a food without calories', async () => {
    const [rice = '', sauce = ''] = await stored(
      plain('r', 'Rice', 130),
      record({ name: 'Sauce', nutrients: { fat: 1 } }),
    )
    const grams = (foodId: string): { foodId: string; amount: number; unit: string } => ({
      foodId,
      amount: 100,
      unit: 'g',
    })
    const body = { name: 'Rice and sauce', servings: 1, ingredients: [grams(rice), grams(sauce)] }
    const { recipe } = await app.ask(recipes.create, { body })
    const portion = { date: DAY, mealSlot: 'lunch', recipeId: recipe.id, amount: 1, unit: 'serving' }
    const { entry } = await app.ask(diaryEntries.add, { body: portion })
    await save('Usual lunch', [entry.id, await log('Bread', 150)])

    const sum = { totals: { energy: 280 }, flags: { energy: 'partial' }, count: 2 }
    expect((await app.ask(savedMeals.list, {})).items).toMatchObject([{ totals: sum }])
    const { meals, totals } = await app.ask(diary.day, { params: { date: DAY } })
    expect(meals.find(({ id }) => id === 'lunch')?.subtotal).toMatchObject(sum)
    expect(totals.combined).toMatchObject(sum)
  })

  it('keeps the order its foods are shown in', async () => {
    const names = ['Rice', 'Beans', 'Tuna', 'Corn', 'Oil', 'Lemon']
    const entryIds: string[] = []
    for (const name of names) entryIds.push(await log(name))
    // a changed row is stored last, and with statistics the table is read as it is stored
    await app.ask(diaryEntries.change, { params: { id: entryIds[0] ?? '' }, body: { amount: 2 } })
    const { db } = await openScope()
    await db.execute(sql`analyze diary_entries`)

    const { items } = await save('Bowl', entryIds)
    expect(items.map(({ name }) => name)).toEqual(names)
  })

  it('counts as eaten where it was made from and where it is logged', async () => {
    const meal = await save('Usual lunch', [await log('Soup'), await log('Bread')])
    expect((await lunchOn(DAY)).map(({ savedMealId }) => savedMealId)).toEqual([meal.id, meal.id])

    const { entries } = await app.ask(savedMeals.log, {
      params: { id: meal.id },
      body: { date: '2026-12-12', mealSlot: 'lunch' },
    })

    // the day says the same of them, and their pictures
    expect(await lunchOn('2026-12-12')).toMatchObject(entries)
    expect(entries).toMatchObject([
      { name: 'Soup', position: 0, savedMealId: meal.id, sourceKind: 'saved_meal', nutrients: { energy: 100 } },
      { name: 'Bread', position: 1, savedMealId: meal.id, sourceKind: 'saved_meal', nutrients: { energy: 100 } },
    ])
    const { items } = await app.ask(savedMeals.list, {})
    expect(items[0]?.last).toEqual({ amount: 1, unit: 'serving', mealSlot: 'lunch', at: entries[0]?.createdAt })
  })

  it.each([
    ['an entry that is not there', { name: 'Nothing', entryIds: [NOBODY] }, 'not_found'],
    ['no entries', { name: 'Nothing', entryIds: [] }, 'invalid_input'],
    ['more than 40 entries', { name: 'A lot', entryIds: Array.from({ length: 41 }, () => NOBODY) }, 'invalid_input'],
    ['an empty name', { name: '  ', entryIds: [NOBODY] }, 'invalid_input'],
    ['a name of 81 letters', { name: 'x'.repeat(81), entryIds: [NOBODY] }, 'invalid_input'],
  ])('refuses to save %s', async (_what, body, code) => {
    expect(await app.refusal(savedMeals.save, { body })).toBe(code)
  })

  it('refuses to log a meal into one the person does not have', async () => {
    const { id } = await save('Usual lunch', [await log('Soup')])
    const body = { date: DAY, mealSlot: 'brunch' }
    expect(await app.refusal(savedMeals.log, { params: { id }, body })).toBe('unknown_meal')
  })

  it.each([NOBODY, 'not-an-id'])('finds nothing under the id %s', async (id) => {
    expect(await app.refusal(savedMeals.remove, { params: { id } })).toBe('not_found')
    expect(await app.refusal(savedMeals.log, { params: { id }, body: { date: DAY, mealSlot: 'lunch' } })).toBe(
      'not_found',
    )
  })

  describe('a deleted meal', () => {
    let id = ''

    beforeEach(async () => {
      ;({ id } = await save('Soup day', [await log('Soup', 300)]))
    })

    const remove = async (): Promise<SavedMeal> => (await app.ask(savedMeals.remove, { params: { id } })).undo.meal

    it('leaves its entries where they are, without the link', async () => {
      await app.ask(savedMeals.remove, { params: { id } })

      expect(await app.ask(savedMeals.list, {})).toEqual({ items: [] })
      expect(await lunchOn(DAY)).toMatchObject([{ name: 'Soup', savedMealId: null }])
      expect(await app.refusal(savedMeals.remove, { params: { id } })).toBe('not_found')
    })

    it('comes back with its foods and its entries, once', async () => {
      const list = await app.ask(savedMeals.list, {})
      const lunch = await lunchOn(DAY)
      const { undo } = await app.ask(savedMeals.remove, { params: { id } })

      await app.ask(savedMeals.restore, { body: undo })
      await app.ask(savedMeals.restore, { body: undo })

      expect(await app.ask(savedMeals.list, {})).toEqual(list)
      expect(await lunchOn(DAY)).toEqual(lunch)
    })

    it('leaves an entry with the meal it became in the meantime', async () => {
      const { undo } = await app.ask(savedMeals.remove, { params: { id } })
      const other = await save('Another', undo.entryIds)
      await app.ask(savedMeals.restore, { body: undo })
      expect((await lunchOn(DAY))[0]?.savedMealId).toBe(other.id)
    })

    it('refuses to bring back what no deletion answered', async () => {
      const meal = await remove()
      for (const body of [
        {},
        { meal: { id: meal.id }, entryIds: [] },
        { meal: { ...meal, id: 'x' }, entryIds: [] },
        { meal: { ...meal, name: 7 }, entryIds: [] },
        { meal: { ...meal, items: [{ name: 'Soup' }] }, entryIds: [] },
        { meal, entryIds: ['x'] },
      ])
        expect(await app.refusal(savedMeals.restore, { body })).toBe('invalid_input')
      expect(await app.ask(savedMeals.list, {})).toEqual({ items: [] })
    })
  })
})
