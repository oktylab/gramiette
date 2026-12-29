import { describe, expect } from 'vitest'
import { favourites } from '@/contracts/favourites'
import { foods } from '@/contracts/foods'
import { recipes } from '@/contracts/recipes'
import { plain } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it'
import { eaten, owner, stored } from '../../plugins/person'
import { EntryInput } from '@/contracts/diaryEntries'
import { EntryService } from '@/services/diary/EntryService'

/** `oats`: their id in the catalogue */
const it = base.extend('oats', async ({ app: _app }) => {
  const [id = ''] = await stored(plain('1', 'Oats, rolled', 379))
  return id
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('last, how a food or a recipe was logged', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes with search results and favourites, and is null for a food never logged', async ({ app, oats }) => {
    const [instant = ''] = await stored(plain('3', 'Oats, instant', 379))
    await eaten(oats, { amount: 55, mealSlot: 'dinner' })
    for (const foodId of [oats, instant]) await app.ask(favourites.save, { params: { foodId } })
    const found = await app.ask(foods.list, { query: { q: 'oats' } })
    const starred = await app.ask(favourites.list, {})
    for (const { items } of [found, starred])
      expect(Object.fromEntries(items.map(({ id, last }) => [id, last]))).toMatchObject({
        [oats]: { amount: 55, unit: 'g', mealSlot: 'dinner' },
        [instant]: null,
      })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes with recipes', async ({ app, oats }) => {
    const input = { name: 'Porridge', servings: 2, ingredients: [{ foodId: oats, amount: 80, unit: 'g' }] }
    const { recipe } = await app.ask(recipes.save, { body: input })
    const last = async (): Promise<unknown> => (await app.ask(recipes.list, {})).items[0]?.last
    expect(await last()).toBeNull()

    const { scope, user } = await owner()
    const use = { recipeId: recipe.id, amount: 1.5, unit: 'serving:portion', mealSlot: 'lunch' }
    const { createdAt } = await scope
      .use(EntryService)
      .add(user, EntryInput.parse({ ...use, date: '2026-12-01', sourceKind: 'recipe' }))
    expect(await last()).toEqual({ amount: 1.5, unit: 'serving:portion', mealSlot: 'lunch', at: createdAt })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes with saved meals, for the meal as a whole and not for one of its foods', async ({ app, oats }) => {
    const [rice = ''] = await stored(plain('2', 'Rice, white', 379))
    const eatenBefore = [await eaten(oats, { amount: 80 }), await eaten(rice, { amount: 50 })]
    const body = { name: 'Usual', entryIds: eatenBefore.map(({ id }) => id) }
    const { recipe: meal } = await app.ask(recipes.saveEaten, { body })
    await app.ask(recipes.logFoods, { params: { id: meal.id }, body: { date: '2026-12-01', mealSlot: 'snacks' } })
    const last = (await app.ask(recipes.list, {})).items[0]?.last
    expect(last).toMatchObject({ amount: 1, unit: 'serving', mealSlot: 'snacks' })
    expect(last?.at).toMatch(/^\d{4}-/)
  })
})
