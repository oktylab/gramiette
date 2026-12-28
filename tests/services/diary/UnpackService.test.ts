import { beforeEach, describe, expect, it } from 'vitest'
import { diary, type DiaryDay } from '@/contracts/diary'
import { diaryEntries, type Entry, type Unpacked } from '@/contracts/diaryEntries'
import { recipes } from '@/contracts/recipes'
import type { Sent } from '@/core/endpoint'
import { plain } from '../../builders/foods'
import { openApp } from '../../support/openApp'
import { stored } from '../../support/person'

const DAY = '2026-12-07'
const NOBODY = '00000000-0000-4000-8000-000000000000'

type Input = Sent<typeof diaryEntries.add>['body']
type Lunch = DiaryDay['meals'][number]

describe('UnpackService', () => {
  const app = openApp()
  let rice = ''
  let egg = ''
  let chili = ''

  beforeEach(async () => {
    const [riceId = '', beans = '', eggId = ''] = await stored(
      plain('r', 'Rice', 130),
      plain('b', 'Beans', 110),
      plain('e', 'Egg', 70, {
        basisUnit: 'serving',
        servings: [{ id: 'one', label: 'egg', quantity: 1, unit: 'serving' }],
        defaultServingId: 'one',
      }),
    )
    rice = riceId
    egg = eggId
    chili = await saveRecipe({
      name: 'Rice and beans',
      servings: 4,
      ingredients: [
        { foodId: rice, amount: 600, unit: 'g' },
        { foodId: beans, amount: 400, unit: 'g' },
      ],
    })
  })

  async function saveRecipe(body: Sent<typeof recipes.create>['body']): Promise<string> {
    return (await app.ask(recipes.create, { body })).recipe.id
  }

  async function eat(entry: Partial<Input>): Promise<Entry> {
    const body = { date: DAY, mealSlot: 'lunch', amount: 1, unit: 'serving', sourceKind: 'recipe' as const, ...entry }
    return (await app.ask(diaryEntries.add, { body })).entry
  }

  const quick = (name: string): Promise<Entry> =>
    eat({ custom: { name, nutrients: { energy: 10 } }, sourceKind: 'custom' })

  async function lunch(): Promise<Lunch> {
    const { meals } = await app.ask(diary.day, { params: { date: DAY } })
    const found = meals.find(({ id }) => id === 'lunch')
    if (!found) throw new Error('there is always a lunch')
    return found
  }

  const unpack = ({ id }: Entry): Promise<Unpacked> => app.ask(diaryEntries.unpack, { params: { id } })

  const undoOf = ({ was, entries }: Unpacked): Sent<typeof diaryEntries.pack>['body'] => {
    if (was.snapshot.source !== 'recipe' || !was.snapshot.recipeId) throw new Error('only a recipe was unpacked')
    const { recipeId } = was.snapshot
    const snapshot = { ...was.snapshot, foodId: null, recipeId, source: 'recipe' as const, packageQuantity: null }
    return { was: { ...was, snapshot }, entryIds: entries.map(({ id }) => id) }
  }

  describe('unpack', () => {
    it('puts the ingredients of the portion eaten in its place, and the day adds up to the same', async () => {
      await quick('Before')
      const entry = await eat({ recipeId: chili, amount: 2, note: 'at work', estimated: true })
      await quick('After')
      const total = (await lunch()).subtotal.totals.energy ?? 0

      await unpack(entry)

      const { entries, subtotal } = await lunch()
      // two of four portions: half
      expect(entries.map(({ name, amount, unit }) => [name, amount, unit])).toEqual([
        ['Before', 1, 'serving'],
        ['Rice', 300, 'g'],
        ['Beans', 200, 'g'],
        ['After', 1, 'serving'],
      ])
      expect(entries[1]).toMatchObject({ foodId: rice, recipeId: null, note: 'at work', estimated: true })
      expect(entries[2]?.note).toBeNull()
      expect(total).toBeCloseTo(630)
      expect(subtotal.totals.energy).toBeCloseTo(total)
    })

    it('scales by weight', async () => {
      const { entries } = await unpack(await eat({ recipeId: chili, amount: 100, unit: 'g' }))
      expect(entries.map(({ amount }) => amount)).toEqual([60, 40])
    })

    it('scales by portions when the recipe has no weight', async () => {
      const omelette = await saveRecipe({
        name: 'Omelette',
        servings: 3,
        ingredients: [{ foodId: egg, amount: 6, unit: 'serving' }],
      })
      const { entries } = await unpack(await eat({ recipeId: omelette, amount: 1.5 }))
      expect(entries.map(({ amount, nutrients }) => [amount, nutrients.energy])).toEqual([[3, 210]])
    })

    it('opens one level: a recipe inside stays a recipe, and opens in turn', async () => {
      const bowl = await saveRecipe({
        name: 'Bowl',
        servings: 2,
        ingredients: [
          { ingredientRecipeId: chili, amount: 500, unit: 'g' },
          { foodId: egg, amount: 2, unit: 'serving' },
        ],
      })
      const { entries } = await unpack(await eat({ recipeId: bowl }))
      expect(entries.map(({ name, amount, recipeId }) => [name, amount, recipeId])).toEqual([
        ['Rice and beans', 250, chili],
        ['Egg', 1, null],
      ])

      for (const inner of entries.filter(({ recipeId }) => recipeId === chili)) await unpack(inner)
      expect((await lunch()).entries.map(({ name, amount }) => [name, amount])).toEqual([
        ['Rice', 150],
        ['Beans', 100],
        ['Egg', 1],
      ])
    })

    it('refuses a food and a deleted recipe, and leaves the day alone', async () => {
      const food = await eat({ foodId: rice, amount: 100, unit: 'g', sourceKind: 'search' })
      const gone = await eat({ recipeId: chili })
      await app.ask(recipes.remove, { params: { id: chili } })

      expect(await app.refusal(diaryEntries.unpack, { params: { id: food.id } })).toBe('not_a_recipe')
      expect(await app.refusal(diaryEntries.unpack, { params: { id: gone.id } })).toBe('recipe_deleted')
      expect((await lunch()).entries).toHaveLength(2)
    })

    it.each([NOBODY, 'not-an-id'])('finds nothing under the id %s', async (id) => {
      expect(await app.refusal(diaryEntries.unpack, { params: { id } })).toBe('not_found')
    })
  })

  describe('pack', () => {
    it('puts back the very entry, with the numbers it was logged with, once', async () => {
      await quick('Before')
      const entry = await eat({ recipeId: chili, amount: 1.5, note: 'at work' })
      await quick('After')
      const before = await lunch()
      const undo = undoOf(await unpack(entry))
      // the recipe changes in between: what was eaten did not
      await app.ask(recipes.change, {
        params: { id: chili },
        body: { name: 'Other', servings: 1, ingredients: [{ foodId: egg, amount: 1, unit: 'serving' }] },
      })

      await app.ask(diaryEntries.pack, { body: undo })

      const withoutPlace = (entries: Entry[]): Entry[] =>
        entries.map((each) => ({ ...each, position: 0, updatedAt: '' }))
      expect(withoutPlace((await lunch()).entries)).toEqual(withoutPlace(before.entries))

      expect(await app.refusal(diaryEntries.pack, { body: undo })).toBe('not_found')
      expect((await lunch()).entries).toHaveLength(3)
    })

    it('works when the recipe is gone since', async () => {
      const entry = await eat({ recipeId: chili })
      const undo = undoOf(await unpack(entry))
      await app.ask(recipes.remove, { params: { id: chili } })

      await app.ask(diaryEntries.pack, { body: undo })

      const { entries, subtotal } = await lunch()
      expect(entries).toMatchObject([{ id: entry.id, name: 'Rice and beans', recipeId: null }])
      expect(subtotal.totals.energy).toBeCloseTo(305)
    })

    it('refuses what unpacking never answered, and leaves the day alone', async () => {
      const entry = await eat({ recipeId: chili })
      const stays = await quick('Stays')
      const { was, entryIds } = undoOf(await unpack(entry))
      const { entries } = await lunch()

      const refusal = (body: object): Promise<string> => app.refusal(diaryEntries.pack, { body })
      const oddSnapshot = { ...was.snapshot, nutrients: { energy: 'a lot' } }
      expect(await refusal({ was, entryIds: [] })).toBe('invalid_input')
      expect(await refusal({ was: { ...was, amount: -1 }, entryIds })).toBe('invalid_input')
      expect(await refusal({ was: { ...was, snapshot: oddSnapshot }, entryIds })).toBe('invalid_input')
      expect(await refusal({ was: { ...was, id: stays.id }, entryIds })).toBe('meal_changed')
      expect((await lunch()).entries).toEqual(entries)
    })
  })

  describe('a recipe from a meal', () => {
    it('stands where its foods stood, between the others, and changes no sum', async () => {
      const kept = await quick('Olives')
      const riceToday = await eat({ foodId: rice, amount: 150, unit: 'g', sourceKind: 'search' })
      const eggsToday = await eat({ foodId: egg, amount: 3, sourceKind: 'search' })
      const last = await quick('Espresso')
      // 10 + 1.5 x 130 + 3 x 70 + 10
      expect((await lunch()).subtotal.totals.energy).toBe(425)

      const { recipe } = await app.ask(recipes.create, {
        body: {
          name: 'Omurice',
          servings: 1,
          ingredients: [
            { foodId: rice, amount: 150, unit: 'g' },
            { foodId: egg, amount: 3, unit: 'serving' },
          ],
          replace: { date: DAY, mealSlot: 'lunch', entryIds: [riceToday.id, eggsToday.id] },
        },
      })

      const { entries, subtotal } = await lunch()
      expect(entries.map(({ id }) => id)).toEqual([kept.id, expect.any(String), last.id])
      expect(entries[1]).toMatchObject({ name: 'Omurice', recipeId: recipe.id, sourceKind: 'recipe', amount: 1 })
      expect(subtotal.totals.energy).toBeCloseTo(425)
    })

    it('saves nothing when the meal changed', async () => {
      const { id } = await quick('Olives')
      const known = await app.ask(recipes.list, {})
      const refusal = (replace: object): Promise<string> =>
        app.refusal(recipes.create, {
          body: { name: 'X', servings: 1, ingredients: [{ foodId: rice, amount: 100, unit: 'g' }], replace },
        })
      expect(await refusal({ date: DAY, mealSlot: 'lunch', entryIds: [id, NOBODY] })).toBe('meal_changed')
      expect(await refusal({ date: DAY, mealSlot: 'dinner', entryIds: [id] })).toBe('meal_changed')
      expect(await app.ask(recipes.list, {})).toEqual(known)
      expect((await lunch()).entries).toMatchObject([{ id }])
    })
  })
})
