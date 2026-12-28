import { beforeEach, describe, expect, it } from 'vitest'
import { diary } from '@/contracts/diary'
import { diaryEntries, type Entry } from '@/contracts/diaryEntries'
import { foods } from '@/contracts/foods'
import { recipes } from '@/contracts/recipes'
import { entryAgain } from '@/components/food/entryAgain'
import type { Sent } from '@/core/endpoint'
import { plain, record } from '../../builders/foods'
import { openApp } from '../../support/openApp'
import { stored } from '../../support/person'

const DAY = '2026-10-01'
const NOBODY = '00000000-0000-4000-8000-000000000000'

// a mug of it has 560 kcal
const BUCKWHEAT = record({
  name: 'Buckwheat',
  nutrients: { energy: 350, protein: 12, fat: 3 },
  servings: [{ id: 'mug', label: 'mug', quantity: 160, unit: 'g' }],
  defaultServingId: 'mug',
})

type Input = Sent<typeof diaryEntries.add>['body']

describe('EntryService', () => {
  const app = openApp()
  let buckwheat = ''

  beforeEach(async () => {
    ;[buckwheat = ''] = await stored(BUCKWHEAT)
  })

  async function log(entry: Partial<Input>): Promise<Entry> {
    const body = { date: DAY, mealSlot: 'breakfast', foodId: buckwheat, amount: 1, unit: 'serving', ...entry }
    return (await app.ask(diaryEntries.add, { body })).entry
  }

  function refusalOf(entry: Record<string, unknown>): Promise<string> {
    const body = { date: DAY, mealSlot: 'breakfast', foodId: buckwheat, amount: 1, unit: 'serving', ...entry }
    return app.refusal(diaryEntries.add, { body })
  }

  async function namesOn(date: string): Promise<string[][]> {
    const { meals } = await app.ask(diary.day, { params: { date } })
    return meals
      .filter(({ entries }) => entries.length > 0)
      .map(({ id, entries }) => [id, ...entries.map((e) => e.name)])
  }

  describe('add', () => {
    it('works out the nutrients of a serving', async () => {
      const entry = await log({})

      expect(entry.nutrients.energy).toBeCloseTo(560)
      expect(entry).toMatchObject({ equivalentQuantity: 160, equivalentUnit: 'g', sourceKind: 'search', position: 0 })
      expect(entry.snapshot.license).toBe('CC0-1.0')
    })

    it('keeps a measured zero apart from what nobody knows', async () => {
      const [water] = await stored(record({ name: 'Water', basisUnit: 'ml', nutrients: { energy: 0 } }))
      const { nutrients } = await log({ foodId: water, amount: 500, unit: 'ml' })
      expect(nutrients).toEqual({ energy: 0 })
    })

    it('puts each entry after the last one of its meal', async () => {
      await log({})
      expect((await log({})).position).toBe(1)
      expect((await log({ mealSlot: 'lunch' })).position).toBe(0)
    })

    it('takes numbers that belong to no food, and drops nutrients it does not know', async () => {
      const entry = await log({
        foodId: null,
        custom: { name: '  Wedding cake ', nutrients: { energy: 430, magic: 3 } },
        sourceKind: 'custom',
        estimated: true,
        note: 'two slices',
      })
      expect(entry).toMatchObject({
        foodId: null,
        recipeId: null,
        name: 'Wedding cake',
        nutrients: { energy: 430 },
        estimated: true,
        note: 'two slices',
        snapshot: { source: 'custom', basisUnit: 'serving' },
      })
      expect(entry.nutrients).not.toHaveProperty('magic')
    })

    it.each([
      ['a unit that needs a density', { amount: 100, unit: 'ml' }, 'needs_density'],
      ['a unit it does not know', { unit: 'stones' }, 'unknown_unit'],
      ['a portion the food does not have', { unit: 'serving:odd' }, 'no_serving'],
      ['a meal the person does not have', { mealSlot: 'brunch' }, 'unknown_meal'],
      ['nothing to log', { foodId: null }, 'nothing_to_log'],
      ['a food that is not there', { foodId: NOBODY }, 'not_found'],
      ['a recipe that is not there', { foodId: null, recipeId: NOBODY }, 'not_found'],
      ['an amount of 0', { amount: 0 }, 'invalid_input'],
      ['an amount above 100000', { amount: 100_001 }, 'invalid_input'],
      ['a note of 501 letters', { note: 'x'.repeat(501) }, 'invalid_input'],
      ['a source of the past', { sourceKind: 'ai_photo' }, 'invalid_input'],
    ])('refuses %s', async (_what, entry, code) => {
      expect(await refusalOf(entry)).toBe(code)
    })

    it('takes an amount of exactly 100000 and a note of 500 letters', async () => {
      const entry = await log({ amount: 100_000, unit: 'g', note: 'x'.repeat(500) })
      expect(entry.nutrients.energy).toBeCloseTo(350_000)
    })
  })

  describe('change', () => {
    async function change(id: string, body: Sent<typeof diaryEntries.change>['body']): Promise<Entry> {
      return (await app.ask(diaryEntries.change, { params: { id }, body })).entry
    }

    it('works a new amount out from the copy, not from the food of today', async () => {
      const { id } = await log({})
      await stored({ ...BUCKWHEAT, nutrients: { energy: 341 } })

      const changed = await change(id, { amount: 2 })

      expect(changed.nutrients.energy).toBeCloseTo(1120)
      expect(changed.snapshot.nutrients.energy).toBe(350)
      expect((await log({ amount: 100, unit: 'g' })).nutrients.energy).toBe(341)
    })

    it('leaves alone what is not sent', async () => {
      const before = await log({ note: 'warm', estimated: true })
      const { updatedAt: _updatedAt, ...after } = await change(before.id, { mealSlot: 'lunch', date: '2026-10-02' })
      expect({ ...before, mealSlot: 'lunch', date: '2026-10-02' }).toMatchObject(after)
    })

    it('forgets a note that is sent as null', async () => {
      const { id } = await log({ note: 'warm' })
      expect((await change(id, { note: null })).note).toBeNull()
    })

    it('refuses an unknown meal and an unknown unit, and changes nothing', async () => {
      const { id } = await log({})
      expect(await app.refusal(diaryEntries.change, { params: { id }, body: { mealSlot: 'brunch' } })).toBe(
        'unknown_meal',
      )
      expect(await app.refusal(diaryEntries.change, { params: { id }, body: { unit: 'stones' } })).toBe('unknown_unit')
      expect(await namesOn(DAY)).toEqual([['breakfast', 'Buckwheat']])
    })
  })

  describe('duplicate', () => {
    it('stands beside the original, or in the meal and on the day asked for', async () => {
      const { id } = await log({})
      const { entry: twin } = await app.ask(diaryEntries.duplicate, { params: { id }, body: {} })
      expect(twin).toMatchObject({ date: DAY, mealSlot: 'breakfast', position: 1, sourceKind: 'copy' })

      const { entry: snack } = await app.ask(diaryEntries.duplicate, {
        params: { id },
        body: { date: '2026-10-02', mealSlot: 'snacks' },
      })
      expect(snack).toMatchObject({ date: '2026-10-02', mealSlot: 'snacks', position: 0, sourceKind: 'copy' })
    })

    it('refuses an unknown meal', async () => {
      const { id } = await log({})
      expect(await app.refusal(diaryEntries.duplicate, { params: { id }, body: { mealSlot: 'brunch' } })).toBe(
        'unknown_meal',
      )
    })
  })

  describe('copy', () => {
    const NEXT_DAY = '2026-10-02'

    // 560 + 150 + 430 kcal
    beforeEach(async () => {
      const [yogurt] = await stored(plain('yogurt', 'Yogurt', 60))
      await log({})
      await log({ foodId: yogurt, amount: 250, unit: 'g' })
      await log({ mealSlot: 'snacks', foodId: null, custom: { name: 'Wedding cake', nutrients: { energy: 430 } } })
    })

    it('brings a meal to the table of another one', async () => {
      const body = { fromDate: DAY, fromMeal: 'breakfast', toDate: NEXT_DAY, toMeal: 'lunch' }
      const { entries } = await app.ask(diaryEntries.copy, { body })
      expect(entries.map(({ sourceKind }) => sourceKind)).toEqual(['copy', 'copy'])
      expect(await namesOn(NEXT_DAY)).toEqual([['lunch', 'Buckwheat', 'Yogurt']])
    })

    it('brings a day whole, each thing into its own meal', async () => {
      await app.ask(diaryEntries.copy, { body: { fromDate: DAY, toDate: NEXT_DAY } })
      expect(await namesOn(NEXT_DAY)).toEqual(await namesOn(DAY))
      const { totals } = await app.ask(diary.day, { params: { date: NEXT_DAY } })
      expect(totals.food).toMatchObject({ count: 3, totals: { energy: 1140 } })
    })

    it('has nothing to bring from a day without entries', async () => {
      const body = { fromDate: '2026-08-15', toDate: NEXT_DAY }
      expect(await app.ask(diaryEntries.copy, { body })).toEqual({ entries: [] })
      expect(await namesOn(NEXT_DAY)).toEqual([])
    })

    it('needs a meal the person has', async () => {
      const body = { fromDate: DAY, toDate: NEXT_DAY, toMeal: 'supper' }
      expect(await app.refusal(diaryEntries.copy, { body })).toBe('unknown_meal')
    })
  })

  describe('undo of a removed entry', () => {
    async function removedAndBack(entry: Entry): Promise<Entry> {
      await app.ask(diaryEntries.remove, { params: { id: entry.id } })
      return (await app.ask(diaryEntries.add, { body: entryAgain(entry) })).entry
    }

    it('brings its own numbers back, not those its food has by now', async () => {
      const label = { name: 'Flour', basisUnit: 'g' as const, nutrients: { energy: 250 } }
      const { food } = await app.ask(foods.save, { body: label })
      const flour = await log({ foodId: food.id, amount: 200, unit: 'g' })
      await app.ask(foods.update, { params: { id: food.id }, body: { ...label, nutrients: { energy: 350 } } })

      const back = await removedAndBack(flour)

      expect(back.nutrients.energy).toBeCloseTo(500)
      expect(back.snapshot).toEqual(flour.snapshot)
      expect(back.foodId).toBe(food.id)
    })

    it('does the same for a portion of a recipe that changed', async () => {
      const dish = { name: 'Porridge', servings: 1, ingredients: [{ foodId: buckwheat, amount: 100, unit: 'g' }] }
      const { recipe } = await app.ask(recipes.create, { body: dish })
      const portion = await log({ foodId: null, recipeId: recipe.id, amount: 1, unit: 'serving' })
      await app.ask(recipes.change, { params: { id: recipe.id }, body: { ...dish, servings: 2 } })

      const back = await removedAndBack(portion)

      expect(back.nutrients.energy).toBeCloseTo(350)
      expect(back).toMatchObject({ recipeId: recipe.id, snapshot: portion.snapshot })
    })

    it('keeps what a loose copy has no place for: the flags and the density', async () => {
      const oil = record({
        name: 'Cod liver oil',
        basisUnit: 'ml',
        nutrients: { energy: 830, vitamin_d: 230 },
        nutrientFlags: { vitamin_d: 'estimated' },
        density: 0.92,
      })
      const [foodId] = await stored(oil)
      const spoon = await log({ foodId, amount: 9.2, unit: 'g' })
      const back = await removedAndBack({ ...spoon, foodId: null })
      expect(back).toMatchObject({ foodId: null, nutrientFlags: spoon.nutrientFlags, snapshot: { density: 0.92 } })
      // 10 ml
      expect(back.nutrients.energy).toBeCloseTo(83)
    })
  })

  it('forgets a removed entry, and says so when it is removed twice', async () => {
    const { id } = await log({})
    await app.ask(diaryEntries.remove, { params: { id } })

    expect(await namesOn(DAY)).toEqual([])
    expect(await app.refusal(diaryEntries.remove, { params: { id } })).toBe('not_found')
  })

  it.each([NOBODY, 'not-an-id'])('finds nothing under the id %s', async (id) => {
    expect(await app.refusal(diaryEntries.change, { params: { id }, body: { amount: 1 } })).toBe('not_found')
    expect(await app.refusal(diaryEntries.remove, { params: { id } })).toBe('not_found')
    expect(await app.refusal(diaryEntries.duplicate, { params: { id }, body: {} })).toBe('not_found')
  })
})
