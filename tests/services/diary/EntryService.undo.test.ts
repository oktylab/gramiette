import { describe, expect } from 'vitest'
import { diaryEntries, type Entry } from '@/contracts/diaryEntries'
import { foods } from '@/contracts/foods'
import { recipes } from '@/contracts/recipes'
import type { Sent } from '@/core/endpoint'
import { record } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it/entries'
import { stored } from '../../plugins/person'

type What = Pick<Sent<typeof diaryEntries.add>['body'], 'foodId' | 'recipeId' | 'snapshot'>

/** `removedAndBack(entry, what)`: the one that Undo made of it, as the food, the recipe or the loose copy `what` */
const it = base.extend('removedAndBack', ({ app }) => async (entry: Entry, what: What): Promise<Entry> => {
  await app.ask(diaryEntries.remove, { params: { id: entry.id } })
  const { date, mealSlot, amount, unit, snapshot: kept } = entry
  const body = { date, mealSlot, amount, unit, sourceKind: 'copy' as const, kept, ...what }
  return (await app.ask(diaryEntries.add, { body })).entry
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('add, to undo a removal', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('brings its own numbers back, not those its food has by now', async ({ app, log, removedAndBack }) => {
    const label = { name: 'Flour', basisUnit: 'g' as const, nutrients: { energy: 250 } }
    const { food } = await app.ask(foods.save, { body: label })
    const flour = await log({ foodId: food.id, amount: 200, unit: 'g' })
    await app.ask(foods.update, { params: { id: food.id }, body: { ...label, nutrients: { energy: 350 } } })

    const back = await removedAndBack(flour, { foodId: food.id })

    expect(back.nutrients.energy).toBeCloseTo(500)
    expect(back.snapshot).toEqual(flour.snapshot)
    expect(back.foodId).toBe(food.id)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does the same for a portion of a recipe that changed', async ({ app, foodId, log, removedAndBack }) => {
    const dish = { name: 'Porridge', servings: 1, ingredients: [{ foodId, amount: 100, unit: 'g' }] }
    const { recipe } = await app.ask(recipes.save, { body: dish })
    const portion = await log({ foodId: null, recipeId: recipe.id, amount: 1, unit: 'serving' })
    await app.ask(recipes.change, { params: { id: recipe.id }, body: { ...dish, servings: 2 } })

    const back = await removedAndBack(portion, { recipeId: recipe.id })

    expect(back.nutrients.energy).toBeCloseTo(350)
    expect(back).toMatchObject({ recipeId: recipe.id, snapshot: portion.snapshot })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps what a loose copy has no place for: the flags and the density', async ({ log, removedAndBack }) => {
    const oil = record({
      name: 'Cod liver oil',
      basisUnit: 'ml',
      nutrients: { energy: 830, vitamin_d: 230 },
      nutrientFlags: { vitamin_d: 'estimated' },
      density: 0.92,
    })
    const [foodId] = await stored(oil)
    const spoon = await log({ foodId, amount: 9.2, unit: 'g' })
    const loose = { name: 'Cod liver oil', source: 'usda', basisUnit: 'ml' as const, nutrients: { energy: 830 } }
    const back = await removedAndBack(spoon, { snapshot: loose })
    expect(back).toMatchObject({ foodId: null, nutrientFlags: spoon.nutrientFlags, snapshot: { density: 0.92 } })
    // 10 ml
    expect(back.nutrients.energy).toBeCloseTo(83)
  })
})
